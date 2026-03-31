"""
database.py – SQLite-backed daily health log store.

Stores each prediction result per calendar date per user.
Provides 7-day history retrieval and trend computation.
"""

import json
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import List, Optional

from sqlalchemy import (
    Column, String, Float, Date, DateTime, Integer,
    create_engine, select
)
from sqlalchemy.orm import DeclarativeBase, Session

# ── SQLite setup ────────────────────────────────────────────────────────────
DB_PATH = Path(__file__).resolve().parent / "health_logs.db"
engine = create_engine(f"sqlite:///{DB_PATH}", echo=False)


class Base(DeclarativeBase):
    pass


class HealthLog(Base):
    __tablename__ = "health_logs"

    id            = Column(Integer, primary_key=True, autoincrement=True)
    user_id       = Column(String, index=True, default="default")
    log_date      = Column(Date, index=True)
    created_at    = Column(DateTime, default=datetime.utcnow)
    payload_json  = Column(String)          # raw input JSON
    health_score  = Column(Float)
    risk_level    = Column(String)
    cardio_prob   = Column(Float)
    diabetes_prob = Column(Float)
    sleep_label   = Column(String)
    activity      = Column(String)


Base.metadata.create_all(engine)


# ── Helpers ─────────────────────────────────────────────────────────────────

def save_log(
    payload: dict,
    health_score: float,
    risk_level: str,
    cardio_prob: float,
    diabetes_prob: float,
    sleep_label: str,
    activity: str,
    user_id: str = "default",
) -> HealthLog:
    """Persist a prediction result. One row per day (upsert by date+user)."""
    today = date.today()
    with Session(engine) as session:
        # Delete existing row for today to allow re-prediction on same day
        stmt = select(HealthLog).where(
            HealthLog.user_id == user_id,
            HealthLog.log_date == today,
        )
        existing = session.execute(stmt).scalar_one_or_none()
        if existing:
            session.delete(existing)

        log = HealthLog(
            user_id=user_id,
            log_date=today,
            payload_json=json.dumps(payload),
            health_score=health_score,
            risk_level=risk_level,
            cardio_prob=cardio_prob,
            diabetes_prob=diabetes_prob,
            sleep_label=sleep_label,
            activity=activity,
        )
        session.add(log)
        session.commit()
        session.refresh(log)
        return log


def get_last_n_days(n: int = 7, user_id: str = "default") -> List[HealthLog]:
    """Return up to `n` most-recent log rows, oldest first."""
    cutoff = date.today() - timedelta(days=n - 1)
    with Session(engine) as session:
        stmt = (
            select(HealthLog)
            .where(HealthLog.user_id == user_id, HealthLog.log_date >= cutoff)
            .order_by(HealthLog.log_date)
        )
        return session.execute(stmt).scalars().all()


def compute_trend(logs: List[HealthLog]) -> str:
    """
    Determine health trend from a list of logs (sorted oldest → newest).
    Returns 'improving', 'worsening', or 'stable'.
    """
    if len(logs) < 2:
        return "stable"

    scores = [log.health_score for log in logs]
    # Simple linear regression slope
    n = len(scores)
    xs = list(range(n))
    x_mean = sum(xs) / n
    y_mean = sum(scores) / n
    num   = sum((x - x_mean) * (y - y_mean) for x, y in zip(xs, scores))
    denom = sum((x - x_mean) ** 2 for x in xs) or 1
    slope = num / denom

    if slope > 0.5:
        return "improving"
    elif slope < -0.5:
        return "worsening"
    return "stable"


def get_history_summary(user_id: str = "default") -> dict:
    """Return a summary dict of the last 7 days for the frontend."""
    logs = get_last_n_days(7, user_id)
    trend = compute_trend(logs)
    return {
        "trend": trend,
        "days_logged": len(logs),
        "avg_health_score": round(
            sum(l.health_score for l in logs) / len(logs), 1
        ) if logs else None,
        "history": [
            {
                "date": str(l.log_date),
                "healthScore": round(l.health_score, 1),
                "riskLevel": l.risk_level,
                "cardioProb": round(l.cardio_prob, 1),
                "diabetesProb": round(l.diabetes_prob, 1),
                "sleepDisorder": l.sleep_label,
                "activity": l.activity,
            }
            for l in logs
        ],
    }
