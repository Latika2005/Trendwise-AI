import time
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score

from app.config import BASE_DIR, STOCK_MAP, get_data_label
from app.data import DataFetchError, fetch_stock_data, validate_ticker
from app.features import FEATURE_COLUMNS, build_features, build_training_dataset

MODELS_DIR: Path = BASE_DIR / "models"


def get_model_path(ticker: str, models_dir: Path = MODELS_DIR) -> Path:
    """Return the joblib artifact path models/{ticker}.joblib."""
    return models_dir / f"{ticker.strip().upper()}.joblib"


def _build_classifier() -> RandomForestClassifier:
    """Instantiate the RandomForestClassifier with the required hyperparameters."""
    return RandomForestClassifier(
        n_estimators=50,
        criterion="gini",
        max_depth=8,
        min_samples_leaf=5,
        random_state=42,
    )


def train_model_from_dataframe(
    raw_df: pd.DataFrame,
    ticker: str,
    models_dir: Path | None = None,
) -> dict[str, Any]:
    """Evaluate on an 80/20 chronological split, then refit on all labeled rows and save."""
    resolved_dir = MODELS_DIR if models_dir is None else models_dir
    normalized = ticker.strip().upper()
    dataset = build_training_dataset(raw_df)
    if len(dataset) < 20:
        raise DataFetchError(f"Insufficient training rows ({len(dataset)}) for '{normalized}'.")

    # Strict chronological 80/20 split — never shuffle time-series data.
    split_idx = int(len(dataset) * 0.8)
    if split_idx <= 0 or split_idx >= len(dataset):
        raise DataFetchError(f"Invalid train/test split for '{normalized}' with {len(dataset)} rows.")

    train_df = dataset.iloc[:split_idx]
    test_df = dataset.iloc[split_idx:]

    eval_clf = _build_classifier()
    eval_clf.fit(train_df[FEATURE_COLUMNS], train_df["target"])
    y_pred = eval_clf.predict(test_df[FEATURE_COLUMNS])

    y_test = test_df["target"]
    metrics = {
        "accuracy": round(float(accuracy_score(y_test, y_pred)) * 100.0, 1),
        "precision": round(
            float(precision_score(y_test, y_pred, pos_label=1, zero_division=0)) * 100.0, 1
        ),
        "recall": round(
            float(recall_score(y_test, y_pred, pos_label=1, zero_division=0)) * 100.0, 1
        ),
        "f1": round(
            float(f1_score(y_test, y_pred, pos_label=1, zero_division=0)) * 100.0, 1
        ),
        "train_samples": int(len(train_df)),
        "test_samples": int(len(test_df)),
    }

    # Refit the production model on all labeled rows while keeping test metrics from the split.
    final_clf = _build_classifier()
    final_clf.fit(dataset[FEATURE_COLUMNS], dataset["target"])

    latest_session = pd.Timestamp(raw_df["date"].max()).strftime("%Y-%m-%d")
    bundle: dict[str, Any] = {
        "ticker": normalized,
        "model": final_clf,
        "metrics": metrics,
        "feature_columns": FEATURE_COLUMNS,
        "latest_session": latest_session,
        "train_end_date": pd.Timestamp(train_df["date"].iloc[-1]).strftime("%Y-%m-%d"),
        "test_start_date": pd.Timestamp(test_df["date"].iloc[0]).strftime("%Y-%m-%d"),
        "trained_at": time.time(),
    }

    resolved_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, get_model_path(normalized, models_dir=resolved_dir))
    return bundle


def load_or_train_model(
    ticker: str,
    raw_df: pd.DataFrame,
    models_dir: Path | None = None,
    force_retrain: bool = False,
) -> dict[str, Any]:
    """Load saved joblib model unless the latest session date in data is newer."""
    resolved_dir = MODELS_DIR if models_dir is None else models_dir
    normalized = ticker.strip().upper()
    model_path = get_model_path(normalized, models_dir=resolved_dir)
    current_latest_session = pd.Timestamp(raw_df["date"].max()).strftime("%Y-%m-%d")

    if not force_retrain and model_path.exists():
        try:
            bundle = joblib.load(model_path)
            saved_session = str(bundle.get("latest_session", ""))
            if (
                saved_session
                and current_latest_session <= saved_session
                and bundle.get("feature_columns") == FEATURE_COLUMNS
                and "model" in bundle
                and "metrics" in bundle
            ):
                return bundle
        except Exception:
            pass

    return train_model_from_dataframe(
        raw_df=raw_df,
        ticker=normalized,
        models_dir=resolved_dir,
    )


