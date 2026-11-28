from unittest.mock import patch

import numpy as np
import pandas as pd
import pytest

from app.data import DataFetchError, MIN_REQUIRED_ROWS, UnknownTickerError, clear_data_cache, fetch_stock_data
from app.features import FEATURE_COLUMNS, build_features, build_training_dataset, compute_all_indicators


def _make_sample_ohlcv(num_days: int = 240) -> pd.DataFrame:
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


def test_no_nan_in_model_features() -> None:
    raw = _make_sample_ohlcv(240)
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
    assert len(featured) == len(dataset) + 1


def test_no_future_data_leaks_into_features() -> None:
    raw = _make_sample_ohlcv(220)
    cutoff = 120

    full_features = build_features(raw)
    prefix_features = build_features(raw.iloc[:cutoff].copy())
    cutoff_date = raw.iloc[cutoff - 1]["date"]
    full_prefix = full_features[full_features["date"] <= cutoff_date].reset_index(drop=True)
    pd.testing.assert_frame_equal(prefix_features[FEATURE_COLUMNS], full_prefix[FEATURE_COLUMNS])

    perturbed = raw.copy()
    perturbed.loc[cutoff:, ["open", "high", "low", "close"]] *= 50.0
    perturbed.loc[cutoff:, "volume"] *= 100.0
    perturbed_features = build_features(perturbed)
    perturbed_prefix = perturbed_features[perturbed_features["date"] <= cutoff_date].reset_index(
        drop=True
    )
    pd.testing.assert_frame_equal(perturbed_prefix[FEATURE_COLUMNS], full_prefix[FEATURE_COLUMNS])


def test_compute_all_indicators_preserves_full_length() -> None:
    raw = _make_sample_ohlcv(220)
    all_ind = compute_all_indicators(raw)
    assert len(all_ind) == len(raw)
    # Warm-up rows have NaN sma_5/sma_10; final rows have finite values.
    assert pd.isna(all_ind["sma_10"].iloc[0])
    assert not pd.isna(all_ind["sma_10"].iloc[-1])


def test_fetch_stock_data_30min_cache_and_min_rows() -> None:
    clear_data_cache()
    raw_ok = _make_sample_ohlcv(MIN_REQUIRED_ROWS + 10)
    yf_df = raw_ok.rename(
        columns={
            "date": "Date",
            "open": "Open",
            "high": "High",
            "low": "Low",
            "close": "Close",
            "volume": "Volume",
        }
    ).set_index("Date")

    with patch("app.data.yf.Ticker") as mock_ticker:
        mock_ticker.return_value.history.return_value = yf_df
        first = fetch_stock_data("AAPL", now_fn=lambda: 1000.0)
        second = fetch_stock_data("aapl", now_fn=lambda: 1000.0 + 1700.0)
        assert mock_ticker.return_value.history.call_count == 1
        pd.testing.assert_frame_equal(first, second)

        # Expired after 30 minutes (1800s): refetches.
        fetch_stock_data("AAPL", now_fn=lambda: 1000.0 + 1900.0)
        assert mock_ticker.return_value.history.call_count == 2


def test_fetch_stock_data_errors() -> None:
    clear_data_cache()
    with pytest.raises(UnknownTickerError):
        fetch_stock_data("XYZ")

    # Fewer than 200 rows -> DataFetchError
    short_df = _make_sample_ohlcv(50).rename(
        columns={
            "date": "Date",
            "open": "Open",
            "high": "High",
            "low": "Low",
            "close": "Close",
            "volume": "Volume",
        }
    ).set_index("Date")
    with patch("app.data.yf.Ticker") as mock_ticker:
        mock_ticker.return_value.history.return_value = short_df
        with pytest.raises(DataFetchError):
            fetch_stock_data("AAPL")
