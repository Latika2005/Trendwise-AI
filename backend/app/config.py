import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def get_gemini_api_key() -> str:
    """Read Gemini API key dynamically from environment."""
    return os.getenv("GEMINI_API_KEY", "").strip()


def get_gemini_model() -> str:
    """Read Gemini model name dynamically from environment (never hardcoded)."""
    return os.getenv("GEMINI_MODEL", "").strip()


SUPPORTED_STOCKS: list[dict[str, str]] = [
    {
        "ticker": "RELIANCE.NS",
        "name": "Reliance Industries Ltd.",
        "short_name": "Reliance",
        "exchange": "NSE",
        "sector": "Energy & Conglomerate",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "TCS.NS",
        "name": "Tata Consultancy Services Ltd.",
        "short_name": "TCS",
        "exchange": "NSE",
        "sector": "Information Technology",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "INFY.NS",
        "name": "Infosys Ltd.",
        "short_name": "Infosys",
        "exchange": "NSE",
        "sector": "Information Technology",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "HDFCBANK.NS",
        "name": "HDFC Bank Ltd.",
        "short_name": "HDFC Bank",
        "exchange": "NSE",
        "sector": "Banking & Finance",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "TMPV.NS",
        "name": "Tata Motors Ltd.",
        "short_name": "Tata Motors",
        "exchange": "NSE",
        "sector": "Automobiles",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "ITC.NS",
        "name": "ITC Ltd.",
        "short_name": "ITC",
        "exchange": "NSE",
        "sector": "Consumer Goods",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "AVANTEL.NS",
        "name": "Avantel Ltd.",
        "short_name": "Avantel",
        "exchange": "NSE",
        "sector": "Aerospace & Telecom",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "HBLENGINE.NS",
        "name": "HBL Engineering Ltd.",
        "short_name": "HBL Power",
        "exchange": "NSE",
        "sector": "Industrial & Power",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "SBIN.NS",
        "name": "State Bank of India",
        "short_name": "SBI Bank",
        "exchange": "NSE",
        "sector": "Banking & Finance",
        "currency": "INR",
        "currency_symbol": "₹",
    },
    {
        "ticker": "NVDA",
        "name": "NVIDIA Corporation",
        "short_name": "Nvidia",
        "exchange": "NASDAQ",
        "sector": "Semiconductors & AI",
        "currency": "USD",
        "currency_symbol": "$",
    },
    {
        "ticker": "AAPL",
        "name": "Apple Inc.",
        "short_name": "Apple",
        "exchange": "NASDAQ",
        "sector": "Consumer Technology",
        "currency": "USD",
        "currency_symbol": "$",
    },
    {
        "ticker": "TSLA",
        "name": "Tesla, Inc.",
        "short_name": "Tesla",
        "exchange": "NASDAQ",
        "sector": "Electric Vehicles & Energy",
        "currency": "USD",
        "currency_symbol": "$",
    },
]

STOCK_MAP: dict[str, dict[str, str]] = {
    item["ticker"]: item for item in SUPPORTED_STOCKS
}


def get_data_label(ticker: str) -> str:
    """Return data_label per API contract: NSE Historical Engine for .NS, Yahoo Finance otherwise."""
    return "NSE Historical Engine" if ticker.upper().endswith(".NS") else "Yahoo Finance"
