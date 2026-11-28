import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from google import genai
from google.genai import types

from app.config import BASE_DIR, get_gemini_api_key, get_gemini_model

INSIGHTS_DB_PATH: Path = BASE_DIR / "insights_cache.db"

ANALYST_RULE_OF_THUMB: str = (
    "Always look at both Volume and Moving Averages together. "
    "An upward price move with high volume is much stronger than a price move on low volume."
)


def _get_connection(db_path: Path = INSIGHTS_DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS insights (
            ticker TEXT NOT NULL,
            as_of_date TEXT NOT NULL,
            source TEXT NOT NULL,
            model_name TEXT NOT NULL,
            is_fallback INTEGER NOT NULL,
            executive_takeaway TEXT NOT NULL,
            explanation_paragraphs TEXT NOT NULL,
            created_at TEXT NOT NULL,
            PRIMARY KEY (ticker, as_of_date)
        )
        """
    )
    return conn


def get_cached_insight_text(
    ticker: str,
    as_of_date: str,
    db_path: Path = INSIGHTS_DB_PATH,
) -> dict[str, Any] | None:
    """Retrieve cached Gemini/fallback narrative from SQLite for (ticker, as_of_date)."""
    conn = _get_connection(db_path)
    try:
        row = conn.execute(
            """
            SELECT source, model_name, is_fallback, executive_takeaway, explanation_paragraphs
            FROM insights
            WHERE ticker = ? AND as_of_date = ?
            """,
            (ticker.upper(), as_of_date),
        ).fetchone()
    finally:
        conn.close()

    if row is None:
        return None
    return {
        "source": row[0],
        "model_name": row[1],
        "is_fallback": bool(row[2]),
        "executive_takeaway": row[3],
        "explanation_paragraphs": json.loads(row[4]),
    }


def save_cached_insight_text(
    ticker: str,
    as_of_date: str,
    source: str,
    model_name: str,
    is_fallback: bool,
    executive_takeaway: str,
    explanation_paragraphs: list[str],
    db_path: Path = INSIGHTS_DB_PATH,
) -> None:
    """Persist generated narrative in SQLite keyed by (ticker, as_of_date)."""
    conn = _get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO insights (
                ticker, as_of_date, source, model_name, is_fallback,
                executive_takeaway, explanation_paragraphs, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(ticker, as_of_date) DO UPDATE SET
                source = excluded.source,
                model_name = excluded.model_name,
                is_fallback = excluded.is_fallback,
                executive_takeaway = excluded.executive_takeaway,
                explanation_paragraphs = excluded.explanation_paragraphs,
                created_at = excluded.created_at
            """,
            (
                ticker.upper(),
                as_of_date,
                source,
                model_name,
                int(is_fallback),
                executive_takeaway,
                json.dumps(explanation_paragraphs),
                datetime.now(timezone.utc).isoformat(),
            ),
        )
        conn.commit()
    finally:
        conn.close()


def evaluate_technical_drivers(
    sma_5: float,
    sma_10: float,
    volume: int,
    volume_ratio: float,
    daily_return: float,
    session_high: float,
    session_low: float,
    close: float,
    currency_symbol: str,
) -> list[dict[str, str]]:
    """Compute the exact 3 rule-based technical drivers from indicator values."""
    # 1. 5-Day vs 10-Day Moving Average (neutral if relative difference < 0.1%).
    rel_diff = abs(sma_5 - sma_10) / sma_10 if sma_10 != 0 else 0.0
    if rel_diff < 0.001:
        ma_sentiment = "neutral"
        ma_desc = (
            f"Short-term average ({currency_symbol}{sma_5:.2f}) is within 0.1% of the "
            f"10-day average ({currency_symbol}{sma_10:.2f}), signaling neutral momentum."
        )
    elif sma_5 > sma_10:
        ma_sentiment = "positive"
        ma_desc = (
            f"Short-term average ({currency_symbol}{sma_5:.2f}) is above the "
            f"10-day average ({currency_symbol}{sma_10:.2f}), which is a bullish signal."
        )
    else:
        ma_sentiment = "negative"
        ma_desc = (
            f"Short-term average ({currency_symbol}{sma_5:.2f}) is below the "
            f"10-day average ({currency_symbol}{sma_10:.2f}), which is a bearish signal."
        )

    # 2. Trading Volume Activity
    if volume_ratio >= 1.25 and daily_return > 0:
        vol_sentiment = "positive"
        vol_desc = (
            f"Volume was {volume:,} shares ({volume_ratio:.2f}x the 20-day average) alongside a "
            f"{daily_return:+.2f}% gain, showing strong buying interest."
        )
    elif volume_ratio >= 1.25 and daily_return < 0:
        vol_sentiment = "negative"
        vol_desc = (
            f"Volume was {volume:,} shares ({volume_ratio:.2f}x the 20-day average) during a "
            f"{daily_return:+.2f}% drop, showing heavy selling pressure."
        )
    else:
        vol_sentiment = "neutral"
        vol_desc = (
            f"Volume was {volume:,} shares ({volume_ratio:.2f}x the 20-day average), "
            "close to the normal level."
        )

    # 3. Intraday High/Low Spread (thirds of the day's range)
    spread = session_high - session_low
    if spread <= 0:
        hl_sentiment = "neutral"
        hl_desc = (
            f"Price finished flat within the day's narrow range "
            f"({currency_symbol}{session_low:.2f} to {currency_symbol}{session_high:.2f})."
        )
    else:
        pos = (close - session_low) / spread
        if pos > (2.0 / 3.0):
            hl_sentiment = "positive"
            hl_desc = (
                f"Price closed in the upper part of the day's range "
                f"({currency_symbol}{session_low:.2f} to {currency_symbol}{session_high:.2f}), showing strength."
            )
        elif pos < (1.0 / 3.0):
            hl_sentiment = "negative"
            hl_desc = (
                f"Price closed in the lower part of the day's range "
                f"({currency_symbol}{session_low:.2f} to {currency_symbol}{session_high:.2f}), showing weakness."
            )
        else:
            hl_sentiment = "neutral"
            hl_desc = (
                f"Price closed near the middle of the day's range "
                f"({currency_symbol}{session_low:.2f} to {currency_symbol}{session_high:.2f}), reflecting balanced trading."
            )

    return [
        {
            "title": "5-Day vs 10-Day Moving Average",
            "sentiment": ma_sentiment,
            "description": ma_desc,
        },
        {
            "title": "Trading Volume Activity",
            "sentiment": vol_sentiment,
            "description": vol_desc,
        },
        {
            "title": "Intraday High/Low Spread",
            "sentiment": hl_sentiment,
            "description": hl_desc,
        },
    ]


