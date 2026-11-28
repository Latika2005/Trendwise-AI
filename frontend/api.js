/**
 * TrendWise AI - Frontend API Client
 * Connects the static frontend to the FastAPI backend when running.
 * Falls back gracefully to client-side simulation when running standalone.
 */

const TrendWiseAPI = (() => {
  // Change this URL when deploying the backend to production
  const BASE_URL = window.TRENDWISE_API_URL || "http://127.0.0.1:8000";
  const TIMEOUT_MS = 2500;

  async function request(path, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(`${BASE_URL}${path}`, {
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        ...options,
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      // Backend not running or unreachable -> frontend falls back to offline mode
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    BASE_URL,
    health: () => request("/api/health"),
    saveUser: (user) =>
      request("/api/users", {
        method: "POST",
        body: JSON.stringify({
          name: user.name,
          contact: user.contact,
          experience_level: user.exp || "Intermediate",
        }),
      }),
    getPrediction: (ticker, userName = "Guest") =>
      request(`/api/predict/${encodeURIComponent(ticker)}?user_name=${encodeURIComponent(userName)}`),
  };
})();
