import math
from typing import Any

import pandas as pd
from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import STOCK_MAP, SUPPORTED_STOCKS
from app.data import DataFetchError, UnknownTickerError, fetch_stock_data, validate_ticker
from app.features import compute_all_indicators
from app.insight import generate_stock_insight
from app.model import predict_stock
from app.schemas import (
    HealthResponse,
    HistoryPoint,
    StockHistoryResponse,
    StockInsightResponse,
    StockItem,
    StockOverviewResponse,
)

RANGE_COUNTS: dict[str, int | None] = {
    "1M": 21,
    "2M": 42,
    "ALL": None,
}

app = FastAPI(title="TrendWise AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _error_response(status_code: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"error": {"code": code, "message": message}},
    )


@app.exception_handler(UnknownTickerError)
async def unknown_ticker_handler(_request: Request, exc: UnknownTickerError) -> JSONResponse:
    return _error_response(404, "UNKNOWN_TICKER", str(exc))


@app.exception_handler(DataFetchError)
async def data_unavailable_handler(_request: Request, exc: DataFetchError) -> JSONResponse:
    return _error_response(503, "DATA_UNAVAILABLE", str(exc))


@app.exception_handler(Exception)
async def internal_error_handler(_request: Request, _exc: Exception) -> JSONResponse:
    return _error_response(500, "INTERNAL_ERROR", "An unexpected internal error occurred.")


def _opt_round(val: Any) -> float | None:
    if val is None or pd.isna(val):
        return None
    f = float(val)
    if not math.isfinite(f):
        return None
    return round(f, 2)


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(status="ok")


@app.get("/api/stocks", response_model=list[StockItem])
def list_stocks() -> list[StockItem]:
    """Return all supported stocks."""
    return [StockItem(**item) for item in SUPPORTED_STOCKS]


@app.get("/api/stocks/search", response_model=list[StockItem])
def search_stocks(q: str = Query(default="")) -> list[StockItem]:
    """Filter supported stocks case-insensitively by name, short_name, or ticker."""
    term = q.strip().lower()
    if not term:
        return [StockItem(**item) for item in SUPPORTED_STOCKS]

    matches = [
        StockItem(**item)
        for item in SUPPORTED_STOCKS
        if term in item["name"].lower()
        or term in item["short_name"].lower()
        or term in item["ticker"].lower()
    ]
    return matches


@app.get("/api/stocks/{ticker}/overview", response_model=StockOverviewResponse)
def stock_overview(ticker: str) -> StockOverviewResponse:
    """Return latest price, Random Forest prediction, test metrics, and indicators."""
    result = predict_stock(ticker)
    clean_payload = {k: v for k, v in result.items() if not k.startswith("_")}
    return StockOverviewResponse(**clean_payload)


@app.get("/api/stocks/{ticker}/history", response_model=StockHistoryResponse)
def stock_history(
    ticker: str,
    range: str = Query(default="ALL"),
) -> StockHistoryResponse | JSONResponse:
    """Return historical OHLCV and indicators computed on full series, sliced to range."""
    normalized = validate_ticker(ticker)
    normalized_range = range.strip().upper()
    if normalized_range not in RANGE_COUNTS:
        return _error_response(
            400,
            "BAD_RANGE",
            f"Invalid range '{range}'. Expected one of: 1M, 2M, ALL.",
        )

    raw_df = fetch_stock_data(normalized)
    full_df = compute_all_indicators(raw_df)

    limit = RANGE_COUNTS[normalized_range]
    sliced = full_df.tail(limit) if limit is not None else full_df

    points = [
        HistoryPoint(
            date=pd.Timestamp(row["date"]).strftime("%Y-%m-%d"),
            open=round(float(row["open"]), 2),
            high=round(float(row["high"]), 2),
            low=round(float(row["low"]), 2),
            close=round(float(row["close"]), 2),
            volume=int(round(float(row["volume"]))),
            sma_5=_opt_round(row["sma_5"]),
            sma_10=_opt_round(row["sma_10"]),
            ema_5=_opt_round(row["ema_5"]),
            ema_20=_opt_round(row["ema_20"]),
        )
        for _, row in sliced.iterrows()
    ]

    return StockHistoryResponse(
        ticker=normalized,
        range=normalized_range,  # type: ignore[arg-type]
        currency_symbol=STOCK_MAP[normalized]["currency_symbol"],
        points=points,
    )


@app.get("/api/stocks/{ticker}/insight", response_model=StockInsightResponse)
def stock_insight(ticker: str) -> StockInsightResponse:
    """Return Gemini (or fallback) market insight + deterministic drivers and watchouts."""
    overview = predict_stock(ticker)
    insight_payload = generate_stock_insight(overview)
    return StockInsightResponse(**insight_payload)
