from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    AccountReminder,
    BrokerProfile,
    HouseStyle,
    OAuthIdentity,
    PasswordResetToken,
    Session_,
    User,
)


def get(db: Session, user_id: str) -> User | None:
    return db.get(User, user_id)


def get_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email.lower()))


def get_by_stripe_customer(db: Session, customer_id: str) -> User | None:
    return db.scalar(select(User).where(User.stripe_customer_id == customer_id))


def add(db: Session, user: User) -> User:
    db.add(user)
    db.flush()
    return user


def get_oauth(db: Session, provider: str, sub: str) -> OAuthIdentity | None:
    return db.scalar(
        select(OAuthIdentity).where(OAuthIdentity.provider == provider, OAuthIdentity.provider_user_id == sub)
    )


def get_profile(db: Session, user_id: str) -> BrokerProfile:
    p = db.get(BrokerProfile, user_id)
    if p is None:
        # A new account's first page fires several requests at once and each of them gets here: the loser of
        # that race must not fail on the unique key but use the row the winner created.
        try:
            with db.begin_nested():
                p = BrokerProfile(user_id=user_id)
                db.add(p)
                db.flush()
        except IntegrityError:
            # locking read: sees the row just committed by the other request even inside this transaction's snapshot
            p = db.get(BrokerProfile, user_id, with_for_update=True, populate_existing=True)
            if p is None:
                raise
    return p


def get_house_style(db: Session, user_id: str) -> HouseStyle | None:
    return db.get(HouseStyle, user_id)


# --- sessions ---------------------------------------------------------------------
def create_session(db: Session, sid: str, user_id: str, expires_at: datetime, ua: str | None) -> None:
    db.add(Session_(id=sid, user_id=user_id, expires_at=expires_at, user_agent=(ua or "")[:255]))


def get_session(db: Session, sid: str) -> Session_ | None:
    return db.get(Session_, sid)


def delete_session(db: Session, sid: str) -> None:
    db.execute(delete(Session_).where(Session_.id == sid))


def delete_user_sessions(db: Session, user_id: str) -> None:
    db.execute(delete(Session_).where(Session_.user_id == user_id))


def purge_expired(db: Session, now: datetime) -> None:
    db.execute(delete(Session_).where(Session_.expires_at < now))
    db.execute(delete(PasswordResetToken).where(PasswordResetToken.expires_at < now))


# --- reset tokens ---------------------------------------------------------------------
def add_reset_token(db: Session, tid: str, user_id: str, expires_at: datetime) -> None:
    db.add(PasswordResetToken(id=tid, user_id=user_id, expires_at=expires_at))


def get_reset_token(db: Session, tid: str) -> PasswordResetToken | None:
    return db.get(PasswordResetToken, tid)


# --- reminders ---------------------------------------------------------------------
def get_reminder(db: Session, user_id: str, kind: str, ref: str) -> AccountReminder | None:
    return db.scalar(
        select(AccountReminder).where(
            AccountReminder.user_id == user_id, AccountReminder.kind == kind, AccountReminder.ref == ref
        )
    )