def build_risk_watchouts(direction: str) -> list[str]:
    """Return the exact 3 risk watchouts conditioned on the predicted direction."""
    second_item = (
        "A break below the 10-day moving average would invalidate the current upward trajectory."
        if direction == "UP"
        else "A move back above the 10-day moving average would invalidate the current downward trajectory."
    )
    return [
        "Short-term price swings can be influenced by macroeconomic announcements or global market sentiment.",
        second_item,
        "Machine learning predictions reflect historical probabilities and do not guarantee future gains.",
    ]


def build_gemini_json_prompt(overview: dict[str, Any]) -> str:
    """Build the Gemini prompt requesting JSON-only executive_takeaway and 2 paragraphs."""
    sym = overview["currency_symbol"]
    pred = overview["prediction"]
    ind = overview["indicators"]
    metrics = overview["metrics"]
    vol_ratio = overview.get("_volume_ratio", 1.0)

    return (
        "You are a friendly stock market explainer for beginners.\n\n"
        f"Stock: {overview['name']} ({overview['ticker']})\n"
        f"Direction: {pred['direction']}\n"
        f"Confidence: {pred['confidence']}%\n"
        f"Tree votes: {pred['votes_up']} UP, {pred['votes_down']} DOWN out of {pred['n_trees']} trees\n"
        f"Sessions analysed: {metrics['train_samples']}\n"
        f"Last close: {sym}{overview['price']['last']}\n"
        f"5-day SMA: {sym}{ind['sma_5']} | 10-day SMA: {sym}{ind['sma_10']}\n"
        f"5-day EMA: {sym}{ind['ema_5']} | 20-day EMA: {sym}{ind['ema_20']}\n"
        f"Daily return: {ind['daily_return']}%\n"
        f"Volume: {ind['volume']:,} shares ({vol_ratio}x 20-day average)\n\n"
        "Instructions:\n"
        "- Use very simple English for beginners. Keep total words under 120.\n"
        "- executive_takeaway: 1 short sentence summing up the prediction in plain English.\n"
        "- explanation_paragraphs: exactly 2 short paragraphs.\n"
        "  * Paragraph 1: what the model looked at (sessions analysed, 50 trees, 5-day vs 10-day average).\n"
        "  * Paragraph 2: daily return, volume, and how many trees voted UP or DOWN.\n"
        "- Never give buy/sell advice and never promise results.\n"
        "- The text must agree strictly with the real direction and numbers above.\n"
        'Reply with JSON only: {"executive_takeaway": "...", "explanation_paragraphs": ["...", "..."]}'
    )


