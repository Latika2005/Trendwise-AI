from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from app.insight import (
    ANALYST_RULE_OF_THUMB,
    evaluate_technical_drivers,
    generate_stock_insight,
)


def _sample_overview(direction: str = "UP") -> dict:
    return {
        "ticker": "RELIANCE.NS",
        "name": "Reliance Industries Ltd.",
        "exchange": "NSE",
        "sector": "Energy & Conglomerate",
        "currency": "INR",
        "currency_symbol": "₹",
        "data_label": "NSE Historical Engine",
        "latest_session": "2026-11-27",
        "price": {"last": 2745.8, "change": -29.68, "change_percent": -1.07},
        "prediction": {
            "direction": direction,
            "confidence": 64.0,
            "model": "Random Forest Ensemble",
            "n_trees": 50,
            "votes_up": 32 if direction == "UP" else 18,
            "votes_down": 18 if direction == "UP" else 32,
            "predicts_for": "next trading day",
        },
        "metrics": {
            "accuracy": 55.2,
            "precision": 54.0,
            "recall": 58.1,
            "f1": 56.0,
            "train_samples": 960,
            "test_samples": 240,
        },
        "indicators": {
            "sma_5": 2768.98,
            "sma_10": 2796.2,
            "ema_5": 2768.68,
            "ema_20": 2793.09,
            "session_high": 2792.82,
            "session_low": 2733.55,
            "volume": 6858620,
            "daily_return": -1.07,
            "feature_count": 9,
        },
        "_volume_ratio": 1.02,
    }


def test_technical_driver_sentiment_for_sma_above_below_and_equal() -> None:
    above = evaluate_technical_drivers(
        sma_5=105.0,
        sma_10=100.0,
        volume=1_000_000,
        volume_ratio=1.3,
        daily_return=1.5,
        session_high=110.0,
        session_low=100.0,
        close=109.0,
        currency_symbol="$",
    )
    assert [d["title"] for d in above] == [
        "5-Day vs 10-Day Moving Average",
        "Trading Volume Activity",
        "Intraday High/Low Spread",
    ]
    assert above[0]["sentiment"] == "positive"
    assert above[1]["sentiment"] == "positive"
    assert above[2]["sentiment"] == "positive"

    below = evaluate_technical_drivers(
        sma_5=95.0,
        sma_10=100.0,
        volume=1_000_000,
        volume_ratio=1.3,
        daily_return=-1.5,
        session_high=110.0,
        session_low=100.0,
        close=101.0,
        currency_symbol="₹",
    )
    assert below[0]["sentiment"] == "negative"
    assert "bearish" in below[0]["description"].lower()
    assert below[1]["sentiment"] == "negative"
    assert below[2]["sentiment"] == "negative"

    equal = evaluate_technical_drivers(
        sma_5=100.0,
        sma_10=100.0,
        volume=1_000_000,
        volume_ratio=1.0,
        daily_return=0.2,
        session_high=110.0,
        session_low=100.0,
        close=105.0,
        currency_symbol="$",
    )
    assert equal[0]["sentiment"] == "neutral"
    assert equal[1]["sentiment"] == "neutral"
    assert equal[2]["sentiment"] == "neutral"


def test_insight_fallback_without_gemini_key(tmp_path: Path) -> None:
    db_file = tmp_path / "insights.db"
    result = generate_stock_insight(
        _sample_overview("UP"),
        api_key="",
        model_name="",
        db_path=db_file,
    )
    assert result["source"] == "fallback"
    assert result["is_fallback"] is True
    assert len(result["explanation_paragraphs"]) == 2
    assert len(result["technical_drivers"]) == 3
    assert len(result["risk_watchouts"]) == 3
    assert result["analyst_rule_of_thumb"] == ANALYST_RULE_OF_THUMB
    assert result["sessions_analyzed"] == 960


def test_insight_gemini_json_and_sqlite_cache(tmp_path: Path) -> None:
    db_file = tmp_path / "insights.db"
    overview = _sample_overview("DOWN")

    payload = (
        '{"executive_takeaway": "The model expects a slight dip next session.", '
        '"explanation_paragraphs": ["Paragraph one covers 960 sessions and 50 trees.", '
        '"Paragraph two covers -1.07% daily return and 32 DOWN votes."]}'
    )
    with patch("app.insight.genai.Client") as mock_client:
        mock_client.return_value.models.generate_content.return_value = SimpleNamespace(
            text=payload
        )
        first = generate_stock_insight(
            overview,
            api_key="test-key",
            model_name="gemini-2.5-flash",
            db_path=db_file,
        )
        second = generate_stock_insight(
            overview,
            api_key="test-key",
            model_name="gemini-2.5-flash",
            db_path=db_file,
        )

    assert first["source"] == "gemini"
    assert first["is_fallback"] is False
    assert first["model_name"] == "gemini-2.5-flash"
    assert second == first
    assert mock_client.return_value.models.generate_content.call_count == 1
    assert "above the 10-day moving average" in first["risk_watchouts"][1]
