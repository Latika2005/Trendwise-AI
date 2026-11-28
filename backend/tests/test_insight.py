from types import SimpleNamespace
from unittest.mock import patch

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db import Base, get_cached_insight
from app.insight import build_gemini_prompt, generate_insight


def _make_memory_db():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return Session()


def _sample_prediction() -> dict:
    return {
        "ticker": "AAPL",
        "as_of_date": "2026-11-27",
        "direction": "UP",
        "confidence": 57.56,
        "up_votes": 29,
        "down_votes": 21,
        "total_trees": 50,
        "metrics": {"accuracy": 53.85, "precision": 54.49, "recall": 66.41, "f1": 59.86},
        "indicators": {
            "close": 230.5,
            "volume": 42_000_000,
            "sma_5": 228.1,
            "sma_10": 225.4,
            "ema_5": 228.9,
            "ema_20": 223.0,
            "daily_return": 1.12,
            "hl_spread": 3.4,
            "sma_diff": 2.7,
            "volume_ratio": 1.18,
        },
        "top_features": [
            {"feature": "daily_return", "importance": 0.1433},
            {"feature": "sma_diff", "importance": 0.1324},
        ],
    }


def test_build_gemini_prompt_contains_spec_fields() -> None:
    prompt = build_gemini_prompt(_sample_prediction(), stock_name="Apple")
    assert "Stock: Apple (AAPL)" in prompt
    assert "Model prediction for next trading day: UP" in prompt
    assert "Confidence: 57.56%" in prompt
    assert "Trees voting UP: 29 / 50" in prompt
    assert 'End with: "This is an estimate, not financial advice."' in prompt


def test_fallback_when_key_missing_and_cached_in_sqlite() -> None:
    db = _make_memory_db()
    pred = _sample_prediction()

    result = generate_insight("AAPL", pred, db, api_key="")
    assert result["source"] == "fallback"
    assert "This is an estimate, not financial advice." in result["text"]

    cached = get_cached_insight(db, "AAPL", "2026-11-27")
    assert cached is not None
    assert cached.source == "fallback"
    assert cached.text == result["text"]


def test_fallback_when_gemini_raises_error() -> None:
    db = _make_memory_db()
    pred = _sample_prediction()

    with patch("app.insight.genai.Client") as mock_client:
        mock_client.return_value.models.generate_content.side_effect = RuntimeError("API error")
        result = generate_insight("AAPL", pred, db, api_key="real-looking-key")

    assert result["source"] == "fallback"
    assert "Apple (AAPL)" in result["text"]
    assert "This is an estimate, not financial advice." in result["text"]


def test_gemini_success_is_cached_in_sqlite() -> None:
    db = _make_memory_db()
    pred = _sample_prediction()

    with patch("app.insight.genai.Client") as mock_client:
        mock_client.return_value.models.generate_content.return_value = SimpleNamespace(
            text="Apple moved up recently and sits above its short-term averages. This is an estimate, not financial advice."
        )
        first = generate_insight("AAPL", pred, db, api_key="real-looking-key", model_name="gemini-2.5-flash")
        second = generate_insight("AAPL", pred, db, api_key="real-looking-key", model_name="gemini-2.5-flash")

    assert first["source"] == "gemini"
    assert second == first
    # Second call for the same ticker and date must come from SQLite cache without calling Gemini again.
    assert mock_client.return_value.models.generate_content.call_count == 1
