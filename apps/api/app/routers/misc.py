from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app import e2e
from app.config import get_settings
from app.db import get_db
from app.deps import optional_user, verified_user
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.integrations.stripe_client import InvalidSignature
from app.models import User
from app.repositories import jobs as jobs_repo
from app.schemas import (
    AffiliateOut,
    CancellationIn,
    CancellationOut,
    ErrorResponse,
    InvoiceOut,
    JobOut,
    PlanOut,
    PlanState,
    RegionOut,
    SubscribeIn,
    SupportIn,
    UrlOut,
)
from app.security import client_ip, ip_token, rate_limiter
from app.services import affiliate, billing, cancellations, captcha, regions, support

router = APIRouter()


@router.get("/health", tags=["misc"])
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/regions/{code}", response_model=RegionOut, tags=["misc"], responses={404: {"model": ErrorResponse}})
def get_region(code: str):
    return regions.get_region(code)


@router.get("/jobs/{job_id}", response_model=JobOut, tags=["jobs"], responses={404: {"model": ErrorResponse}})
def get_job(job_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    job = jobs_repo.get(db, job_id)
    if job is None or job.user_id != user.id:
        raise ApiError(404, "job_not_found")
    return JobOut(status=job.status, error_code=job.error_code)  # type: ignore[arg-type]


# ---- affiliate / support -----------------------------------------------------------------------------
@router.get("/affiliate", response_model=AffiliateOut, tags=["affiliate"])
def get_affiliate(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return affiliate.to_out(db, user)


@router.post("/affiliate", response_model=AffiliateOut, tags=["affiliate"])
def create_affiliate_code(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Creates the personal affiliate code (an account keeps its first one)."""
    return affiliate.create_code(db, user)


@router.post("/cancellations", response_model=CancellationOut, tags=["billing"], responses={429: {"model": ErrorResponse}})
def declare_cancellation(body: CancellationIn, request: Request, db: Session = Depends(get_db)):
    """The public cancellation page (§ 312k BGB): no sign-in needed."""
    if not e2e.trusted():
        rate_limiter.check(f"cancel:{ip_token(client_ip(request))}", get_settings().support_messages_per_hour, window=3600)
    if not body.website:
        captcha.verify(body.captcha, client_ip(request))
    return cancellations.submit(db, body)


@router.post("/support", status_code=204, tags=["support"], responses={429: {"model": ErrorResponse}})
def send_support_message(body: SupportIn, request: Request, user: User | None = Depends(optional_user),
                         db: Session = Depends(get_db)):
    if not e2e.trusted():
        rate_limiter.check(f"support:{ip_token(client_ip(request))}", get_settings().support_messages_per_hour, window=3600)
    if not body.website:  # the honeypot already marks a bot; its message is dropped anyway
        captcha.verify(body.captcha, client_ip(request))
    support.submit(db, body, user)
    return Response(status_code=204)


# ---- billing ---------------------------------------------------------------------------------------
@router.get("/billing/plans", response_model=list[PlanOut], tags=["billing"])
def list_plans(db: Session = Depends(get_db)):
    return billing.list_plans(db)


@router.post("/billing/subscribe", response_model=UrlOut, tags=["billing"],
             responses={409: {"model": ErrorResponse}})
def subscribe(body: SubscribeIn, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return UrlOut(url=billing.subscribe(db, user, body.plan, body.interval, body.withdrawal_waiver))


@router.post("/billing/change-plan", response_model=PlanState, tags=["billing"],
             responses={402: {"model": ErrorResponse}, 409: {"model": ErrorResponse}})
def change_plan(body: SubscribeIn, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return billing.change_plan(db, user, body.plan, body.interval)


@router.post("/billing/cancel", response_model=PlanState, tags=["billing"],
             responses={409: {"model": ErrorResponse}, 502: {"model": ErrorResponse}})
def cancel_subscription(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return billing.set_cancellation(db, user, True)


@router.post("/billing/resume", response_model=PlanState, tags=["billing"],
             responses={409: {"model": ErrorResponse}, 502: {"model": ErrorResponse}})
def resume_subscription(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return billing.set_cancellation(db, user, False)


@router.post("/billing/portal", response_model=UrlOut, tags=["billing"])
def billing_portal(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return UrlOut(url=billing.portal(db, user))


@router.get("/billing/invoices", response_model=list[InvoiceOut], tags=["billing"])
def list_invoices(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return billing.invoices(db, user)


@router.get("/billing/invoices/{invoice_id}/pdf", tags=["billing"],
            responses={200: {"content": {"application/pdf": {}}}, 404: {"model": ErrorResponse}})
def invoice_pdf(invoice_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    content, filename = billing.invoice_pdf(db, user, invoice_id)
    return Response(content, media_type="application/pdf", headers={
        "Content-Disposition": f'inline; filename="{filename}"', "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"})


@router.post("/webhooks/stripe", tags=["billing"], responses={400: {"model": ErrorResponse}})
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.body()
    try:
        fresh = billing.handle_webhook(db, payload, request.headers.get("stripe-signature"))
    except InvalidSignature as exc:
        raise ApiError(400, "invalid_signature") from exc
    return {"received": True, "duplicate": not fresh}


# ---- dev-only: completes a fake Stripe checkout (only with the fake gateway) ------------------------------
@router.get("/dev/stripe/checkout/{session_id}", tags=["dev"], include_in_schema=False)
def dev_complete_checkout(session_id: str, db: Session = Depends(get_db)):
    if not get_integrations().stripe.is_fake or get_settings().env == "prod":
        raise ApiError(404, "not_found")
    return RedirectResponse(billing.complete_fake_checkout(db, session_id), status_code=302)