def build_fallback_narrative(overview: dict[str, Any]) -> tuple[str, list[str]]:
    """Build template-based executive_takeaway and 2 explanation_paragraphs."""
    sym = overview["currency_symbol"]
    pred = overview["prediction"]
    ind = overview["indicators"]
    sessions = overview["metrics"]["train_samples"]
    vol_ratio = overview.get("_volume_ratio", 1.0)

    direction = pred["direction"]
    confidence = pred["confidence"]
    votes_up = pred["votes_up"]
    votes_down = pred["votes_down"]
    n_trees = pred["n_trees"]

    if ind["sma_5"] > ind["sma_10"]:
        ma_relation = f"above its 10-day average ({sym}{ind['sma_10']:.2f})"
    elif ind["sma_5"] < ind["sma_10"]:
        ma_relation = f"below its 10-day average ({sym}{ind['sma_10']:.2f})"
    else:
        ma_relation = f"equal to its 10-day average ({sym}{ind['sma_10']:.2f})"

    takeaway = (
        f"The 50-tree Random Forest estimates a {direction} move for {overview['name']} "
        f"with {confidence}% confidence based on recent price and volume patterns."
    )
    paragraph_1 = (
        f"The model analysed {sessions} historical trading sessions using {n_trees} decision trees. "
        f"It compared the 5-day average ({sym}{ind['sma_5']:.2f}), which sits {ma_relation}."
    )
    paragraph_2 = (
        f"On the latest session, the stock had a {ind['daily_return']:+.2f}% daily return on "
        f"{ind['volume']:,} shares ({vol_ratio:.2f}x average volume), with {votes_up} trees voting UP "
        f"and {votes_down} voting DOWN."
    )
    return takeaway, [paragraph_1, paragraph_2]


def _parse_gemini_json(raw_text: str) -> tuple[str, list[str]] | None:
    """Safely parse Gemini JSON output and validate required fields."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()

    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError:
        return None

    if not isinstance(parsed, dict):
        return None

    takeaway = parsed.get("executive_takeaway")
    paragraphs = parsed.get("explanation_paragraphs")
    if (
        not isinstance(takeaway, str)
        or not takeaway.strip()
        or not isinstance(paragraphs, list)
        or len(paragraphs) != 2
        or not all(isinstance(p, str) and p.strip() for p in paragraphs)
    ):
        return None

    return takeaway.strip(), [p.strip() for p in paragraphs]


def generate_stock_insight(
    overview: dict[str, Any],
    api_key: str | None = None,
    model_name: str | None = None,
    db_path: Path | None = None,
) -> dict[str, Any]:
    """Generate or fetch cached Gemini/fallback insight matching API_CONTRACT.md."""
    resolved_db = INSIGHTS_DB_PATH if db_path is None else db_path
    ticker = overview["ticker"]
    as_of_date = overview["latest_session"]
    ind = overview["indicators"]
    pred = overview["prediction"]
    sessions_analyzed = int(overview["metrics"]["train_samples"])
    vol_ratio = float(overview.get("_volume_ratio", 1.0))

    resolved_key = get_gemini_api_key() if api_key is None else api_key.strip()
    resolved_model = get_gemini_model() if model_name is None else model_name.strip()
    gemini_ready = bool(resolved_key) and bool(resolved_model)

    cached = get_cached_insight_text(ticker, as_of_date, db_path=resolved_db)
    if cached is not None and (not cached["is_fallback"] or not gemini_ready):
        narrative = cached
    else:
        narrative = None
        if gemini_ready:
            prompt = build_gemini_json_prompt(overview)
            try:
                client = genai.Client(api_key=resolved_key)
                response = client.models.generate_content(
                    model=resolved_model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json"
                    ),
                )
                parsed = _parse_gemini_json(response.text or "")
                if parsed is not None:
                    takeaway, paragraphs = parsed
                    narrative = {
                        "source": "gemini",
                        "model_name": resolved_model,
                        "is_fallback": False,
                        "executive_takeaway": takeaway,
                        "explanation_paragraphs": paragraphs,
                    }
            except Exception:
                narrative = None

        if narrative is None:
            takeaway, paragraphs = build_fallback_narrative(overview)
            narrative = {
                "source": "fallback",
                "model_name": resolved_model,
                "is_fallback": True,
                "executive_takeaway": takeaway,
                "explanation_paragraphs": paragraphs,
            }

        save_cached_insight_text(
            ticker=ticker,
            as_of_date=as_of_date,
            source=narrative["source"],
            model_name=narrative["model_name"],
            is_fallback=narrative["is_fallback"],
            executive_takeaway=narrative["executive_takeaway"],
            explanation_paragraphs=narrative["explanation_paragraphs"],
            db_path=resolved_db,
        )

    return {
        "ticker": ticker,
        "as_of_date": as_of_date,
        "source": narrative["source"],
        "model_name": narrative["model_name"],
        "is_fallback": narrative["is_fallback"],
        "executive_takeaway": narrative["executive_takeaway"],
        "explanation_paragraphs": narrative["explanation_paragraphs"],
        "analyst_rule_of_thumb": ANALYST_RULE_OF_THUMB,
        "technical_drivers": evaluate_technical_drivers(
            sma_5=ind["sma_5"],
            sma_10=ind["sma_10"],
            volume=ind["volume"],
            volume_ratio=vol_ratio,
            daily_return=ind["daily_return"],
            session_high=ind["session_high"],
            session_low=ind["session_low"],
            close=overview["price"]["last"],
            currency_symbol=overview["currency_symbol"],
        ),
        "risk_watchouts": build_risk_watchouts(pred["direction"]),
        "sessions_analyzed": sessions_analyzed,
    }
