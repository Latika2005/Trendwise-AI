"""Quick helper script to check that every configured ticker returns valid yfinance data."""

import yfinance as yf

from app.config import SUPPORTED_STOCKS
from app.data import MIN_REQUIRED_ROWS


def main() -> None:
    failed: list[str] = []
    for stock in SUPPORTED_STOCKS:
        ticker = stock["ticker"]
        try:
            df = yf.Ticker(ticker).history(period="5y", interval="1d", auto_adjust=True)
            rows = len(df)
            last_date = df.index[-1].strftime("%Y-%m-%d") if rows > 0 else "N/A"
            status = "OK" if rows >= MIN_REQUIRED_ROWS else f"LOW_ROWS ({rows} < {MIN_REQUIRED_ROWS})"
            print(f"{ticker:14} | {stock['short_name']:12} | rows={rows:4} | last={last_date} | {status}")
            if rows < MIN_REQUIRED_ROWS:
                failed.append(ticker)
        except Exception as exc:
            print(f"{ticker:14} | {stock['short_name']:12} | ERROR: {exc}")
            failed.append(ticker)

    if failed:
        print(f"\nFailed tickers ({len(failed)}): {', '.join(failed)}")
    else:
        print("\nAll configured tickers returned sufficient yfinance data.")


if __name__ == "__main__":
    main()
