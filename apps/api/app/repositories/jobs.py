from datetime import datetime

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Job


def get(db: Session, job_id: str) -> Job | None:
    return db.get(Job, job_id)


def add(db: Session, job: Job) -> Job:
    db.add(job)
    db.flush()
    return job


AI_KINDS = ("extract_pdf", "import_url")  # plus every text_* kind


def count_ai_jobs(db: Session, user_id: str, since: datetime, *, active_only: bool = False) -> int:
    """Jobs of this account that call the AI model, created since `since` (failed ones count: they cost tokens too)."""
    q = select(func.count()).select_from(Job).where(
        Job.user_id == user_id, Job.created_at >= since, or_(Job.kind.in_(AI_KINDS), Job.kind.startswith("text_", autoescape=True)))
    if active_only:
        q = q.where(Job.status.in_(("pending", "running")))
    return db.scalar(q) or 0
