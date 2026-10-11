from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models import Expose, ExposeFile, ExposeText, Job, LocationResult


def get_owned(db: Session, user_id: str, expose_id: str) -> Expose | None:
    return db.scalar(select(Expose).where(Expose.id == expose_id, Expose.user_id == user_id))


def get(db: Session, expose_id: str) -> Expose | None:
    return db.get(Expose, expose_id)


def list_for_user(db: Session, user_id: str) -> list[Expose]:
    return list(db.scalars(select(Expose).where(Expose.user_id == user_id).order_by(Expose.updated_at.desc())))


def list_files(db: Session, expose_id: str, kinds: tuple[str, ...]) -> list[ExposeFile]:
    return list(
        db.scalars(
            select(ExposeFile)
            .where(ExposeFile.expose_id == expose_id, ExposeFile.kind.in_(kinds))
            .order_by(ExposeFile.position, ExposeFile.created_at)
        )
    )


def get_file(db: Session, file_id: str) -> ExposeFile | None:
    return db.get(ExposeFile, file_id)


def get_texts(db: Session, expose_id: str) -> dict[str, ExposeText]:
    return {t.kind: t for t in db.scalars(select(ExposeText).where(ExposeText.expose_id == expose_id))}


def get_location_items(db: Session, expose_id: str, *, include_removed: bool = False) -> list[LocationResult]:
    """Places of the analysis. Removed ones stay as tombstones (distance -1) so a re-analysis does not bring them back."""
    q = select(LocationResult).where(LocationResult.expose_id == expose_id)
    if not include_removed:
        q = q.where(LocationResult.distance_m >= 0)
    return list(db.scalars(q))


def replace_location_items(db: Session, expose_id: str, items: list[LocationResult]) -> None:
    db.execute(delete(LocationResult).where(LocationResult.expose_id == expose_id))
    db.add_all(items)


def count_jobs(db: Session, expose_id: str, kind: str) -> int:
    return len(list(db.scalars(select(Job.id).where(Job.expose_id == expose_id, Job.kind == kind))))
