from pathlib import Path

import numpy as np
import pandas as pd

from app.model import (
    get_model_path,
    load_or_train_model,
    predict_from_dataframe,
    train_model_from_dataframe,
)


def _make_ohlcv(num_days: int = 240, seed: int = 7) -> pd.DataFrame:
    dates = pd.bdate_range(start="2024-01-02", periods=num_days)
    rng = np.random.default_rng(seed)
    returns = rng.normal(0.0005, 0.015, size=num_days)
    close = 100.0 * np.cumprod(1.0 + returns)
    open_ = close * (1.0 + rng.normal(0.0, 0.004, size=num_days))
    high = np.maximum(open_, close) * (1.0 + rng.uniform(0.001, 0.015, size=num_days))
    low = np.minimum(open_, close) * (1.0 - rng.uniform(0.001, 0.015, size=num_days))
    volume = rng.integers(200_000, 1_500_000, size=num_days).astype(float)
    return pd.DataFrame(
        {
            "date": dates,
            "open": open_,
            "high": high,
            "low": low,
            "close": close,
            "volume": volume,
        }
    )


def test_chronological_split_no_shuffle_and_metrics(tmp_path: Path) -> None:
    raw = _make_ohlcv(240)
    bundle = train_model_from_dataframe(raw, ticker="RELIANCE.NS", models_dir=tmp_path)

    clf = bundle["model"]
    assert clf.n_estimators == 50
    assert clf.criterion == "gini"
    assert clf.max_depth == 8
    assert clf.min_samples_leaf == 5
    assert clf.random_state == 42

    # Train rows strictly precede test rows in time.
    assert bundle["train_end_date"] < bundle["test_start_date"]

    metrics = bundle["metrics"]
    total = metrics["train_samples"] + metrics["test_samples"]
    assert metrics["train_samples"] == int(total * 0.8)
    for key in ("accuracy", "precision", "recall", "f1"):
        assert 0.0 <= metrics[key] <= 100.0

    assert get_model_path("RELIANCE.NS", models_dir=tmp_path).name == "RELIANCE.NS.joblib"
    assert get_model_path("RELIANCE.NS", models_dir=tmp_path).exists()


def test_votes_confidence_and_daily_return_consistency(tmp_path: Path) -> None:
    raw = _make_ohlcv(240)
    overview = predict_from_dataframe(raw, ticker="AAPL", models_dir=tmp_path)

    pred = overview["prediction"]
    assert pred["n_trees"] == 50
    assert pred["votes_up"] + pred["votes_down"] == 50
    assert pred["direction"] in {"UP", "DOWN"}
    if pred["votes_up"] > pred["votes_down"]:
        assert pred["direction"] == "UP"
    else:
        assert pred["direction"] == "DOWN"

    expected_conf = round(max(pred["votes_up"], pred["votes_down"]) / 50 * 100.0, 1)
    assert pred["confidence"] == expected_conf
    importance = pred["feature_importance"]
    assert len(importance) == 9
    assert importance == sorted(importance, key=lambda item: item["importance"], reverse=True)
    assert np.isclose(sum(item["importance"] for item in importance), 1.0)
    assert overview["price"]["change_percent"] == overview["indicators"]["daily_return"]
    assert overview["indicators"]["feature_count"] == 9


def test_retrain_only_when_latest_session_is_newer(tmp_path: Path) -> None:
    raw = _make_ohlcv(230)
    first = load_or_train_model("AAPL", raw.iloc[:-1].copy(), models_dir=tmp_path)
    second = load_or_train_model("AAPL", raw.iloc[:-1].copy(), models_dir=tmp_path)
    assert second["trained_at"] == first["trained_at"]
    assert second["latest_session"] == first["latest_session"]

    # Adding a newer trading day triggers retraining.
    third = load_or_train_model("AAPL", raw, models_dir=tmp_path)
    assert third["latest_session"] > first["latest_session"]