def predict_from_dataframe(
    raw_df: pd.DataFrame,
    ticker: str,
    models_dir: Path | None = None,
    force_retrain: bool = False,
) -> dict[str, Any]:
    """Run next-day prediction, vote counting, and overview metrics on a dataframe."""
    resolved_dir = MODELS_DIR if models_dir is None else models_dir
    normalized = ticker.strip().upper()
    bundle = load_or_train_model(
        ticker=normalized,
        raw_df=raw_df,
        models_dir=resolved_dir,
        force_retrain=force_retrain,
    )
    clf: RandomForestClassifier = bundle["model"]

    featured = build_features(raw_df)
    if len(featured) < 2:
        raise DataFetchError(f"Insufficient feature rows for '{normalized}'.")

    latest_row = featured.iloc[-1]
    prev_row = featured.iloc[-2]
    latest_X_values = featured.iloc[[-1]][FEATURE_COLUMNS].to_numpy()
    classes = list(clf.classes_)

    # Count individual decision tree votes across all 50 estimators.
    votes_up = 0
    votes_down = 0
    for tree in clf.estimators_:
        pred_idx = int(tree.predict(latest_X_values)[0])
        predicted_class = classes[pred_idx] if pred_idx < len(classes) else pred_idx
        if predicted_class == 1:
            votes_up += 1
        else:
            votes_down += 1

    n_trees = len(clf.estimators_)
    direction = "UP" if votes_up > votes_down else "DOWN"
    winning_votes = max(votes_up, votes_down)
    confidence = round((winning_votes / n_trees) * 100.0, 1)

    last_close = round(float(latest_row["close"]), 2)
    price_change = round(float(latest_row["close"] - prev_row["close"]), 2)
    daily_return = round(float(latest_row["daily_return"]), 2)

    stock_meta = STOCK_MAP[normalized]
    return {
        "ticker": normalized,
        "name": stock_meta["name"],
        "exchange": stock_meta["exchange"],
        "sector": stock_meta["sector"],
        "currency": stock_meta["currency"],
        "currency_symbol": stock_meta["currency_symbol"],
        "data_label": get_data_label(normalized),
        "latest_session": pd.Timestamp(latest_row["date"]).strftime("%Y-%m-%d"),
        "price": {
            "last": last_close,
            "change": price_change,
            "change_percent": daily_return,
        },
        "prediction": {
            "direction": direction,
            "confidence": confidence,
            "model": "Random Forest Ensemble",
            "n_trees": n_trees,
            "votes_up": votes_up,
            "votes_down": votes_down,
            "predicts_for": "next trading day",
            "feature_importance": [
                {"feature": feature, "importance": round(float(importance), 6)}
                for feature, importance in sorted(
                    zip(bundle["feature_columns"], clf.feature_importances_),
                    key=lambda item: item[1],
                    reverse=True,
                )
            ],
        },
        "metrics": bundle["metrics"],
        "indicators": {
            "sma_5": round(float(latest_row["sma_5"]), 2),
            "sma_10": round(float(latest_row["sma_10"]), 2),
            "ema_5": round(float(latest_row["ema_5"]), 2),
            "ema_20": round(float(latest_row["ema_20"]), 2),
            "session_high": round(float(latest_row["high"]), 2),
            "session_low": round(float(latest_row["low"]), 2),
            "volume": int(round(float(latest_row["volume"]))),
            "daily_return": daily_return,
            "feature_count": len(FEATURE_COLUMNS),
        },
        # Internal helper field used by insight.py (stripped by StockOverviewResponse schema).
        "_volume_ratio": round(float(latest_row["volume_ratio"]), 2),
    }


def predict_stock(ticker: str, force_retrain: bool = False) -> dict[str, Any]:
    """Fetch 5y stock data and compute the full overview prediction payload."""
    normalized = validate_ticker(ticker)
    raw_df = fetch_stock_data(normalized)
    return predict_from_dataframe(
        raw_df=raw_df,
        ticker=normalized,
        force_retrain=force_retrain,
    )
