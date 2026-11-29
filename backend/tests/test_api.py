from pathlib import Path
from unittest.mock import patch

import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

from app.data import DataFetchError, clear_data_cache
from app.main import app


def _make_sample_ohlcv(num_days: int = 240, seed: int = 11) -> pd.DataFrame:
    dates = pd.bdate_range(end="2026-11-27", periods=num_days)
    rng = np.random.default_rng(seed)
    returns = rng.normal(0.0005, 0.015, size=num_days)
    close = 150.0 * np.cumprod(1.0 + returns)
    open_ = close * (1.0 + rng.normal(0.0, 0.004, size=num_days))
    high = np.maximum(open_, close) * (1.0 + rng.uniform(0.002, 0.015, size=num_days))
    low = np.minimum(open_, close) * (1.0 - rng.uniform(0.002, 0.015, size=num_days))
    volume = rng.integers(300_000, 1_500_000, size=num_days).astype(float)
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


def test_health_stocks_and_search() -> None:
    client = TestClient(app)
    res = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}
    assert res.headers.get("access-control-allow-origin") == "*"

    stocks_res = client.get("/api/stocks")
    assert stocks_res.status_code == 200
    stocks = stocks_res.json()
    assert len(stocks) == 12
    assert stocks[0]["ticker"] == "RELIANCE.NS"
    assert stocks[0]["currency_symbol"] == "₹"

    search_res = client.get("/api/stocks/search?q=rel")
    assert search_res.status_code == 200
    assert [s["ticker"] for s in search_res.json()] == ["RELIANCE.NS"]

    empty_search = client.get("/api/stocks/search?q=")
    assert len(empty_search.json()) == 12


def test_overview_history_match_and_insight_fallback(tmp_path: Path) -> None:
    clear_data_cache()
    sample_df = _make_sample_ohlcv(240)
    db_file = tmp_path / "insights.db"
    client = TestClient(app)

    with (
        patch("app.main.fetch_stock_data", return_value=sample_df),
        patch("app.model.fetch_stock_data", return_value=sample_df),
        patch("app.model.MODELS_DIR", tmp_path),
        patch("app.insight.INSIGHTS_DB_PATH", db_file),
        patch("app.insight.get_gemini_api_key", return_value=""),
        patch("app.insight.get_gemini_model", return_value=""),
    ):
        ov_res = client.get("/api/stocks/RELIANCE.NS/overview")
        assert ov_res.status_code == 200
        overview = ov_res.json()

        assert overview["data_label"] == "Yahoo Finance"
        assert overview["prediction"]["votes_up"] + overview["prediction"]["votes_down"] == 50
        assert len(overview["prediction"]["feature_importance"]) == 9
        expected_conf = round(
            max(overview["prediction"]["votes_up"], overview["prediction"]["votes_down"]) / 50 * 100.0,
            1,
        )
        assert overview["prediction"]["confidence"] == expected_conf
        assert overview["price"]["change_percent"] == overview["indicators"]["daily_return"]

        hist_1m = client.get("/api/stocks/RELIANCE.NS/history?range=1M")
        assert hist_1m.status_code == 200
        hist_1m_data = hist_1m.json()
        assert len(hist_1m_data["points"]) == 21
        last_point = hist_1m_data["points"][-1]
        assert last_point["close"] == overview["price"]["last"]
        assert last_point["sma_5"] == overview["indicators"]["sma_5"]
        assert last_point["sma_10"] == overview["indicators"]["sma_10"]
        assert last_point["ema_5"] == overview["indicators"]["ema_5"]
        assert last_point["ema_20"] == overview["indicators"]["ema_20"]

        hist_2m = client.get("/api/stocks/RELIANCE.NS/history?range=2M")
        assert hist_2m.status_code == 200
        assert len(hist_2m.json()["points"]) == 42

        hist_all = client.get("/api/stocks/RELIANCE.NS/history?range=ALL")
        assert hist_all.status_code == 200
        all_points = hist_all.json()["points"]
        assert len(all_points) == 240
        # First point has null SMA10 rather than NaN.
        assert all_points[0]["sma_10"] is None

        ins_res = client.get("/api/stocks/RELIANCE.NS/insight")
        assert ins_res.status_code == 200
        ins_data = ins_res.json()
        assert ins_data["is_fallback"] is True
        assert ins_data["source"] == "fallback"
        assert len(ins_data["technical_drivers"]) == 3
        assert len(ins_data["explanation_paragraphs"]) == 2
        assert len(ins_data["risk_watchouts"]) == 3


def test_contract_error_responses() -> None:
    client = TestClient(app)

    res_404 = client.get("/api/stocks/XYZ/overview")
    assert res_404.status_code == 404
    assert res_404.json()["error"]["code"] == "UNKNOWN_TICKER"

    res_400 = client.get("/api/stocks/AAPL/history?range=6M")
    assert res_400.status_code == 400
    assert res_400.json()["error"]["code"] == "BAD_RANGE"

    with patch("app.main.fetch_stock_data", side_effect=DataFetchError("Yahoo Finance down")):
        res_503 = client.get("/api/stocks/AAPL/history?range=1M")
        assert res_503.status_code == 503
        assert res_503.json()["error"]["code"] == "DATA_UNAVAILABLE"
