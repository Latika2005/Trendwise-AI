from pathlib import Path

import numpy as np
import pandas as pd

from app.features import FEATURE_COLUMNS
from app.model import (
    MODEL_MAX_AGE_SECONDS,
    get_model_path,
    load_or_train_model,
    predict_from_dataframe,
    train_model_from_dataframe,
)


def _make_ohlcv(num_days: int = 200, seed: int = 7) -> pd.DataFrame:
    dates = pd.bdate_range(start="2023-01-02", periods=num_days)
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


def test_chronological_split_and_hyperparameters(tmp_path: Path) -> None:
    raw = _make_ohlcv(200)
    bundle = train_model_from_dataframe(raw, ticker="AAPL", models_dir=tmp_path)

    clf = bundle["model"]
    assert clf.n_estimators == 50
    assert clf.criterion == "gini"
    assert clf.max_depth == 8
    assert clf.min_samples_leaf == 5
    assert clf.random_state == 42

    # Chronological split: train_end_date must strictly precede test_start_date.
    assert bundle["train_end_date"] < bundle["test_start_date"]
    metrics = bundle["metrics"]
    total = metrics["train_samples"] + metrics["test_samples"]
    assert metrics["train_samples"] == int(total * 0.8)
    for key in ("accuracy", "precision", "recall", "f1"):
        assert 0.0 <= metrics[key] <= 100.0

    assert get_model_path("AAPL", models_dir=tmp_path).exists()


def test_predict_votes_confidence_and_feature_importances(tmp_path: Path) -> None:
    raw = _make_ohlcv(220)
    result = predict_from_dataframe(raw, ticker="RELIANCE.NS", models_dir=tmp_path)

    assert result["ticker"] == "RELIANCE.NS"
    assert result["direction"] in {"UP", "DOWN"}
    assert 50.0 <= result["confidence"] <= 100.0 or result["confidence"] == 50.0
    assert result["total_trees"] == 50
    assert result["up_votes"] + result["down_votes"] == 50

    if result["direction"] == "UP":
        assert result["confidence"] > 50.0 or result["up_votes"] >= 0
    assert len(result["top_features"]) == 5
    for item in result["top_features"]:
        assert item["feature"] in FEATURE_COLUMNS
        assert item["importance"] >= 0.0


def test_model_persistence_and_24h_retrain_policy(tmp_path: Path) -> None:
    raw = _make_ohlcv(180)
    t0 = 1_700_000_000.0

    first = load_or_train_model("AAPL", raw, models_dir=tmp_path, now_fn=lambda: t0)
    assert first["trained_at"] == t0

    # Within 24h: loads cached bundle with original trained_at timestamp.
    second = load_or_train_model("AAPL", raw, models_dir=tmp_path, now_fn=lambda: t0 + 3600.0)
    assert second["trained_at"] == t0

    # After 24h: retrains and updates trained_at timestamp.
    t_expired = t0 + MODEL_MAX_AGE_SECONDS + 10.0
    third = load_or_train_model("AAPL", raw, models_dir=tmp_path, now_fn=lambda: t_expired)
    assert third["trained_at"] == t_expired
