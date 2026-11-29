# TrendWise AI — Frontend (PWA Web & Mobile App)

Responsive, zero-dependency HTML5/CSS3/JS frontend and installable **Progressive Web App (PWA)** for TrendWise AI.

---

## ✨ Frontend Features

- **Welcome & Profile Login Page**: Users create a trader profile (`Full Name`, `Email/Phone`, `Experience Level`) before entering the app.
- **Search-First Homepage**: Clean search bar with live autocomplete and quick-select stock pills (`Reliance`, `TCS`, `Infosys`, `HDFC Bank`, `Nvidia`, `Apple`, etc.).
- **Stock Details Page**: Interactive Canvas Candlestick & Volume chart (with `SMA 5`, `SMA 10`, `EMA 5`, `EMA 20` overlays), 50-Tree Random Forest Predictor card, Gemini AI Market Explainer with Voice Read-Aloud, and CSV-exportable Historical Feature Matrix.
- **Light & Dark Modes**: High-contrast theme toggle in the navbar and footer.
- **Installable Mobile App (PWA)**: Includes `manifest.json`, `sw.js`, and `192x192` / `512x512` icons—installable directly on Android/iOS or packageable for Google Play Store via [PWABuilder](https://www.pwabuilder.com).

---

## 🚀 How to Run Frontend Only

Requires **Python 3** (standard library only — no `pip install` needed).

From the project root:
```bash
python run_frontend.py
```
- **Desktop:** `http://localhost:8501`
- **Mobile (same Wi-Fi):** `http://<your-local-ip>:8501`

*(Or open `frontend/index.html` using VS Code's **Live Server** extension.)*

---

## 🔌 Connecting to the Backend

`api.js` connects to `http://127.0.0.1:8000` by default (`/health`, `/predict/{ticker}`, `/users`).
- If the FastAPI backend is running, live ML predictions and metrics automatically populate the UI.
- If the backend is offline, the frontend gracefully falls back to its built-in client-side simulation.
- For production deployment, set `window.TRENDWISE_API_URL` (or `localStorage.setItem("trendwise-api-url", "https://your-backend-url")`).

---

## 📁 Frontend Files

```text
frontend/
├── README.md
├── requirements.txt
├── index.html
├── styles.css
├── api.js
├── app.js
├── manifest.json
├── sw.js
└── icons/
    ├── icon-192.png
    └── icon-512.png
```
