import AsyncStorage from '@react-native-async-storage/async-storage';

const WATCHLIST_KEY = '@trendwise_watchlist_v1';

export async function loadWatchlist(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(WATCHLIST_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export async function toggleWatchlistTicker(ticker: string): Promise<string[]> {
  const normalized = ticker.trim().toUpperCase();
  const current = await loadWatchlist();
  const exists = current.includes(normalized);
  const updated = exists
    ? current.filter((item) => item !== normalized)
    : [...current, normalized];
  await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(updated));
  return updated;
}
