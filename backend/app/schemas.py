from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


class StockItem(BaseModel):
    ticker: str
    name: str
    short_name: str
    exchange: str
    sector: str
    currency: str
    currency_symbol: str


class PriceInfo(BaseModel):
    last: float
    change: float
    change_percent: float


class FeatureImportance(BaseModel):
    feature: str
    importance: float


class PredictionInfo(BaseModel):
    direction: Literal["UP", "DOWN"]
    confidence: float
    model: str
    n_trees: int
    votes_up: int
    votes_down: int
    predicts_for: str
    feature_importance: list[FeatureImportance]


class MetricsInfo(BaseModel):
    accuracy: float
    precision: float
    recall: float
    f1: float
    train_samples: int
    test_samples: int


class IndicatorsInfo(BaseModel):
    sma_5: float
    sma_10: float
    ema_5: float
    ema_20: float
    session_high: float
    session_low: float
    volume: int
    daily_return: float
    feature_count: int


class StockOverviewResponse(BaseModel):
    ticker: str
    name: str
    exchange: str
    sector: str
    currency: str
    currency_symbol: str
    data_label: str
    latest_session: str
    price: PriceInfo
    prediction: PredictionInfo
    metrics: MetricsInfo
    indicators: IndicatorsInfo


class HistoryPoint(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: int
    sma_5: float | None
    sma_10: float | None
    ema_5: float | None
    ema_20: float | None


class StockHistoryResponse(BaseModel):
    ticker: str
    range: Literal["1M", "2M", "ALL"]
    currency_symbol: str
    points: list[HistoryPoint]


class TechnicalDriver(BaseModel):
    title: str
    sentiment: Literal["positive", "neutral", "negative"]
    description: str


class StockInsightResponse(BaseModel):
    ticker: str
    as_of_date: str
    source: Literal["gemini", "fallback"]
    model_name: str
    is_fallback: bool
    executive_takeaway: str
    explanation_paragraphs: list[str]
    analyst_rule_of_thumb: str
    technical_drivers: list[TechnicalDriver]
    risk_watchouts: list[str]
    sessions_analyzed: int


class ErrorDetail(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    error: ErrorDetail
