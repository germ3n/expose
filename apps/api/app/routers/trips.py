"""Trip endpoints: the AI plan (day plans, places, phrases, safety tips, packing list, budget split)."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import verified_user
from app.models import User
from app.schemas import ErrorResponse, JobRef
from app.services import exposes as svc
from app.services import plan

router = APIRouter(tags=["trips"])
ERR = {404: {"model": ErrorResponse}, 409: {"model": ErrorResponse}}


@router.post("/exposes/{expose_id}/plan/generate", response_model=JobRef,
             responses={**ERR, 422: {"model": ErrorResponse}, 429: {"model": ErrorResponse}})
def generate_plan(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Day plans, places, phrases, safety tips, packing list and budget split (replaces the earlier ones)."""
    e = svc.get_owned(db, user, expose_id)
    return JobRef(job_id=plan.request(db, user, e))
