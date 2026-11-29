# TrendWise AI

**TrendWise AI** is a stock market dashboard with a responsive web/PWA frontend, an Expo mobile app, and a FastAPI backend. It retrieves historical market data from Yahoo Finance and uses a scikit-learn Random Forest model to estimate the next trading session's direction. The dashboard also presents technical indicators, historical prices, model metrics, feature importances, and explanatory market insights.

> **Disclaimer:** TrendWise AI is an educational project, not financial advice. Predictions are estimates based on historical data and are not guarantees of future performance. Verify information independently before making financial decisions.

## GitHub repository description

> Full-stack stock dashboard with a FastAPI backend, Yahoo Finance data, Random Forest predictions, responsive web/PWA frontend, and Expo mobile app.

## Features

- Live historical price data from Yahoo Finance; yfinance does not require an API key.
- Random Forest next-session direction estimates, tree votes, evaluation metrics, and feature importances.
- Interactive price history, technical indicators, stock search, and market insights.
- Optional Google Gemini-generated insight text with a rule-based fallback when no Gemini key is configured.
- Responsive static web frontend and installable Progressive Web App (PWA).
- Expo / React Native mobile application connected to the same API.
- FastAPI endpoints for supported stocks, search, overview, history, insights, and health checks.

The configured stock list is defined in `backend/app/config.py`. Predictions and market data availability depend on Yahoo Finance, network access, and the selected ticker.

## Technology

- **Backend:** Python, FastAPI, pandas, yfinance, scikit-learn
- **Web:** HTML, CSS, JavaScript
- **Mobile:** Expo, React Native, TypeScript
- **Optional AI insights:** Google Gemini API

## Project layout

```text
trendwise/
├── backend/       # FastAPI API, data fetching, model, and tests
├── frontend/      # Static web app and PWA
├── mobile/        # Expo / React Native app
├── requirements.txt
└── run_frontend.py
```

## Run locally

### Web app and backend together

Requirements: Python 3.11 or newer and an internet connection.

From the project root, create a virtual environment and install the Python requirements:

**Windows PowerShell**

```powershell
python -m venv backend/.venv
.\backend\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run_frontend.py
```

**macOS / Linux**

```bash
python3 -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r requirements.txt
python run_frontend.py
```

Open [http://localhost:8501](http://localhost:8501). The launcher starts the API on port `8000` and the web frontend on port `8501`; stop both with **Ctrl+C**. For a phone on the same Wi-Fi network, use the local network address printed by the launcher.

If PowerShell prevents virtual environment activation, either allow activation according to your organization's policy or invoke `backend\.venv\Scripts\python.exe -m pip install -r requirements.txt` and `backend\.venv\Scripts\python.exe run_frontend.py` from the project root.

### Run the API separately

From the `backend/` directory:

```bash
python -m venv .venv
```

Activate the environment (`.\.venv\Scripts\Activate.ps1` in Windows PowerShell, or `source .venv/bin/activate` on macOS/Linux), then run:

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API health check is at [http://localhost:8000/health](http://localhost:8000/health); interactive API documentation is at [http://localhost:8000/docs](http://localhost:8000/docs).

## Optional Gemini configuration

Gemini is optional; the application can return fallback insights without it. To enable Gemini locally:

1. Copy `backend/.env.example` to `backend/.env`.
2. Get an API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
3. Set the values in `backend/.env`:

   ```env
   GEMINI_API_KEY=your_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```

Never put this key in web or mobile client code, or commit it to GitHub. For deployment, configure it as an environment variable in the backend hosting provider instead. **Yahoo Finance does not require a key.**

## Mobile app

Requirements: Node.js and npm. From the `mobile/` directory, install the locked dependencies and launch Expo:

```bash
npm ci
npm start
```

For a physical device or a deployed build, configure the API base URL as `EXPO_PUBLIC_API_URL`. For local device testing, use the development computer's LAN IP address, not `localhost`:

**Windows PowerShell**

```powershell
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.20:8000"
npm start
```

**macOS / Linux**

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000 npm start
```

Replace the example address with the backend's reachable address. For a published app, use the backend's public HTTPS URL and rebuild the app after changing its Expo environment variable.

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service health check |
| `GET` | `/api/stocks` | List supported stocks |
| `GET` | `/api/stocks/search?q={query}` | Search the supported list |
| `GET` | `/api/stocks/{ticker}/overview` | Latest price, Random Forest estimate, metrics, and indicators |
| `GET` | `/api/stocks/{ticker}/history?range=...` | Historical OHLCV data and indicators (`1M`, `2M`, or `ALL`) |
| `GET` | `/api/stocks/{ticker}/insight` | Market insight and explanation |

## Tests and type-check

Run backend tests from the `backend/` directory:

```bash
python -m pytest
```

Run the mobile TypeScript check from `mobile/`:

```bash
npx tsc --noEmit
```

## Deployment overview

Deploy the backend and frontend separately:

1. Deploy `backend/` as a Python web service. Install dependencies with `pip install -r requirements.txt`; use `uvicorn app.main:app --host 0.0.0.0 --port $PORT` as the start command where the provider supplies `PORT`.
2. Ensure the backend host allows outbound internet access for Yahoo Finance. Configure optional Gemini environment variables in the host dashboard, not in source files.
3. Deploy the contents of `frontend/` as a static site over HTTPS. Configure `window.TRENDWISE_API_URL` to the backend's public URL **before** the `api.js` script loads in `frontend/index.html`. For example:

   ```html
   <script>window.TRENDWISE_API_URL = "https://your-backend.example";</script>
   <script src="api.js"></script>
   ```

4. For Expo builds, set `EXPO_PUBLIC_API_URL` to that same public backend URL in the build environment and rebuild.

The backend currently allows cross-origin requests from any origin. Before production use, restrict CORS to the deployed frontend origin and review the hosting provider's security, availability, and rate-limiting options. Provider-specific settings may vary.

## Data and usage notes

- Yahoo Finance data is provided by a third party and may be delayed, incomplete, or unavailable. The service requires outbound internet access.
- The Random Forest output is an estimate, not a certainty or a recommendation to buy or sell.
- Do not commit credentials, local `.env` files, virtual environments, or dependency folders.
- No project license is currently specified. Add a `LICENSE` file before presenting the repository as open source with reuse terms.
