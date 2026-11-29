# TrendWise AI — Frontend (PWA Web & Mobile App)

Responsive, zero-dependency HTML5/CSS3/JS frontend and installable **Progressive Web App (PWA)** for TrendWise AI.

---

## Frontend Features

- **Welcome & Profile Login Page**: Users create a trader profile (`Full Name`, `Email/Phone`, `Experience Level`) before entering the app.
- **Search-First Homepage**: Search autocomplete and quick-select stock pills for the backend's supported stocks.
- **Stock Details Page**: Live price and prediction metrics, historical candlestick and volume charts, backend-generated market insights, and CSV-exportable historical data.
- **Light & Dark Modes**: Theme toggle in the navbar and footer.
- **Installable Mobile App (PWA)**: Includes `manifest.json`, `sw.js`, and `192x192` / `512x512` icons.

## Run the Connected App

Install the backend dependencies once from `backend/`:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Then run from the project root:

```powershell
python run_frontend.py
```

This starts both the FastAPI backend (port `8000`) and the frontend. The backend continues using yfinance for market data and the existing Random Forest model. Stop both with Ctrl+C.

- **Desktop:** `http://localhost:8501`
- **Mobile (same Wi-Fi):** `http://<your-local-ip>:8501`

For mobile access, make sure ports `8501` and `8000` are reachable on the computer running the app.

## Backend Connection

The frontend uses these FastAPI endpoints:

- `GET /health`
- `GET /api/stocks` and `GET /api/stocks/search?q=`
- `GET /api/stocks/{ticker}/overview`
- `GET /api/stocks/{ticker}/history?range=1M|2M|ALL`
- `GET /api/stocks/{ticker}/insight`

The stock profile created by the welcome form is stored locally in the browser; this backend does not expose a user endpoint. If the API cannot be reached, the dashboard reports the issue and retains its demo data.

For a deployed frontend/backend or a non-default API host, set `window.TRENDWISE_API_URL` before `api.js` loads, or run `localStorage.setItem("trendwise-api-url", "https://your-backend-url")` in the browser console.

## Deploying the Web App

1. Deploy the `backend/` directory as a Python web service. Use `pip install -r requirements.txt` as the build command and `uvicorn app.main:app --host 0.0.0.0 --port $PORT` as the start command. The service needs outbound internet access for yfinance.
2. Copy the public HTTPS URL assigned by the backend host. In `frontend/index.html`, add the following immediately before the `api.js` script tag, replacing the example URL:

   ```html
   <script>window.TRENDWISE_API_URL = "https://your-backend-host.example";</script>
   <script src="api.js"></script>
   ```

3. Deploy the contents of `frontend/` as a static site at the domain root, then use HTTPS for both the site and API.

The Gemini key comes from [Google AI Studio](https://aistudio.google.com/app/apikey). Add it as the backend host's `GEMINI_API_KEY` environment variable, and set `GEMINI_MODEL` to `gemini-2.5-flash`. These settings are optional: without the key, the API uses its rule-based insight fallback. **Do not put the Gemini key in frontend code or commit it.** yfinance requires no API key.

For the Expo build, set `EXPO_PUBLIC_API_URL` to the same backend URL in the Expo project's build environment and rebuild the app.

## Expo Mobile App

Install Node.js LTS, then from `mobile/` install the locked dependencies and run the typecheck:

```powershell
npm ci
npx tsc --noEmit
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.20:8000"
npx expo start
```

For a physical device, replace `192.168.1.20` with the computer's LAN address. The existing TypeScript dependency is included in `mobile/package.json`; no extra editor extension is required.

## Frontend Files

```text
frontend/
├── README.md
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
