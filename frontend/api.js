/**
 * TrendWise AI - Frontend API Client
 * Aligned with backend/app/main.py & backend/app/model.py.
 * Falls back gracefully to client-side simulation when backend is offline.
 */

const TrendWiseAPI = (() => {
  // For deployed mobile/web app, set window.TRENDWISE_API_URL or localStorage "trendwise-api-url"
  const BASE_URL =
    window.TRENDWISE_API_URL ||
    localStorage.getItem("trendwise-api-url") ||
    "http://127.0.0.1:8000";
  const TIMEOUT_MS = 4000;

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
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    BASE_URL,
    health: async () => (await request("/health")) || (await request("/api/health")),
    saveUser: async (user) => {
      const payload = {
        method: "POST",
        body: JSON.stringify({
          name: user.name,
          contact: user.contact,
          experience_level: user.exp || "Intermediate",
        }),
      };
      return (await request("/users", payload)) || (await request("/api/users", payload));
    },
    getPrediction: async (ticker, userName = "Guest") => {
      const q = encodeURIComponent(ticker);
      const u = encodeURIComponent(userName);
      return (
        (await request(`/predict/${q}?user_name=${u}`)) ||
        (await request(`/api/predict/${q}?user_name=${u}`))
      );
    },
  };
})();
