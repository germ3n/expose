"""The guest list of an event and its public RSVP link.

Guests live in their own table (models.EventGuest), not in the packet data: the packet locks with its first download,
the guest list keeps changing until the day. The RSVP link is the premium part: guests open /rsvp/<token>, say
whether they come, and their answer lands in the list. Creating a link needs an active plan; an existing link keeps
working until the organiser removes it."""
import secrets

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db import utcnow
from app.errors import ApiError
from app.models import EventGuest, Expose, User
from app.schemas import GuestIn, GuestOut, GuestPatch, RsvpEventOut, RsvpIn
from app.security import ip_token, rate_limiter
from app.services import billing, captcha

MAX_GUESTS = 1000  # per event
RSVP_PER_HOUR = 30  # answers per client address and event


def to_out(g: EventGuest, *, public: bool = False) -> GuestOut:
    return GuestOut(id=g.id, name=g.name, email=None if public else g.email, group=g.group, plus_ones=g.plus_ones,
                    dietary=g.dietary, rsvp=g.rsvp, note=None if public else g.note, source=g.source,  # type: ignore[arg-type]
                    dietary_consent=g.dietary_consent_at is not None, updated_at=g.updated_at)


def list_guests(db: Session, e: Expose) -> list[EventGuest]:
    return list(db.scalars(select(EventGuest).where(EventGuest.expose_id == e.id).order_by(EventGuest.created_at)))


def _count(db: Session, e: Expose) -> int:
    return db.scalar(select(func.count()).select_from(EventGuest).where(EventGuest.expose_id == e.id)) or 0


def _get(db: Session, e: Expose, guest_id: str) -> EventGuest:
    g = db.get(EventGuest, guest_id)
    if g is None or g.expose_id != e.id:
        raise ApiError(404, "guest_not_found")
    return g


def _clean(v: str | None) -> str | None:
    return (v or "").strip() or None


def add(db: Session, e: Expose, items: list[GuestIn]) -> list[EventGuest]:
    """Adds guests (one or a pasted list). The guest list stays editable after the packet was downloaded."""
    if _count(db, e) + len(items) > MAX_GUESTS:
        raise ApiError(422, "too_many_guests", fields={"guests": "too_many"})
    now = utcnow()
    rows = [EventGuest(expose_id=e.id, name=i.name.strip(), email=_clean(i.email), group=_clean(i.group),
                       plus_ones=i.plus_ones, dietary=_clean(i.dietary), rsvp=i.rsvp, note=_clean(i.note),
                       source="manual", created_at=now, updated_at=now) for i in items]
    db.add_all(rows)
    db.commit()
    return rows


def update(db: Session, e: Expose, guest_id: str, body: GuestPatch) -> EventGuest:
    g = _get(db, e, guest_id)
    for field in body.model_fields_set:
        value = getattr(body, field)
        if field == "name":
            if value is None:
                continue
            value = value.strip()
        elif isinstance(value, str) or value is None:
            value = _clean(value) if field not in ("rsvp",) else value
        if value is None and field in ("plus_ones", "rsvp"):
            continue
        if field == "dietary" and value != g.dietary:
            g.dietary_consent_at = None  # the guest consented to what they wrote, not to the organiser's edit
        setattr(g, field, value)
    g.updated_at = utcnow()
    db.commit()
    return g


def remove(db: Session, e: Expose, guest_id: str) -> None:
    db.delete(_get(db, e, guest_id))
    db.commit()


# ---- the public RSVP link (premium) ------------------------------------------------------------------------
def link_path(e: Expose) -> str | None:
    return f"/rsvp/{e.rsvp_token}" if e.rsvp_token else None


def create_link(db: Session, user: User, e: Expose) -> str:
    """The event's RSVP link (made once, then the same). Needs an active plan."""
    if e.rsvp_token:
        return link_path(e)  # type: ignore[return-value]
    if billing.plan_state(db, user.id) is None:
        raise ApiError(402, "plan_required", "guest tracking links are part of the plans")
    e.rsvp_token = secrets.token_urlsafe(24)
    db.commit()
    return link_path(e)  # type: ignore[return-value]


def remove_link(db: Session, e: Expose) -> None:
    """Switches the link off; answers already given stay in the list. A new link gets a new address."""
    e.rsvp_token = None
    db.commit()


def by_token(db: Session, token: str) -> Expose:
    e = db.scalar(select(Expose).where(Expose.rsvp_token == token)) if token else None
    if e is None:
        raise ApiError(404, "rsvp_not_found")
    return e


def public_event(e: Expose) -> RsvpEventOut:
    d = e.data or {}
    design = (e.style or {}).get("design") or {}
    return RsvpEventOut(title=d.get("title"), event_type=d.get("event_type"), hosts=d.get("hosts"),
                        date=d.get("date"), start_time=d.get("start_time"), venue_name=d.get("venue_name"),
                        city=(d.get("address") or {}).get("city"), language=e.language,  # type: ignore[arg-type]
                        accent=(design.get("palette") or {}).get("accent"))


def answer(db: Session, e: Expose, body: RsvpIn, ip: str | None) -> None:
    """A guest's answer from the public page. It updates the guest with the same e-mail address, else an invited
    guest of the same name who has not answered yet; otherwise the guest is added to the list. An answer once given
    can only be changed with the same e-mail address, so nobody with the link can overwrite someone else's answer by
    typing their name. Rate-limited per client address (hashed) and behind the captcha when one is configured."""
    dietary = _clean(body.dietary) if body.attending else None
    if dietary and not body.dietary_consent:  # health or religious data: only with explicit consent
        raise ApiError(422, "validation_error", fields={"dietary_consent": "required"})
    captcha.verify(body.captcha, ip)
    try:
        rate_limiter.check(f"rsvp:{e.id}:{ip_token(ip or '-')}", RSVP_PER_HOUR, window=3600)
    except ApiError as exc:
        raise ApiError(429, "rsvp_rate_limited", "too many answers, try again later") from exc
    email = _clean(body.email)
    name = body.name.strip()
    guests = list_guests(db, e)
    match = next((g for g in guests if email and g.email and g.email.lower() == email.lower()), None) or next(
        (g for g in guests if g.name.casefold() == name.casefold() and g.rsvp == "pending" and g.source == "manual"
         and (not g.email or (email and g.email.lower() == email.lower()))), None)
    if match is None:
        if len(guests) >= MAX_GUESTS:
            raise ApiError(422, "too_many_guests")
        match = EventGuest(expose_id=e.id, name=name, source="rsvp", created_at=utcnow())
        db.add(match)
    match.email = email or match.email
    match.rsvp = "yes" if body.attending else "no"
    match.plus_ones = body.plus_ones if body.attending else 0
    # a new answer replaces what the guest said before: an empty field (or declining) withdraws the dietary needs
    match.dietary = dietary
    match.dietary_consent_at = utcnow() if dietary else None
    match.note = _clean(body.note) or match.note
    match.updated_at = utcnow()
    db.commit()
