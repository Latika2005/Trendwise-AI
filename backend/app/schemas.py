from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


class StockSummary(BaseModel):
    name: str
    ticker: str
    currency: str
    price: float
    change: float
    change_percent: float
    as_of_date: str


class HistoryPoint(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: int
    sma_5: float
    sma_10: float
    ema_5: float
    ema_20: float


class StockHistoryResponse(BaseModel):
    ticker: str
    name: str
    currency: str
    range: Literal["1M", "3M", "6M", "1Y"]
    points: list[HistoryPoint]


class ModelMetrics(BaseModel):
    accuracy: float
    precision: float
    recall: float
    f1: float
    train_samples: int
    test_samples: int


class LatestIndicators(BaseModel):
    close: float
    volume: int
    sma_5: float
    sma_10: float
    ema_5: float
    ema_20: float
    daily_return: float
    hl_spread: float
    sma_diff: float
    volume_ratio: float


class FeatureImportance(BaseModel):
    feature: str
    importance: float


class PredictionResponse(BaseModel):
    ticker: str
    name: str
    currency: str
    as_of_date: str
    direction: Literal["UP", "DOWN"]
    confidence: float
    up_votes: int
    down_votes: int
    total_trees: int
    metrics: ModelMetrics
    indicators: LatestIndicators
    top_features: list[FeatureImportance]


class InsightResponse(BaseModel):
    text: str
    source: Literal["gemini", "fallback"]


class PredictionHistoryItem(BaseModel):
    id: int
    ticker: str
    as_of_date: str
    direction: Literal["UP", "DOWN"]
    confidence: float
    up_votes: int
    down_votes: int
    created_at: datetime
