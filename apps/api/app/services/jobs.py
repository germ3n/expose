"""Job table + runner. `run_job` is what a TaskQueue executes (in-process thread now, Cloud Tasks later)."""
import logging
from datetime import timedelta

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_sessionmaker, utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Job
from app.repositories import jobs as repo

log = logging.getLogger("jobs")


def create_and_enqueue(db: Session, *, user_id: str, expose_id: str | None, kind: str, payload: dict | None = None) -> Job:
    job = repo.add(db, Job(user_id=user_id, expose_id=expose_id, kind=kind, payload=payload or {}, status="pending"))
    db.commit()
    get_integrations().queue.enqueue(job.id)  # after commit so the worker can see the row
    return job


def check_ai_budget(db: Session, user_id: str) -> None:
    """Refuses a new AI job (429) when the account has too many running or has used up its rolling minute/hour/day budget.
    Without this an account could start unlimited model calls by creating more exposés."""
    s = get_settings()
    now = utcnow()
    checks = (
        # a job stuck in pending/running (crashed worker) stops counting after 10 minutes
        (s.ai_jobs_max_concurrent, now - timedelta(minutes=10), True),
        (s.ai_jobs_per_minute, now - timedelta(minutes=1), False),
        (s.ai_jobs_per_hour, now - timedelta(hours=1), False),
        (s.ai_jobs_per_day, now - timedelta(days=1), False),
    )
    for limit, since, active in checks:
        if limit > 0 and repo.count_ai_jobs(db, user_id, since, active_only=active) >= limit:
            raise ApiError(429, "ai_rate_limited", "too many AI requests, try again later")


def run_job(job_id: str) -> None:
    from app.services import extraction, listing_import, location, texts

    handlers = {
        "extract_pdf": extraction.run,
        "import_url": listing_import.run,
        "location": location.run,
        "text_welcome": texts.run,
        "text_location": texts.run,
        "text_contact": texts.run,
    }
    with get_sessionmaker()() as db:
        job = repo.get(db, job_id)
        if job is None or job.status != "pending":
            return
        job.status = "running"
        job.updated_at = utcnow()
        db.commit()
        try:
            handlers[job.kind](db, job)
            job.status = "done"
        except ApiError as exc:
            db.rollback()
            job.status, job.error_code, job.error = "failed", exc.code, exc.message
            _on_failure(db, job)
        except Exception as exc:  # noqa: BLE001
            db.rollback()
            log.exception("job %s (%s) failed", job.id, job.kind)
            job.status, job.error_code, job.error = "failed", "internal_error", str(exc)[:1000]
            _on_failure(db, job)
        job.updated_at = utcnow()
        db.commit()


def _on_failure(db: Session, job: Job) -> None:
    if job.kind == "location" and job.expose_id:
        from app.models import Expose

        e = db.get(Expose, job.expose_id)
        if e and e.location_analyses_count > 0:
            e.location_analyses_count -= 1  # a failed analysis does not use up the allowance
