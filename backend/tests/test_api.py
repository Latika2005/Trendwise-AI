from pathlib import Path
from unittest.mock import patch

import numpy as np
import pandas as pd
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.data import DataFetchError, clear_data_cache
from app.db import Base, get_db
from app.main import app


def _make_sample_ohlcv(num_days: int = 200, seed: int = 11) -> pd.DataFrame:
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


def _make_test_client(tmp_path: Path) -> TestClient:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


def test_health_and_cors(tmp_path: Path) -> None:
    client = _make_test_client(tmp_path)
    try:
        res = client.get("/health", headers={"Origin": "http://localhost:8081"})
        assert res.status_code == 200
        assert res.json() == {"status": "ok"}
        assert res.headers.get("access-control-allow-origin") == "*"
    finally:
        app.dependency_overrides.clear()


def test_stocks_history_predict_insight_and_history_endpoints(tmp_path: Path) -> None:
    clear_data_cache()
    sample_df = _make_sample_ohlcv(200)
    client = _make_test_client(tmp_path)
    try:
        with (
            patch("app.main.fetch_stock_data", return_value=sample_df),
            patch("app.model.fetch_stock_data", return_value=sample_df),
            patch("app.model.MODELS_DIR", tmp_path),
            patch("app.insight.GEMINI_API_KEY", ""),
        ):
            stocks_res = client.get("/stocks")
            assert stocks_res.status_code == 200
            stocks_data = stocks_res.json()
            assert len(stocks_data) == 6
            assert any(s["ticker"] == "RELIANCE.NS" and s["currency"] == "₹" for s in stocks_data)
            assert any(s["ticker"] == "AAPL" and s["currency"] == "$" for s in stocks_data)

            hist_res = client.get("/stocks/AAPL/history?range=1M")
            assert hist_res.status_code == 200
            hist_data = hist_res.json()
            assert hist_data["ticker"] == "AAPL"
            assert hist_data["range"] == "1M"
            assert len(hist_data["points"]) > 0
            assert "sma_5" in hist_data["points"][0]
            assert "ema_20" in hist_data["points"][0]

            pred_res = client.get("/predict/RELIANCE.NS")
            assert pred_res.status_code == 200
            pred_data = pred_res.json()
            assert pred_data["direction"] in {"UP", "DOWN"}
            assert pred_data["up_votes"] + pred_data["down_votes"] == 50
            assert "accuracy" in pred_data["metrics"]

            insight_res = client.get("/insight/RELIANCE.NS")
            assert insight_res.status_code == 200
            insight_data = insight_res.json()
            assert insight_data["source"] == "fallback"
            assert "This is an estimate, not financial advice." in insight_data["text"]

            saved_res = client.get("/history/predictions?ticker=RELIANCE.NS")
            assert saved_res.status_code == 200
            saved_data = saved_res.json()
            assert len(saved_data) == 1
            assert saved_data[0]["ticker"] == "RELIANCE.NS"
    finally:
        app.dependency_overrides.clear()


def test_error_responses_404_and_503(tmp_path: Path) -> None:
    client = _make_test_client(tmp_path)
    try:
        res_404 = client.get("/predict/NOT_A_STOCK")
        assert res_404.status_code == 404
        assert "detail" in res_404.json()

        with patch("app.main.fetch_stock_data", side_effect=DataFetchError("Yahoo Finance down")):
            res_503 = client.get("/stocks/AAPL/history")
            assert res_503.status_code == 503
            assert "Yahoo Finance down" in res_503.json()["detail"]
    finally:
        app.dependency_overrides.clear()
