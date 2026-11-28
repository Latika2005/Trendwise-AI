import time
from typing import Optional

import pandas as pd
import yfinance as yf

from app.config import STOCK_MAP

# Cache Yahoo Finance responses for 4 hours to avoid repeated network calls.
DATA_CACHE_TTL_SECONDS: int = 4 * 60 * 60
_DATA_CACHE: dict[str, tuple[float, pd.DataFrame]] = {}


class DataFetchError(Exception):
    """Raised when stock market data cannot be retrieved or is empty."""


class UnknownTickerError(Exception):
    """Raised when a requested ticker is not in the supported stocks list."""


def validate_ticker(ticker: str) -> str:
    """Normalize and validate that a ticker is supported."""
    normalized = ticker.strip().upper()
    if normalized not in STOCK_MAP:
        raise UnknownTickerError(f"Unsupported ticker: {ticker}")
    return normalized


def clear_data_cache() -> None:
    """Clear the in-memory OHLCV cache (useful for testing)."""
    _DATA_CACHE.clear()


def _clean_ohlcv(raw_df: pd.DataFrame) -> pd.DataFrame:
    """Normalize yfinance output to sorted, NaN-free daily OHLCV columns."""
    if raw_df is None or raw_df.empty:
        raise DataFetchError("Yahoo Finance returned no price data.")

    df = raw_df.copy()

    # Handle MultiIndex columns if yfinance returns (Field, Ticker).
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = [col[0] for col in df.columns]

    df = df.reset_index()
    df.columns = [str(col).strip().lower() for col in df.columns]

    # yfinance may name the index column 'date' or 'datetime'.
    if "datetime" in df.columns and "date" not in df.columns:
        df = df.rename(columns={"datetime": "date"})

    required = ["date", "open", "high", "low", "close", "volume"]
    missing_cols = [col for col in required if col not in df.columns]
    if missing_cols:
        raise DataFetchError(f"Missing expected columns from Yahoo Finance: {missing_cols}")

    df = df[required].copy()
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    if getattr(df["date"].dt, "tz", None) is not None:
        df["date"] = df["date"].dt.tz_localize(None)

    for col in ["open", "high", "low", "close", "volume"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    df = df.dropna(subset=required)
    df = df.sort_values("date", ascending=True)
    df = df.drop_duplicates(subset=["date"], keep="last")
    df = df.reset_index(drop=True)

    if df.empty:
        raise DataFetchError("No valid OHLCV rows remained after cleaning.")

    return df


def fetch_stock_data(
    ticker: str,
    period: str = "5y",
    use_cache: bool = True,
    now_fn: Optional[callable] = None,
) -> pd.DataFrame:
    """Fetch 5 years of daily OHLCV data for a supported ticker with TTL caching."""
    normalized = validate_ticker(ticker)
    current_time = now_fn() if now_fn is not None else time.time()

    if use_cache and normalized in _DATA_CACHE:
        cached_at, cached_df = _DATA_CACHE[normalized]
        if (current_time - cached_at) < DATA_CACHE_TTL_SECONDS:
            return cached_df.copy()

    try:
        raw_df = yf.Ticker(normalized).history(period=period, interval="1d", auto_adjust=True)
    except Exception as exc:
        raise DataFetchError(f"Failed to fetch data for {normalized}: {exc}") from exc

    cleaned = _clean_ohlcv(raw_df)
    if use_cache:
        _DATA_CACHE[normalized] = (current_time, cleaned.copy())

    return cleaned
