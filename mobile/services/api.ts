import axios from 'axios';

export type HistoryRange = '1M' | '2M' | 'ALL';

export interface StockItem {
  ticker: string;
  name: string;
  short_name: string;
  exchange: string;
  sector: string;
  currency: string;
  currency_symbol: string;
}

export interface StockOverviewResponse {
  ticker: string;
  name: string;
  exchange: string;
  sector: string;
  currency: string;
  currency_symbol: string;
  data_label: string;
  latest_session: string;
  price: {
    last: number;
    change: number;
    change_percent: number;
  };
  prediction: {
    direction: 'UP' | 'DOWN';
    confidence: number;
    model: string;
    n_trees: number;
    votes_up: number;
    votes_down: number;
    predicts_for: string;
  };
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1: number;
    train_samples: number;
    test_samples: number;
  };
  indicators: {
    sma_5: number;
    sma_10: number;
    ema_5: number;
    ema_20: number;
    session_high: number;
    session_low: number;
    volume: number;
    daily_return: number;
    feature_count: number;
  };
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

export interface TechnicalDriver {
  title: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  description: string;
}

export interface StockInsightResponse {
  ticker: string;
  as_of_date: string;
  source: 'gemini' | 'fallback';
  model_name: string;
  is_fallback: boolean;
  executive_takeaway: string;
  explanation_paragraphs: string[];
  analyst_rule_of_thumb: string;
  technical_drivers: TechnicalDriver[];
  risk_watchouts: string[];
  sessions_analyzed: number;
}

export const API_BASE_URL: string = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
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

export async function fetchStocks(): Promise<StockItem[]> {
  const { data } = await apiClient.get<StockItem[]>('/api/stocks');
  return data;
}

export async function searchStocks(q: string): Promise<StockItem[]> {
  const { data } = await apiClient.get<StockItem[]>('/api/stocks/search', {
    params: { q },
  });
  return data;
}

export async function fetchStockOverview(ticker: string): Promise<StockOverviewResponse> {
  const { data } = await apiClient.get<StockOverviewResponse>(
    `/api/stocks/${encodeURIComponent(ticker)}/overview`
  );
  return data;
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

export async function fetchStockInsight(ticker: string): Promise<StockInsightResponse> {
  const { data } = await apiClient.get<StockInsightResponse>(
    `/api/stocks/${encodeURIComponent(ticker)}/insight`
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
