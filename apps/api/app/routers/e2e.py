"""Test-only endpoints, see app/e2e.py. They answer 404 unless the test token is configured and presented."""
import re
from typing import Literal
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import e2e
from app.db import get_db
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import User
from app.repositories import users as users_repo
from app.services import billing, cleanup


def _guard() -> None:
    if not (e2e.enabled() and e2e.trusted()):
        raise ApiError(404, "not_found")


router = APIRouter(prefix="/e2e", include_in_schema=False, dependencies=[Depends(_guard)])


def _test_address(email: str) -> str:
    if not e2e.is_test_email(email):
        raise ApiError(422, "not_a_test_address")
    return email.lower()


class MailLinkIn(BaseModel):
    email: str = Field(max_length=255)
    kind: Literal["verify-email", "reset-password"]


@router.post("/mail-link")
def mail_link(body: MailLinkIn):
    """Path (with token) of the link in the latest mail to this test address."""
    mail = e2e.last_mail(_test_address(body.email))
    found = re.search(rf"https?://[^\s/]+(/[a-z]{{2}}/{body.kind}\?token=[^\s]+)", mail["body"]) if mail else None
    if not found:
        raise ApiError(404, "no_such_mail")
    return {"path": found.group(1)}


class FreeExposesIn(BaseModel):
    email: str = Field(max_length=255)
    n: int = Field(ge=0, le=200)


@router.post("/free-exposes", status_code=204)
def free_exposes(body: FreeExposesIn, db: Session = Depends(get_db)):
    """Free brochures on top of the standard allowance (the example generator needs two dozen)."""
    user = db.scalar(select(User).where(User.email == _test_address(body.email)))
    if user is None:
        raise ApiError(404, "not_found")
    user.free_exposes_bonus = body.n
    db.commit()


class DeleteAccountsIn(BaseModel):
    emails: list[str] = Field(max_length=200)


@router.post("/delete-accounts")
def delete_accounts(body: DeleteAccountsIn, db: Session = Depends(get_db)):
    """Removes test accounts with everything they created (also ones with a plan, which the UI would refuse)."""
    deleted = 0
    for email in body.emails:
        user = db.scalar(select(User).where(User.email == _test_address(email)))
        if user is not None:
            cleanup.delete_account(db, user)
            db.commit()
            deleted += 1
        e2e.forget_mail(email)
    return {"deleted": deleted}


class CompleteCheckoutIn(BaseModel):
    session_id: str = Field(max_length=255)


@router.post("/complete-checkout")
def complete_checkout(body: CompleteCheckoutIn, db: Session = Depends(get_db)):
    """Marks a test account's open checkout session as paid, the way Stripe's webhooks would (its hosted payment
    page cannot be driven by a test browser). Returns the path Stripe would send the browser back to."""
    gateway = get_integrations().stripe
    if not gateway.is_fake and not body.session_id.startswith("cs_test_"):
        raise ApiError(422, "not_a_sandbox_session")
    meta = gateway.checkout_meta(body.session_id)
    if meta is None or not meta.get("user_id"):
        raise ApiError(404, "checkout_session_not_found")
    buyer = users_repo.get(db, meta["user_id"])
    if buyer is None or not e2e.is_test_email(buyer.email):
        raise ApiError(422, "not_a_test_address")
    back = urlsplit(billing.settle_checkout(db, body.session_id, meta))
    return {"path": back.path + (f"?{back.query}" if back.query else "")}
