from fastapi import APIRouter, Depends, Response, UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import FileUpload, read_upload, verified_user
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import User
from app.repositories import users as users_repo
from app.schemas import ProfileOut, ProfilePatch
from app.services import files, profile

router = APIRouter(tags=["profile"])


@router.get("/profile", response_model=ProfileOut)
def get_profile(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return profile.to_out(db, user)


@router.patch("/profile", response_model=ProfileOut)
def patch_profile(body: ProfilePatch, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return profile.patch(db, user, body)


def _upload(which: str, file: UploadFile, user: User, db: Session) -> ProfileOut:
    data = read_upload(file, get_settings().max_image_mb * 1024 * 1024)
    files.set_profile_image(db, user, which, data)
    return profile.to_out(db, user)


@router.post("/profile/logo", response_model=ProfileOut)
def upload_logo(file: UploadFile = FileUpload, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return _upload("logo", file, user, db)


@router.post("/profile/photo", response_model=ProfileOut)
def upload_photo(file: UploadFile = FileUpload, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return _upload("photo", file, user, db)


def image_response(key: str) -> Response:
    storage = get_integrations().storage
    ext = key.rsplit(".", 1)[-1]
    mime = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}.get(ext, "application/octet-stream")
    return Response(storage.get(key), media_type=mime,
                    headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=300"})


def _serve(which: str, user: User, db: Session) -> Response:
    p = users_repo.get_profile(db, user.id)
    key = p.logo_key if which == "logo" else p.photo_key
    if not key:
        raise ApiError(404, "file_not_found")
    return image_response(key)


@router.get("/profile/logo", responses={200: {"content": {"image/*": {}}}})
def get_logo(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return _serve("logo", user, db)


@router.get("/profile/photo", responses={200: {"content": {"image/*": {}}}})
def get_photo(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return _serve("photo", user, db)
