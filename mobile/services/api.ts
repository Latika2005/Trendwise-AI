import axios from 'axios';

export type HistoryRange = '1M' | '2M' | 'ALL';

export interface StockSummary {
  name: string;
  ticker: string;
  short_name: string;
  exchange: string;
  sector: string;
  currency: string;
}

interface BackendStock {
  name: string;
  ticker: string;
  short_name: string;
  exchange: string;
  sector: string;
  currency: string;
  currency_symbol: string;
}

export interface HistoryPoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma_5: number | null;
  sma_10: number | null;
  ema_5: number | null;
  ema_20: number | null;
}

export interface StockHistoryResponse {
  ticker: string;
  range: HistoryRange;
  currency_symbol: string;
  points: HistoryPoint[];
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  train_samples: number;
  test_samples: number;
}

export interface LatestIndicators {
  close: number;
  volume: number;
  sma_5: number;
  sma_10: number;
  ema_5: number;
  ema_20: number;
  daily_return: number;
  hl_spread: number;
  sma_diff: number;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
}

export interface PredictionResponse {
  ticker: string;
  name: string;
  currency: string;
  as_of_date: string;
  direction: 'UP' | 'DOWN';
  confidence: number;
  up_votes: number;
  down_votes: number;
  total_trees: number;
  metrics: ModelMetrics;
  indicators: LatestIndicators;
  top_features: FeatureImportance[];
}

export interface InsightResponse {
  text: string;
  source: 'gemini' | 'fallback';
}

interface StockOverviewResponse {
  ticker: string;
  name: string;
  currency_symbol: string;
  latest_session: string;
  price: {
    last: number;
    change: number;
    change_percent: number;
  };
  prediction: {
    direction: 'UP' | 'DOWN';
    confidence: number;
    n_trees: number;
    votes_up: number;
    votes_down: number;
    feature_importance: FeatureImportance[];
  };
  metrics: ModelMetrics;
  indicators: {
    sma_5: number;
    sma_10: number;
    ema_5: number;
    ema_20: number;
    session_high: number;
    session_low: number;
    volume: number;
    daily_return: number;
  };
}

interface StockInsightResponse {
  source: 'gemini' | 'fallback';
  executive_takeaway: string;
  explanation_paragraphs: string[];
  analyst_rule_of_thumb: string;
  technical_drivers: Array<{ title: string; description: string }>;
  risk_watchouts: string[];
}

export const API_BASE_URL: string = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data as
      | { error?: { message?: string }; detail?: string }
      | undefined;
    const message = responseData?.error?.message || responseData?.detail;
    if (message) {
      return message;
    }
    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. Make sure the backend server is running.';
    }
    if (!error.response) {
      return `Cannot reach backend at ${API_BASE_URL}. Check Wi-Fi and EXPO_PUBLIC_API_URL.`;
    }
    return `Server error (${error.response.status}). Please try again.`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

export async function fetchStocks(): Promise<StockSummary[]> {
  const { data } = await apiClient.get<BackendStock[]>('/api/stocks');
  return data.map(stock => ({
    name: stock.name,
    ticker: stock.ticker,
    short_name: stock.short_name,
    exchange: stock.exchange,
    sector: stock.sector,
    currency: stock.currency_symbol,
  }));
}

export async function fetchStockHistory(
  ticker: string,
  range: HistoryRange
): Promise<StockHistoryResponse> {
  const { data } = await apiClient.get<StockHistoryResponse>(
    `/api/stocks/${encodeURIComponent(ticker)}/history`,
    { params: { range } }
  );
  return data;
}

export async function fetchPrediction(ticker: string): Promise<PredictionResponse> {
  const { data } = await apiClient.get<StockOverviewResponse>(
    `/api/stocks/${encodeURIComponent(ticker)}/overview`
  );
  return {
    ticker: data.ticker,
    name: data.name,
    currency: data.currency_symbol,
    as_of_date: data.latest_session,
    direction: data.prediction.direction,
    confidence: data.prediction.confidence,
    up_votes: data.prediction.votes_up,
    down_votes: data.prediction.votes_down,
    total_trees: data.prediction.n_trees,
    metrics: data.metrics,
    indicators: {
      close: data.price.last,
      volume: data.indicators.volume,
      sma_5: data.indicators.sma_5,
      sma_10: data.indicators.sma_10,
      ema_5: data.indicators.ema_5,
      ema_20: data.indicators.ema_20,
      daily_return: data.indicators.daily_return,
      hl_spread: data.indicators.session_high - data.indicators.session_low,
      sma_diff: data.indicators.sma_5 - data.indicators.sma_10,
    },
    top_features: data.prediction.feature_importance,
  };
}

export async function fetchInsight(ticker: string): Promise<InsightResponse> {
  const { data } = await apiClient.get<StockInsightResponse>(
    `/api/stocks/${encodeURIComponent(ticker)}/insight`
  );
  const sections = [
    data.executive_takeaway,
    ...data.explanation_paragraphs,
    data.analyst_rule_of_thumb,
    ...data.technical_drivers.map(driver => `${driver.title}: ${driver.description}`),
    `Risks: ${data.risk_watchouts.join(' ')}`,
  ];
  return { text: sections.join('\n\n'), source: data.source };
}

export async function checkHealth(): Promise<boolean> {
  try {
    const { data } = await apiClient.get<{ status: string }>('/health', { timeout: 5000 });
    return data?.status === 'ok';
  } catch {
    return false;
  }
}
