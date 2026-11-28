from unittest.mock import patch

import numpy as np
import pandas as pd
import pytest

from app.data import DataFetchError, UnknownTickerError, clear_data_cache, fetch_stock_data
from app.features import FEATURE_COLUMNS, build_features, build_training_dataset


def _make_sample_ohlcv(num_days: int = 120) -> pd.DataFrame:
    dates = pd.bdate_range(start="2024-01-01", periods=num_days)
    rng = np.random.default_rng(42)
    base = 100.0 + np.cumsum(rng.normal(0.05, 1.2, size=num_days))
    close = np.maximum(base, 10.0)
    open_ = close + rng.normal(0.0, 0.4, size=num_days)
    high = np.maximum(open_, close) + rng.uniform(0.2, 1.5, size=num_days)
    low = np.minimum(open_, close) - rng.uniform(0.2, 1.5, size=num_days)
    volume = rng.integers(100_000, 1_000_000, size=num_days).astype(float)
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


def test_features_have_no_nan_or_inf_values() -> None:
    raw = _make_sample_ohlcv(120)
    featured = build_features(raw)
    dataset = build_training_dataset(raw)

    assert len(FEATURE_COLUMNS) == 9
    assert not featured.empty
    assert not dataset.empty

    assert not featured[FEATURE_COLUMNS].isna().any().any()
    assert np.isfinite(featured[FEATURE_COLUMNS].to_numpy()).all()

    assert not dataset[FEATURE_COLUMNS + ["target"]].isna().any().any()
    assert np.isfinite(dataset[FEATURE_COLUMNS].to_numpy()).all()
    assert set(dataset["target"].unique()).issubset({0, 1})
    # build_training_dataset drops the last row (no next trading day), while build_features keeps it.
    assert len(featured) == len(dataset) + 1


def test_no_future_data_leaks_into_features() -> None:
    raw = _make_sample_ohlcv(100)
    cutoff = 60

    full_features = build_features(raw)

    # 1) Truncate dataset at cutoff: earlier feature rows must be identical.
    prefix_features = build_features(raw.iloc[:cutoff].copy())
    cutoff_date = raw.iloc[cutoff - 1]["date"]
    full_prefix = full_features[full_features["date"] <= cutoff_date].reset_index(drop=True)
    pd.testing.assert_frame_equal(
        prefix_features[FEATURE_COLUMNS],
        full_prefix[FEATURE_COLUMNS],
    )

    # 2) Extreme shock in future rows (cutoff..end) must not change features before cutoff.
    perturbed = raw.copy()
    perturbed.loc[cutoff:, ["open", "high", "low", "close"]] *= 50.0
    perturbed.loc[cutoff:, "volume"] *= 100.0
    perturbed_features = build_features(perturbed)
    perturbed_prefix = perturbed_features[perturbed_features["date"] <= cutoff_date].reset_index(
        drop=True
    )
    pd.testing.assert_frame_equal(
        perturbed_prefix[FEATURE_COLUMNS],
        full_prefix[FEATURE_COLUMNS],
    )


def test_target_label_up_and_down_rules() -> None:
    dates = pd.bdate_range(start="2024-01-01", periods=25)
    closes = [100.0] * 21 + [105.0, 105.0, 102.0, 108.0]
    df = pd.DataFrame(
        {
            "date": dates,
            "open": closes,
            "high": [c + 1.0 for c in closes],
            "low": [c - 1.0 for c in closes],
            "close": closes,
            "volume": [500_000.0] * 25,
        }
    )

    dataset = build_training_dataset(df)
    # Row dates[20] (close=100) -> next close=105 => UP (1)
    # Row dates[21] (close=105) -> next close=105 => DOWN (0, <=)
    # Row dates[22] (close=105) -> next close=102 => DOWN (0)
    # Row dates[23] (close=102) -> next close=108 => UP (1)
    targets = dict(zip(dataset["date"], dataset["target"]))
    assert targets[dates[20]] == 1
    assert targets[dates[21]] == 0
    assert targets[dates[22]] == 0
    assert targets[dates[23]] == 1
    assert dates[24] not in targets


def test_fetch_stock_data_cleans_sorts_and_caches() -> None:
    clear_data_cache()
    dates = pd.to_datetime(["2024-01-03", "2024-01-01", "2024-01-02", "2024-01-04"])
    raw = pd.DataFrame(
        {
            "Open": [103.0, 101.0, np.nan, 104.0],
            "High": [104.0, 102.0, 103.0, 105.0],
            "Low": [102.0, 100.0, 101.0, 103.0],
            "Close": [103.5, 101.5, 102.5, 104.5],
            "Volume": [1000, 2000, 3000, 4000],
        },
        index=pd.Index(dates, name="Date"),
    )

    fake_now = [1000.0]
    with patch("app.data.yf.Ticker") as mock_ticker:
        mock_ticker.return_value.history.return_value = raw
        first = fetch_stock_data("AAPL", now_fn=lambda: fake_now[0])
        second = fetch_stock_data("aapl", now_fn=lambda: fake_now[0] + 60.0)

        assert mock_ticker.return_value.history.call_count == 1
        assert list(first["close"]) == [101.5, 103.5, 104.5]
        assert first["date"].is_monotonic_increasing
        pd.testing.assert_frame_equal(first, second)


def test_fetch_stock_data_validation_and_error() -> None:
    clear_data_cache()
    with pytest.raises(UnknownTickerError):
        fetch_stock_data("INVALID_TICKER")

    with patch("app.data.yf.Ticker") as mock_ticker:
        mock_ticker.return_value.history.return_value = pd.DataFrame()
        with pytest.raises(DataFetchError):
            fetch_stock_data("AAPL")
