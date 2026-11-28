import axios from 'axios';

export type HistoryRange = '1M' | '3M' | '6M' | '1Y';

export interface StockSummary {
  name: string;
  ticker: string;
  currency: string;
  price: number;
  change: number;
  change_percent: number;
  as_of_date: string;
}

export interface HistoryPoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma_5: number;
  sma_10: number;
  ema_5: number;
  ema_20: number;
}

export interface StockHistoryResponse {
  ticker: string;
  name: string;
  currency: string;
  range: HistoryRange;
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
  volume_ratio: number;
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

export const API_BASE_URL: string = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = (error.response?.data as { detail?: string } | undefined)?.detail;
    if (detail) {
      return detail;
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
  const { data } = await apiClient.get<StockSummary[]>('/stocks');
  return data;
}

export async function fetchStockHistory(
  ticker: string,
  range: HistoryRange
): Promise<StockHistoryResponse> {
  const { data } = await apiClient.get<StockHistoryResponse>(
    `/stocks/${encodeURIComponent(ticker)}/history`,
    { params: { range } }
  );
  return data;
}

export async function fetchPrediction(ticker: string): Promise<PredictionResponse> {
  const { data } = await apiClient.get<PredictionResponse>(
    `/predict/${encodeURIComponent(ticker)}`
  );
  return data;
}

export async function fetchInsight(ticker: string): Promise<InsightResponse> {
  const { data } = await apiClient.get<InsightResponse>(
    `/insight/${encodeURIComponent(ticker)}`
  );
  return data;
}

export async function checkHealth(): Promise<boolean> {
  try {
    const { data } = await apiClient.get<{ status: string }>('/health', { timeout: 5000 });
    return data?.status === 'ok';
  } catch {
    return false;
  }
}
