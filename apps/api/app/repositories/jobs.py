from sqlalchemy.orm import Session

from app.models import Job


def get(db: Session, job_id: str) -> Job | None:
    return db.get(Job, job_id)


def add(db: Session, job: Job) -> Job:
    db.add(job)
    db.flush()
    return job
