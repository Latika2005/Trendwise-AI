import re
import time
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score

from app.config import BASE_DIR
from app.data import fetch_stock_data, validate_ticker
from app.features import FEATURE_COLUMNS, build_features, build_training_dataset

MODELS_DIR: Path = BASE_DIR / "models"
MODEL_MAX_AGE_SECONDS: int = 24 * 60 * 60


def get_model_path(ticker: str, models_dir: Path = MODELS_DIR) -> Path:
    """Return the joblib artifact path for a given ticker."""
    safe_name = re.sub(r"[^A-Za-z0-9_-]", "_", ticker.strip().upper())
    return models_dir / f"{safe_name}.joblib"


def _build_classifier() -> RandomForestClassifier:
    """Instantiate the RandomForestClassifier with exact spec hyperparameters."""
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
    models_dir: Path = MODELS_DIR,
    trained_at: float | None = None,
) -> dict[str, Any]:
    """Train a per-ticker Random Forest using an 80/20 chronological split and save it."""
    dataset = build_training_dataset(raw_df)
    if len(dataset) < 20:
        raise ValueError(f"Insufficient training rows ({len(dataset)}) for {ticker}.")

    # Strict chronological 80/20 split — never shuffle time-series data.
    split_idx = int(len(dataset) * 0.8)
    if split_idx <= 0 or split_idx >= len(dataset):
        raise ValueError(f"Invalid train/test split for {ticker} with {len(dataset)} rows.")

    train_df = dataset.iloc[:split_idx]
    test_df = dataset.iloc[split_idx:]

    X_train = train_df[FEATURE_COLUMNS]
    y_train = train_df["target"]
    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df["target"]

    clf = _build_classifier()
    clf.fit(X_train, y_train)

    y_pred = clf.predict(X_test)
    metrics = {
        "accuracy": round(float(accuracy_score(y_test, y_pred)) * 100.0, 2),
        "precision": round(float(precision_score(y_test, y_pred, pos_label=1, zero_division=0)) * 100.0, 2),
        "recall": round(float(recall_score(y_test, y_pred, pos_label=1, zero_division=0)) * 100.0, 2),
        "f1": round(float(f1_score(y_test, y_pred, pos_label=1, zero_division=0)) * 100.0, 2),
        "train_samples": int(len(train_df)),
        "test_samples": int(len(test_df)),
    }

    bundle: dict[str, Any] = {
        "ticker": ticker.upper(),
        "model": clf,
        "metrics": metrics,
        "feature_columns": FEATURE_COLUMNS,
        "trained_at": float(trained_at if trained_at is not None else time.time()),
        "train_end_date": pd.Timestamp(train_df["date"].iloc[-1]).strftime("%Y-%m-%d"),
        "test_start_date": pd.Timestamp(test_df["date"].iloc[0]).strftime("%Y-%m-%d"),
    }

    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, get_model_path(ticker, models_dir=models_dir))
    return bundle


def load_or_train_model(
    ticker: str,
    raw_df: pd.DataFrame,
    models_dir: Path = MODELS_DIR,
    force_retrain: bool = False,
    now_fn: callable | None = None,
) -> dict[str, Any]:
    """Load saved joblib model if younger than 24h; otherwise retrain and save."""
    normalized = ticker.strip().upper()
    model_path = get_model_path(normalized, models_dir=models_dir)
    current_time = now_fn() if now_fn is not None else time.time()

    if not force_retrain and model_path.exists():
        try:
            bundle = joblib.load(model_path)
            age_seconds = current_time - float(bundle.get("trained_at", 0.0))
            if (
                age_seconds < MODEL_MAX_AGE_SECONDS
                and bundle.get("feature_columns") == FEATURE_COLUMNS
                and "model" in bundle
                and "metrics" in bundle
            ):
                return bundle
        except Exception:
            # Corrupted or incompatible artifact: retrain cleanly.
            pass

    return train_model_from_dataframe(
        raw_df=raw_df,
        ticker=normalized,
        models_dir=models_dir,
        trained_at=current_time,
    )


def predict_from_dataframe(
    raw_df: pd.DataFrame,
    ticker: str,
    models_dir: Path = MODELS_DIR,
    force_retrain: bool = False,
    now_fn: callable | None = None,
) -> dict[str, Any]:
    """Predict next-day UP/DOWN direction, tree votes, metrics, and feature importances."""
    normalized = ticker.strip().upper()
    bundle = load_or_train_model(
        ticker=normalized,
        raw_df=raw_df,
        models_dir=models_dir,
        force_retrain=force_retrain,
        now_fn=now_fn,
    )
    clf: RandomForestClassifier = bundle["model"]

    featured = build_features(raw_df)
    if featured.empty:
        raise ValueError(f"No feature rows available to predict for {normalized}.")

    latest_row = featured.iloc[-1]
    latest_X = featured.iloc[[-1]][FEATURE_COLUMNS]
    latest_X_values = latest_X.to_numpy()

    proba = clf.predict_proba(latest_X)[0]
    classes = list(clf.classes_)
    prob_up = float(proba[classes.index(1)]) if 1 in classes else 0.0
    prob_down = float(proba[classes.index(0)]) if 0 in classes else 1.0 - prob_up

    direction = "UP" if prob_up > 0.5 else "DOWN"
    confidence = round((prob_up if direction == "UP" else prob_down) * 100.0, 2)

    # Count individual decision tree votes across the ensemble.
    up_votes = 0
    down_votes = 0
    for tree in clf.estimators_:
        pred_idx = int(tree.predict(latest_X_values)[0])
        predicted_class = classes[pred_idx] if pred_idx < len(classes) else pred_idx
        if predicted_class == 1:
            up_votes += 1
        else:
            down_votes += 1

    importances = sorted(
        [
            {"feature": name, "importance": round(float(score), 4)}
            for name, score in zip(FEATURE_COLUMNS, clf.feature_importances_)
        ],
        key=lambda item: item["importance"],
        reverse=True,
    )

    indicators = {
        "close": round(float(latest_row["close"]), 2),
        "volume": int(round(float(latest_row["volume"]))),
        "sma_5": round(float(latest_row["sma_5"]), 2),
        "sma_10": round(float(latest_row["sma_10"]), 2),
        "ema_5": round(float(latest_row["ema_5"]), 2),
        "ema_20": round(float(latest_row["ema_20"]), 2),
        "daily_return": round(float(latest_row["daily_return"]), 2),
        "hl_spread": round(float(latest_row["hl_spread"]), 2),
        "sma_diff": round(float(latest_row["sma_diff"]), 2),
        "volume_ratio": round(float(latest_row["volume_ratio"]), 2),
    }

    return {
        "ticker": normalized,
        "as_of_date": pd.Timestamp(latest_row["date"]).strftime("%Y-%m-%d"),
        "direction": direction,
        "confidence": confidence,
        "up_votes": up_votes,
        "down_votes": down_votes,
        "total_trees": len(clf.estimators_),
        "metrics": bundle["metrics"],
        "indicators": indicators,
        "top_features": importances[:5],
    }


def predict_stock(ticker: str, force_retrain: bool = False) -> dict[str, Any]:
    """Fetch 5y stock data and run next-day direction prediction for a supported ticker."""
    normalized = validate_ticker(ticker)
    raw_df = fetch_stock_data(normalized)
    return predict_from_dataframe(
        raw_df=raw_df,
        ticker=normalized,
        force_retrain=force_retrain,
    )
