from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Expose, ExposeFile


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
