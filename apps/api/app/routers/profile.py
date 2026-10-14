from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import verified_user
from app.integrations.registry import get_integrations
from app.models import User
from app.schemas import ProfileOut, ProfilePatch
from app.services import profile

router = APIRouter(tags=["profile"])


@router.get("/profile", response_model=ProfileOut)
def get_profile(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return profile.to_out(db, user)


@router.patch("/profile", response_model=ProfileOut)
def patch_profile(body: ProfilePatch, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return profile.patch(db, user, body)


def image_response(key: str) -> Response:
    storage = get_integrations().storage
    ext = key.rsplit(".", 1)[-1]
    mime = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}.get(ext, "application/octet-stream")
    return Response(storage.get(key), media_type=mime,
                    headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=300"})
