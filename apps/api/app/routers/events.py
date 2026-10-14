"""Event endpoints: the AI plan, the guest list, and the public RSVP link (premium).

The guest list is editable after the packet was downloaded (it lives apart from the locked packet data), and the
RSVP page is public: anyone with the link can answer, so it is rate-limited and behind the captcha."""
from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import verified_user
from app.models import User
from app.schemas import (
    ErrorResponse,
    GuestOut,
    GuestPatch,
    GuestsIn,
    JobRef,
    RsvpEventOut,
    RsvpIn,
    RsvpLinkOut,
)
from app.security import client_ip
from app.services import exposes as svc
from app.services import guests, plan

router = APIRouter(tags=["events"])
ERR = {404: {"model": ErrorResponse}, 409: {"model": ErrorResponse}}


@router.post("/exposes/{expose_id}/plan/generate", response_model=JobRef,
             responses={**ERR, 422: {"model": ErrorResponse}, 429: {"model": ErrorResponse}})
def generate_plan(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Planning timeline, run-of-show, budget split and vendor inquiries (replaces the earlier ones of this event)."""
    e = svc.get_owned(db, user, expose_id)
    return JobRef(job_id=plan.request(db, user, e))


@router.get("/exposes/{expose_id}/guests", response_model=list[GuestOut], responses=ERR)
def list_guests(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    return [guests.to_out(g) for g in guests.list_guests(db, e)]


@router.post("/exposes/{expose_id}/guests", status_code=201, response_model=list[GuestOut],
             responses={**ERR, 422: {"model": ErrorResponse}})
def add_guests(expose_id: str, body: GuestsIn, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """One guest or a pasted list. Works on downloaded packets too: the guest list keeps changing until the day."""
    e = svc.get_owned(db, user, expose_id)
    return [guests.to_out(g) for g in guests.add(db, e, body.guests)]


@router.patch("/exposes/{expose_id}/guests/{guest_id}", response_model=GuestOut, responses=ERR)
def update_guest(expose_id: str, guest_id: str, body: GuestPatch, user: User = Depends(verified_user),
                 db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    return guests.to_out(guests.update(db, e, guest_id, body))


@router.delete("/exposes/{expose_id}/guests/{guest_id}", status_code=204, responses=ERR)
def delete_guest(expose_id: str, guest_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    guests.remove(db, svc.get_owned(db, user, expose_id), guest_id)
    return Response(status_code=204)


@router.put("/exposes/{expose_id}/rsvp-link", response_model=RsvpLinkOut,
            responses={**ERR, 402: {"model": ErrorResponse}})
def create_rsvp_link(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """The event's public RSVP link (premium: needs an active plan). Asking again returns the same link."""
    return RsvpLinkOut(path=guests.create_link(db, user, svc.get_owned(db, user, expose_id)))


@router.delete("/exposes/{expose_id}/rsvp-link", response_model=RsvpLinkOut, responses=ERR)
def delete_rsvp_link(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    guests.remove_link(db, svc.get_owned(db, user, expose_id))
    return RsvpLinkOut(path=None)


@router.get("/rsvp/{token}", response_model=RsvpEventOut, responses={404: {"model": ErrorResponse}})
def rsvp_event(token: str, db: Session = Depends(get_db)):
    """Public: what the RSVP page shows about the event."""
    return guests.public_event(guests.by_token(db, token))


@router.post("/rsvp/{token}", status_code=204,
             responses={400: {"model": ErrorResponse}, 404: {"model": ErrorResponse}, 429: {"model": ErrorResponse}})
def rsvp_answer(token: str, body: RsvpIn, request: Request, db: Session = Depends(get_db)):
    """Public: a guest's answer. Lands in the organiser's guest list."""
    guests.answer(db, guests.by_token(db, token), body, client_ip(request))
    return Response(status_code=204)
