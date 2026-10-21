"""Authentication: registration, login, sessions, password reset, Google linking."""
import hashlib
import hmac
import ipaddress
import logging
from datetime import timedelta

from itsdangerous import BadData, URLSafeTimedSerializer
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import e2e
from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.models import OAuthIdentity, SignupEvent, User
from app.repositories import users as users_repo
from app.schemas import PlanState, RegisterIn, UserOut
from app.security import (
    hash_password,
    needs_rehash,
    new_token,
    token_hash,
    verify_password,
)
from app.services import affiliate, emails, notify

log = logging.getLogger("accounts")


def _verify_serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(get_settings().secret_key, salt="verify-email")


def create_session(db: Session, user: User, user_agent: str | None) -> str:
    """Creates a DB session, marks the login (resets inactivity) and returns the raw cookie token."""
    s = get_settings()
    token = new_token()
    now = utcnow()
    users_repo.create_session(db, token_hash(token), user.id, now + timedelta(days=s.session_days), user_agent)
    user.last_login_at = now
    users_repo.purge_expired(db, now)
    return token


def ip_hash(ip: str) -> str:
    """Keyed hash of the client address. IPv6 is cut to its /64, which is what one connection usually gets."""
    try:
        addr = ipaddress.ip_address(ip.split("%")[0])
        if addr.version == 6:
            ip = str(ipaddress.ip_network(f"{addr}/64", strict=False).network_address)
    except ValueError:
        pass
    return hmac.new(get_settings().secret_key.encode(), f"signup:{ip}".encode(), hashlib.sha256).hexdigest()


def check_signup_allowed(db: Session, ip: str | None) -> None:
    """At most `signup_max_per_ip` new accounts per address within the last `signup_window_hours` (rolling)."""
    s = get_settings()
    if not ip or s.signup_max_per_ip <= 0 or e2e.trusted():
        return
    cutoff = utcnow() - timedelta(hours=s.signup_window_hours)
    db.execute(delete(SignupEvent).where(SignupEvent.created_at < cutoff))
    recent = db.scalar(select(func.count()).select_from(SignupEvent).where(
        SignupEvent.ip_hash == ip_hash(ip), SignupEvent.created_at >= cutoff)) or 0
    if recent >= s.signup_max_per_ip:
        db.commit()  # keep the purge
        raise ApiError(429, "signup_limit_reached", "too many new accounts from this network, try again later")


def _record_signup(db: Session, ip: str | None) -> None:
    if ip and get_settings().signup_max_per_ip > 0 and not e2e.trusted():
        db.add(SignupEvent(ip_hash=ip_hash(ip), created_at=utcnow()))


def register(db: Session, body: RegisterIn, user_agent: str | None, ref: str | None = None,
             ip: str | None = None) -> tuple[User, str]:
    email = body.email.lower()
    if users_repo.get_by_email(db, email):
        raise ApiError(409, "email_taken", fields={"email": "taken"})
    check_signup_allowed(db, ip)
    user = User(
        email=email, password_hash=hash_password(body.password), locale=body.locale, region=body.region,
        created_at=utcnow(), referred_by=affiliate.referrer_id(db, ref),
    )
    try:
        users_repo.add(db, user)
    except IntegrityError as exc:
        db.rollback()
        raise ApiError(409, "email_taken", fields={"email": "taken"}) from exc
    _record_signup(db, ip)
    token = create_session(db, user, user_agent)
    db.commit()
    try:
        send_verification(user)
    except Exception:  # noqa: BLE001  mail trouble must not break registration; the user can resend
        log.exception("could not send verification email to user %s", user.id)
    notify.signup(db, user, "e-mail")
    return user, token


def login(db: Session, email: str, password: str, user_agent: str | None) -> tuple[User, str]:
    user = users_repo.get_by_email(db, email)
    ok = verify_password(password, user.password_hash if user else None)
    if not user or not ok:
        raise ApiError(401, "invalid_credentials")
    if needs_rehash(user.password_hash or ""):
        user.password_hash = hash_password(password)
    token = create_session(db, user, user_agent)
    db.commit()
    return user, token


def send_verification(user: User) -> None:
    """Mails a signed, time-limited link. Stateless: the token carries the user id and the address it verifies."""
    if user.email_verified_at is not None:
        return
    s = get_settings()
    token = _verify_serializer().dumps({"uid": user.id, "email": user.email})
    link = f"{s.app_base_url.rstrip('/')}/{user.locale}/verify-email?token={token}"
    subject, body = emails.render("verify_email", user.locale, link=link, hours=s.email_verify_hours)
    e2e.send_mail(user.email, subject, body, expires_at=utcnow() + timedelta(hours=s.email_verify_hours))


