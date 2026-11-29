/**
 * TrendWise AI - Frontend API Client
 * Matches the FastAPI contract in backend/app/main.py.
 */

const TrendWiseAPI = (() => {
  const defaultHost = ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? "127.0.0.1"
    : window.location.hostname;
  const defaultUrl = `${window.location.protocol === "https:" ? "https:" : "http:"}//${defaultHost}:8000`;
  const BASE_URL = (
    window.TRENDWISE_API_URL ||
    localStorage.getItem("trendwise-api-url") ||
    defaultUrl
  ).replace(/\/+$/, "");
  const TIMEOUT_MS = 25000;

  async function request(path) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(`${BASE_URL}${path}`, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const message = payload?.error?.message || `Backend returned ${response.status}.`;
        throw new Error(message);
      }
      return payload;
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error(`Request timed out. Check that the backend is running at ${BASE_URL}.`);
      }
      if (error instanceof TypeError) {
        throw new Error(`Cannot reach backend at ${BASE_URL}. Check the server and API URL.`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    BASE_URL,
    health: () => request("/health"),
    getStocks: () => request("/api/stocks"),
    searchStocks: (query) =>
      request(`/api/stocks/search?q=${encodeURIComponent(query)}`),
    getOverview: (ticker) =>
      request(`/api/stocks/${encodeURIComponent(ticker)}/overview`),
    getHistory: (ticker, range = "1M") =>
      request(
        `/api/stocks/${encodeURIComponent(ticker)}/history?range=${encodeURIComponent(range)}`
      ),
    getInsight: (ticker) =>
      request(`/api/stocks/${encodeURIComponent(ticker)}/insight`),
  };
})();
