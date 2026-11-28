from contextlib import asynccontextmanager
from typing import Literal

import pandas as pd
from fastapi import Depends, FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.config import STOCK_MAP, SUPPORTED_STOCKS, get_currency_symbol
from app.data import DataFetchError, UnknownTickerError, fetch_stock_data, validate_ticker
from app.db import get_db, get_prediction_history, init_db, save_prediction
from app.features import build_features
from app.insight import generate_insight
from app.model import predict_stock
from app.schemas import (
    HealthResponse,
    HistoryPoint,
    InsightResponse,
    PredictionHistoryItem,
    PredictionResponse,
    StockHistoryResponse,
    StockSummary,
)

RANGE_DAYS: dict[str, int] = {
    "1M": 30,
    "3M": 90,
    "6M": 180,
    "1Y": 365,
}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="TrendWise AI API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(UnknownTickerError)
async def unknown_ticker_handler(_request: Request, exc: UnknownTickerError) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": str(exc)})


@app.exception_handler(DataFetchError)
async def data_fetch_error_handler(_request: Request, exc: DataFetchError) -> JSONResponse:
    return JSONResponse(status_code=503, content={"detail": str(exc)})


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(status="ok")


@app.get("/stocks", response_model=list[StockSummary])
def list_stocks() -> list[StockSummary]:
    """Return supported stocks with latest close price and day change."""
    summaries: list[StockSummary] = []
    for item in SUPPORTED_STOCKS:
        ticker = item["ticker"]
        df = fetch_stock_data(ticker)
        latest = df.iloc[-1]
        prev_close = float(df.iloc[-2]["close"]) if len(df) >= 2 else float(latest["close"])
        latest_close = float(latest["close"])
        change = latest_close - prev_close
        change_pct = (change / prev_close * 100.0) if prev_close > 0 else 0.0

        summaries.append(
            StockSummary(
                name=item["name"],
                ticker=ticker,
                currency=get_currency_symbol(ticker),
                price=round(latest_close, 2),
                change=round(change, 2),
                change_percent=round(change_pct, 2),
                as_of_date=pd.Timestamp(latest["date"]).strftime("%Y-%m-%d"),
            )
        )
    return summaries


@app.get("/stocks/{ticker}/history", response_model=StockHistoryResponse)
def stock_history(
    ticker: str,
    range: Literal["1M", "3M", "6M", "1Y"] = Query(default="3M"),
) -> StockHistoryResponse:
    """Return historical OHLCV and moving averages for the requested range."""
    normalized = validate_ticker(ticker)
    raw_df = fetch_stock_data(normalized)
    featured = build_features(raw_df)
    if featured.empty:
        raise DataFetchError(f"No historical feature points available for {normalized}.")

    latest_date = pd.Timestamp(featured["date"].iloc[-1])
    cutoff_date = latest_date - pd.Timedelta(days=RANGE_DAYS[range])
    sliced = featured[featured["date"] >= cutoff_date]
    if sliced.empty:
        sliced = featured.tail(30)

    points = [
        HistoryPoint(
            date=pd.Timestamp(row["date"]).strftime("%Y-%m-%d"),
            open=round(float(row["open"]), 2),
            high=round(float(row["high"]), 2),
            low=round(float(row["low"]), 2),
            close=round(float(row["close"]), 2),
            volume=int(round(float(row["volume"]))),
            sma_5=round(float(row["sma_5"]), 2),
            sma_10=round(float(row["sma_10"]), 2),
            ema_5=round(float(row["ema_5"]), 2),
            ema_20=round(float(row["ema_20"]), 2),
        )
        for _, row in sliced.iterrows()
    ]

    return StockHistoryResponse(
        ticker=normalized,
        name=STOCK_MAP[normalized],
        currency=get_currency_symbol(normalized),
        range=range,
        points=points,
    )


@app.get("/predict/{ticker}", response_model=PredictionResponse)
def predict_next_day(ticker: str, db: Session = Depends(get_db)) -> PredictionResponse:
    """Predict next-day stock direction, save to SQLite, and return metrics and indicators."""
    normalized = validate_ticker(ticker)
    result = predict_stock(normalized)

    save_prediction(
        db=db,
        ticker=normalized,
        as_of_date=result["as_of_date"],
        direction=result["direction"],
        confidence=result["confidence"],
        up_votes=result["up_votes"],
        down_votes=result["down_votes"],
    )

    return PredictionResponse(
        **result,
        name=STOCK_MAP[normalized],
        currency=get_currency_symbol(normalized),
    )


@app.get("/insight/{ticker}", response_model=InsightResponse)
def stock_insight(ticker: str, db: Session = Depends(get_db)) -> InsightResponse:
    """Generate or return cached Gemini/fallback plain-English explanation."""
    normalized = validate_ticker(ticker)
    prediction = predict_stock(normalized)
    insight = generate_insight(ticker=normalized, prediction=prediction, db=db)
    return InsightResponse(**insight)


@app.get("/history/predictions", response_model=list[PredictionHistoryItem])
def prediction_history(
    ticker: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[PredictionHistoryItem]:
    """Return past predictions saved in SQLite, optionally filtered by ticker."""
    normalized = validate_ticker(ticker) if ticker else None
    records = get_prediction_history(db=db, ticker=normalized)
    return [
        PredictionHistoryItem(
            id=row.id,
            ticker=row.ticker,
            as_of_date=row.as_of_date,
            direction=row.direction,
            confidence=row.confidence,
            up_votes=row.up_votes,
            down_votes=row.down_votes,
            created_at=row.created_at,
        )
        for row in records
    ]