def verify_email(db: Session, token: str) -> User:
    try:
        data = _verify_serializer().loads(token, max_age=get_settings().email_verify_hours * 3600)
    except BadData as exc:
        raise ApiError(400, "invalid_verification_token") from exc
    user = users_repo.get(db, data.get("uid", ""))
    if user is None or user.email != data.get("email"):
        raise ApiError(400, "invalid_verification_token")
    if user.email_verified_at is None:
        user.email_verified_at = utcnow()
        affiliate.grant_reward(db, user)  # a referred sign-up counts once the address is confirmed
        db.commit()
    return user


def user_for_token(db: Session, token: str | None) -> User | None:
    if not token:
        return None
    sess = users_repo.get_session(db, token_hash(token))
    if sess is None:
        return None
    if sess.expires_at <= utcnow():
        users_repo.delete_session(db, sess.id)
        db.commit()
        return None
    return users_repo.get(db, sess.user_id)


def logout(db: Session, token: str | None) -> None:
    if token:
        users_repo.delete_session(db, token_hash(token))
        db.commit()


def forgot_password(db: Session, email: str) -> None:
    user = users_repo.get_by_email(db, email)
    if not user:
        return
    s = get_settings()
    token = new_token()
    expires_at = utcnow() + timedelta(minutes=s.password_reset_minutes)
    users_repo.add_reset_token(db, token_hash(token), user.id, expires_at)
    db.commit()
    link = f"{s.app_base_url.rstrip('/')}/{user.locale}/reset-password?token={token}"
    subject, body = emails.render("password_reset", user.locale, link=link, minutes=s.password_reset_minutes)
    e2e.send_mail(user.email, subject, body, expires_at=expires_at)


def reset_password(db: Session, token: str, password: str) -> None:
    rec = users_repo.get_reset_token(db, token_hash(token))
    if rec is None or rec.used_at is not None or rec.expires_at <= utcnow():
        raise ApiError(400, "invalid_reset_token")
    user = users_repo.get(db, rec.user_id)
    if user is None:
        raise ApiError(400, "invalid_reset_token")
    user.password_hash = hash_password(password)
    rec.used_at = utcnow()
    users_repo.delete_user_sessions(db, user.id)  # revoke all sessions
    db.commit()


def login_or_create_oauth(
    db: Session, *, provider: str, sub: str, email: str, email_verified: bool, locale: str, user_agent: str | None,
    ref: str | None = None, ip: str | None = None,
) -> tuple[User, str]:
    """Sign-in through an identity provider ("google", "apple"). Links via verified e-mail (tech.md section 6);
    unverified e-mails are rejected."""
    if not email_verified:
        raise ApiError(400, "email_not_verified")
    email = email.lower()
    ident = users_repo.get_oauth(db, provider, sub)
    user = users_repo.get(db, ident.user_id) if ident else users_repo.get_by_email(db, email)
    created = user is None
    if user is None:
        check_signup_allowed(db, ip)
        _record_signup(db, ip)
        user = User(email=email, password_hash=None, locale=locale if locale in ("de", "en", "es") else "de",
                    region="DE", email_verified_at=utcnow(), created_at=utcnow(),
                    referred_by=affiliate.referrer_id(db, ref))  # only brand-new accounts are attributed
        users_repo.add(db, user)
    if ident is None:
        db.add(OAuthIdentity(user_id=user.id, provider=provider, provider_user_id=sub))
    if user.email_verified_at is None:
        user.email_verified_at = utcnow()
    if created:
        affiliate.grant_reward(db, user)  # the provider has confirmed the address already
    token = create_session(db, user, user_agent)
    db.commit()
    if created:
        notify.signup(db, user, provider.capitalize())
    return user, token


def user_out(db: Session, user: User) -> UserOut:
    from app.services import billing

    plan: PlanState | None = billing.plan_state(db, user.id)
    return UserOut(
        id=user.id, email=user.email, locale=user.locale, region=user.region,  # type: ignore[arg-type]
        has_password=user.password_hash is not None, email_verified=user.email_verified_at is not None, plan=plan,
        free_exposes_remaining=billing.free_remaining(db, user.id),
    )
