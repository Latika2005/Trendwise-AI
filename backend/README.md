# TrendWise AI — Backend API

FastAPI backend for **TrendWise AI**, predicting next-trading-day stock direction (`UP` / `DOWN`) with a per-ticker scikit-learn Random Forest and generating plain-English explanations via Google Gemini (with a deterministic rule-based fallback and SQLite caching).

## Setup

1. Create and activate a Python 3.11+ virtual environment inside `backend/`:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. Configure environment variables:
   ```powershell
   Copy-Item .env.example .env
   ```
   Edit `.env` and set:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```
   *(If `GEMINI_API_KEY` or `GEMINI_MODEL` is left blank, `/api/stocks/{ticker}/insight` cleanly returns template fallback text with `"is_fallback": true`.)*

3. Verify Yahoo Finance data availability for all configured tickers:
   ```powershell
   python verify_tickers.py
   ```

## Run the Server

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Endpoints

- `GET /health`
- `GET /api/stocks`
- `GET /api/stocks/search?q=`
- `GET /api/stocks/{ticker}/overview`
- `GET /api/stocks/{ticker}/history?range=1M|2M|ALL`
- `GET /api/stocks/{ticker}/insight`

The overview prediction includes the 50 tree votes and the model's normalized feature importances.

## Run Tests

```powershell
pytest -v
```
