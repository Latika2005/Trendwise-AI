from typing import Any

from google import genai
from sqlalchemy.orm import Session

from app.config import GEMINI_API_KEY, GEMINI_MODEL, STOCK_MAP, get_currency_symbol
from app.db import get_cached_insight, save_insight


def _is_valid_api_key(api_key: str) -> bool:
    cleaned = api_key.strip()
    return bool(cleaned) and cleaned != "your_key_here"


def build_gemini_prompt(prediction: dict[str, Any], stock_name: str | None = None) -> str:
    """Build the exact beginner-friendly Gemini explanation prompt from the spec."""
    ticker = str(prediction["ticker"]).upper()
    name = stock_name or STOCK_MAP.get(ticker, ticker)
    currency = get_currency_symbol(ticker)
    ind = prediction["indicators"]

    top_features_str = ", ".join(
        f"{item['feature']} ({item['importance']})"
        for item in prediction.get("top_features", [])
    )

    return (
        "You are a friendly stock market explainer for beginners.\n\n"
        f"Stock: {name} ({ticker})\n"
        f"Model prediction for next trading day: {prediction['direction']}\n"
        f"Confidence: {prediction['confidence']}%\n"
        f"Trees voting UP: {prediction['up_votes']} / {prediction['total_trees']}\n"
        f"Latest close: {currency}{ind['close']}\n"
        f"5-day SMA: {currency}{ind['sma_5']}   10-day SMA: {currency}{ind['sma_10']}\n"
        f"5-day EMA: {currency}{ind['ema_5']}   20-day EMA: {currency}{ind['ema_20']}\n"
        f"Daily return: {ind['daily_return']}%\n"
        f"Volume vs 20-day average: {ind['volume_ratio']}x\n"
        f"Top factors in the model: {top_features_str}\n\n"
        f"Task: In under 120 words, explain in very simple English why the model\n"
        f"predicted {prediction['direction']}. Mention 2-3 of the indicators above and what they\n"
        "mean in plain words. Do NOT give buy/sell advice. Do NOT promise results.\n"
        'End with: "This is an estimate, not financial advice."'
    )


def build_fallback_insight(prediction: dict[str, Any], stock_name: str | None = None) -> str:
    """Generate a simple rule-based explanation when Gemini is unavailable or fails."""
    ticker = str(prediction["ticker"]).upper()
    name = stock_name or STOCK_MAP.get(ticker, ticker)
    currency = get_currency_symbol(ticker)
    direction = prediction["direction"]
    confidence = prediction["confidence"]
    up_votes = prediction["up_votes"]
    total_trees = prediction["total_trees"]
    ind = prediction["indicators"]

    if ind["sma_5"] >= ind["sma_10"]:
        sma_phrase = (
            f"the 5-day average price ({currency}{ind['sma_5']}) is above the "
            f"10-day average ({currency}{ind['sma_10']}), pointing to firmer short-term momentum"
        )
    else:
        sma_phrase = (
            f"the 5-day average price ({currency}{ind['sma_5']}) is below the "
            f"10-day average ({currency}{ind['sma_10']}), showing softer short-term momentum"
        )

    if ind["volume_ratio"] >= 1.1:
        vol_phrase = f"Trading activity was busier than usual at {ind['volume_ratio']}x the 20-day average."
    elif ind["volume_ratio"] <= 0.9:
        vol_phrase = f"Trading volume was quieter than normal at {ind['volume_ratio']}x the 20-day average."
    else:
        vol_phrase = f"Trading volume was near normal at {ind['volume_ratio']}x the 20-day average."

    return (
        f"Our Random Forest model leans {direction} for {name} ({ticker}) on the next trading day "
        f"with {confidence}% confidence ({up_votes} of {total_trees} decision trees voted UP). "
        f"After a {ind['daily_return']}% move to {currency}{ind['close']}, {sma_phrase}. "
        f"{vol_phrase} This is an estimate, not financial advice."
    )


def generate_insight(
    ticker: str,
    prediction: dict[str, Any],
    db: Session,
    api_key: str | None = None,
    model_name: str | None = None,
) -> dict[str, str]:
    """Return a cached or freshly generated Gemini (or rule-based fallback) insight."""
    normalized = ticker.strip().upper()
    as_of_date = str(prediction["as_of_date"])
    stock_name = STOCK_MAP.get(normalized, normalized)

    key = GEMINI_API_KEY if api_key is None else api_key
    model = GEMINI_MODEL if model_name is None else model_name
    has_key = _is_valid_api_key(key)

    cached = get_cached_insight(db, normalized, as_of_date)
    if cached is not None:
        # Return cached Gemini insight immediately, or return cached fallback when no key is configured.
        if cached.source == "gemini" or not has_key:
            return {"text": cached.text, "source": cached.source}

    if has_key:
        prompt = build_gemini_prompt(prediction, stock_name=stock_name)
        try:
            client = genai.Client(api_key=key.strip())
            response = client.models.generate_content(model=model, contents=prompt)
            text = (response.text or "").strip()
            if text:
                save_insight(db, normalized, as_of_date, text=text, source="gemini")
                return {"text": text, "source": "gemini"}
        except Exception:
            # Fall back smoothly if Gemini API fails or times out.
            pass

    fallback_text = build_fallback_insight(prediction, stock_name=stock_name)
    save_insight(db, normalized, as_of_date, text=fallback_text, source="fallback")
    return {"text": fallback_text, "source": "fallback"}
