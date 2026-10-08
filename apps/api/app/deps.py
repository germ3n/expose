from fastapi import Depends, File, Request, UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.errors import ApiError
from app.models import User
from app.services import accounts


def session_token(request: Request) -> str | None:
    return request.cookies.get(get_settings().session_cookie_name)


def optional_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    return accounts.user_for_token(db, session_token(request))


def current_user(user: User | None = Depends(optional_user)) -> User:
    if user is None:
        raise ApiError(401, "unauthenticated")
    return user


def read_upload(upload: UploadFile, max_bytes: int) -> bytes:
    data = upload.file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise ApiError(413, "file_too_large")
    if not data:
        raise ApiError(422, "validation_error", fields={"file": "required"})
    return data


FileUpload = File(...)
