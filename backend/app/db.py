from datetime import datetime, timezone
from typing import Generator

from sqlalchemy import DateTime, Float, Index, Integer, String, Text, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

from app.config import DATABASE_URL


def _build_engine(database_url: str = DATABASE_URL):
    connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    return create_engine(database_url, connect_args=connect_args)


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


class PredictionRecord(Base):
    __tablename__ = "predictions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    ticker: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    as_of_date: Mapped[str] = mapped_column(String(20), nullable=False)
    direction: Mapped[str] = mapped_column(String(10), nullable=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    up_votes: Mapped[int] = mapped_column(Integer, nullable=False)
    down_votes: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (Index("ix_predictions_ticker_date", "ticker", "as_of_date"),)


class InsightRecord(Base):
    __tablename__ = "insights"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    ticker: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    as_of_date: Mapped[str] = mapped_column(String(20), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    source: Mapped[str] = mapped_column(String(20), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (Index("ix_insights_ticker_date", "ticker", "as_of_date"),)


def init_db() -> None:
    """Create database tables if they do not exist."""
    Base.metadata.create_all(bind=engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def save_prediction(
    db: Session,
    ticker: str,
    as_of_date: str,
    direction: str,
    confidence: float,
    up_votes: int,
    down_votes: int,
) -> PredictionRecord:
    """Upsert a prediction record per (ticker, as_of_date) to keep history clean."""
    normalized = ticker.strip().upper()
    existing = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.ticker == normalized, PredictionRecord.as_of_date == as_of_date)
        .first()
    )
    now = datetime.now(timezone.utc)
    if existing is not None:
        existing.direction = direction
        existing.confidence = confidence
        existing.up_votes = up_votes
        existing.down_votes = down_votes
        existing.created_at = now
        db.commit()
        db.refresh(existing)
        return existing

    record = PredictionRecord(
        ticker=normalized,
        as_of_date=as_of_date,
        direction=direction,
        confidence=confidence,
        up_votes=up_votes,
        down_votes=down_votes,
        created_at=now,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_prediction_history(
    db: Session,
    ticker: str | None = None,
    limit: int = 30,
) -> list[PredictionRecord]:
    """Fetch past saved predictions ordered newest first."""
    query = db.query(PredictionRecord)
    if ticker:
        query = query.filter(PredictionRecord.ticker == ticker.strip().upper())
    return (
        query.order_by(PredictionRecord.as_of_date.desc(), PredictionRecord.created_at.desc())
        .limit(limit)
        .all()
    )


def get_cached_insight(db: Session, ticker: str, as_of_date: str) -> InsightRecord | None:
    """Return cached insight for (ticker, as_of_date) if present."""
    normalized = ticker.strip().upper()
    return (
        db.query(InsightRecord)
        .filter(InsightRecord.ticker == normalized, InsightRecord.as_of_date == as_of_date)
        .first()
    )


def save_insight(
    db: Session,
    ticker: str,
    as_of_date: str,
    text: str,
    source: str,
) -> InsightRecord:
    """Insert or update the cached insight for (ticker, as_of_date)."""
    normalized = ticker.strip().upper()
    existing = get_cached_insight(db, normalized, as_of_date)
    now = datetime.now(timezone.utc)
    if existing is not None:
        existing.text = text
        existing.source = source
        existing.created_at = now
        db.commit()
        db.refresh(existing)
        return existing

    record = InsightRecord(
        ticker=normalized,
        as_of_date=as_of_date,
        text=text,
        source=source,
        created_at=now,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
