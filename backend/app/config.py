import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./trendwise.db")

SUPPORTED_STOCKS: list[dict[str, str]] = [
    {"name": "Reliance Industries", "ticker": "RELIANCE.NS"},
    {"name": "TCS", "ticker": "TCS.NS"},
    {"name": "Infosys", "ticker": "INFY.NS"},
    {"name": "HDFC Bank", "ticker": "HDFCBANK.NS"},
    {"name": "Nvidia", "ticker": "NVDA"},
    {"name": "Apple", "ticker": "AAPL"},
]

STOCK_MAP: dict[str, str] = {item["ticker"]: item["name"] for item in SUPPORTED_STOCKS}


def get_currency_symbol(ticker: str) -> str:
    """Return ₹ for NSE (.NS) stocks and $ for others."""
    return "₹" if ticker.upper().endswith(".NS") else "$"
