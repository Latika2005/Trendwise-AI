import numpy as np
import pandas as pd

FEATURE_COLUMNS: list[str] = [
    "volume",
    "sma_5",
    "sma_10",
    "ema_5",
    "ema_20",
    "daily_return",
    "hl_spread",
    "sma_diff",
    "volume_ratio",
]


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    """Compute the 9 technical features using strictly past/current day data.

    Warm-up rows with NaN (first 19 rows for the 20-day rolling volume mean)
    are dropped. The latest trading day is retained for live prediction.
    """
    if df.empty:
        return df.copy()

    out = df.sort_values("date", ascending=True).reset_index(drop=True).copy()

    close = out["close"].astype(float)
    high = out["high"].astype(float)
    low = out["low"].astype(float)
    volume = out["volume"].astype(float)

    out["volume"] = volume
    out["sma_5"] = close.rolling(window=5, min_periods=5).mean()
    out["sma_10"] = close.rolling(window=10, min_periods=10).mean()
    out["ema_5"] = close.ewm(span=5, adjust=False).mean()
    out["ema_20"] = close.ewm(span=20, adjust=False).mean()
    out["daily_return"] = close.pct_change() * 100.0
    out["hl_spread"] = high - low
    out["sma_diff"] = out["sma_5"] - out["sma_10"]

    vol_20_avg = volume.rolling(window=20, min_periods=20).mean()
    # Guard against 0 rolling average volume producing inf before dropping NaNs.
    out["volume_ratio"] = np.where(vol_20_avg > 0, volume / vol_20_avg, np.nan)

    out[FEATURE_COLUMNS] = out[FEATURE_COLUMNS].replace([np.inf, -np.inf], np.nan)
    out = out.dropna(subset=FEATURE_COLUMNS).reset_index(drop=True)
    return out


def build_training_dataset(df: pd.DataFrame) -> pd.DataFrame:
    """Build features and the next-day UP/DOWN binary target without data leakage.

    Target = 1 if next day's close > today's close, else 0.
    The final row (no next trading day) and warm-up rows are dropped.
    """
    if df.empty:
        return df.copy()

    sorted_df = df.sort_values("date", ascending=True).reset_index(drop=True).copy()
    # Compute next-day target on the complete chronological series before dropping warm-up rows
    # so day t always compares against day t+1.
    next_close = sorted_df["close"].shift(-1)

    featured = build_features(sorted_df)
    # Align next_close by date so dropped warm-up rows never misalign day t with day t+1.
    next_close_by_date = pd.Series(next_close.values, index=sorted_df["date"])
    featured["next_close"] = featured["date"].map(next_close_by_date)
    featured = featured.dropna(subset=["next_close"]).reset_index(drop=True)

    featured["target"] = (featured["next_close"] > featured["close"]).astype(int)
    featured = featured.drop(columns=["next_close"])
    return featured
