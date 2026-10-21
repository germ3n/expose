"""SQLAlchemy models (tech.md section 11). Ids are UUID strings; times are timezone-aware UTC."""
import uuid
from datetime import datetime

from sqlalchemy import JSON, Boolean, Double, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base, UTCDateTime, utcnow


def new_id() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    locale: Mapped[str] = mapped_column(String(2), default="de")
    region: Mapped[str] = mapped_column(String(2), default="DE")
    email_verified_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    stripe_customer_id: Mapped[str | None] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    last_login_at: Mapped[datetime | None] = mapped_column(UTCDateTime, index=True)
    free_exposes_used: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    # free exposés on top of FREE_EXPOSES_PER_USER (referral rewards)
    free_exposes_bonus: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    # when the referral reward for this account's sign-up was granted (at most once)
    referral_rewarded_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    # Affiliate programme: own code (created on request in the profile) and the account that referred this one.
    affiliate_code: Mapped[str | None] = mapped_column(String(16), unique=True)
    referred_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)


class OAuthIdentity(Base):
    __tablename__ = "oauth_identities"
    __table_args__ = (UniqueConstraint("provider", "provider_user_id", name="uq_oauth_provider_user"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    provider: Mapped[str] = mapped_column(String(32))
    provider_user_id: Mapped[str] = mapped_column(String(255))


class Session_(Base):
    """Server-side session. `id` is the SHA-256 of the cookie token (the raw token is never stored)."""

    __tablename__ = "sessions"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime, index=True)
    user_agent: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)  # SHA-256 of token
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime)
    used_at: Mapped[datetime | None] = mapped_column(UTCDateTime)


class BrokerProfile(Base):
    __tablename__ = "broker_profiles"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    company: Mapped[str | None] = mapped_column(String(255))
    name: Mapped[str | None] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(64))
    email_public: Mapped[str | None] = mapped_column(String(255))
    website: Mapped[str | None] = mapped_column(String(255))
    address: Mapped[str | None] = mapped_column(Text)
    imprint: Mapped[str | None] = mapped_column(Text)
    brand_color: Mapped[str | None] = mapped_column(String(7))
    logo_key: Mapped[str | None] = mapped_column(String(512))
    photo_key: Mapped[str | None] = mapped_column(String(512))


class HouseStyle(Base):
    __tablename__ = "house_styles"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    layout_style: Mapped[str] = mapped_column(String(32))
    palette: Mapped[dict] = mapped_column(JSON)
    font_pair: Mapped[str] = mapped_column(String(64))


class Expose(Base):
    __tablename__ = "exposes"
    __table_args__ = (Index("ix_exposes_user_updated", "user_id", "updated_at"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    language: Mapped[str] = mapped_column(String(2), default="de")
    region: Mapped[str] = mapped_column(String(2), default="DE")
    status: Mapped[str] = mapped_column(String(16), default="draft", index=True)
    title: Mapped[str | None] = mapped_column(String(255))
    data: Mapped[dict] = mapped_column(JSON, default=dict)
    field_sources: Mapped[dict] = mapped_column(JSON, default=dict)
    style: Mapped[dict] = mapped_column(JSON, default=dict)
    hide_address: Mapped[bool] = mapped_column(Boolean, default=False)
    lat: Mapped[float | None] = mapped_column(Double)
    lng: Mapped[float | None] = mapped_column(Double)
    location_analyses_count: Mapped[int] = mapped_column(Integer, default=0)
    paid_with_plan: Mapped[bool] = mapped_column(Boolean, default=False)
    purchased_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    first_downloaded_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)

    files: Mapped[list["ExposeFile"]] = relationship(
        back_populates="expose", cascade="all, delete-orphan", order_by="ExposeFile.position"
    )
    texts: Mapped[list["ExposeText"]] = relationship(cascade="all, delete-orphan")
    location_items: Mapped[list["LocationResult"]] = relationship(cascade="all, delete-orphan")


class ExposeFile(Base):
    __tablename__ = "expose_files"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    expose_id: Mapped[str] = mapped_column(ForeignKey("exposes.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(16))  # source_pdf | photo | floorplan | render | footer_logo
    storage_key: Mapped[str] = mapped_column(String(512))
    content_type: Mapped[str] = mapped_column(String(64))
    original_name: Mapped[str | None] = mapped_column(String(255))
    size: Mapped[int] = mapped_column(Integer, default=0)
    position: Mapped[int] = mapped_column(Integer, default=0)
    is_cover: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    expose: Mapped[Expose] = relationship(back_populates="files")


class LocationResult(Base):
    __tablename__ = "location_results"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    expose_id: Mapped[str] = mapped_column(ForeignKey("exposes.id", ondelete="CASCADE"), index=True)
    category: Mapped[str] = mapped_column(String(16))
    name: Mapped[str] = mapped_column(String(255))
    distance_m: Mapped[int] = mapped_column(Integer)
    lat: Mapped[float | None] = mapped_column(Double)
    lng: Mapped[float | None] = mapped_column(Double)
    place_id: Mapped[str | None] = mapped_column(String(255))


class ExposeText(Base):
    __tablename__ = "expose_texts"
    __table_args__ = (UniqueConstraint("expose_id", "kind", name="uq_expose_text_kind"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    expose_id: Mapped[str] = mapped_column(ForeignKey("exposes.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(16))  # object | location | contact
    text: Mapped[str] = mapped_column(Text)
    is_manual_edit: Mapped[bool] = mapped_column(Boolean, default=False)
    version: Mapped[int] = mapped_column(Integer, default=1)
    prompt_version: Mapped[str | None] = mapped_column(String(16))
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)


class Job(Base):
    __tablename__ = "jobs"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expose_id: Mapped[str | None] = mapped_column(ForeignKey("exposes.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(32))  # extract_pdf | import_url | location | text_*
    status: Mapped[str] = mapped_column(String(16), default="pending")
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    error: Mapped[str | None] = mapped_column(Text)
    error_code: Mapped[str | None] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)


class Plan(Base):
    __tablename__ = "plans"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(16), unique=True)  # starter | pro | ultra
    stripe_price_id_month: Mapped[str | None] = mapped_column(String(64))
    stripe_price_id_year: Mapped[str | None] = mapped_column(String(64))
    price_month_cents: Mapped[int | None] = mapped_column(Integer)  # net, NULL = TBD; year = 10 x month
    monthly_quota: Mapped[int | None] = mapped_column(Integer)  # NULL = TBD
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class Subscription(Base):
    __tablename__ = "subscriptions"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    stripe_subscription_id: Mapped[str] = mapped_column(String(64), unique=True)
    plan_id: Mapped[str | None] = mapped_column(ForeignKey("plans.id"))
    interval: Mapped[str] = mapped_column(String(8), default="month")
    status: Mapped[str] = mapped_column(String(24))
    current_period_start: Mapped[datetime | None] = mapped_column(UTCDateTime)
    current_period_end: Mapped[datetime | None] = mapped_column(UTCDateTime)
    cancel_at_period_end: Mapped[bool] = mapped_column(Boolean, default=False)
    ended_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    quota_used: Mapped[int] = mapped_column(Integer, default=0)
    quota_window_start: Mapped[datetime | None] = mapped_column(UTCDateTime)
    # Downgrade chosen by the customer: takes effect at current_period_end (the current plan stays until then).
    pending_plan_id: Mapped[str | None] = mapped_column(ForeignKey("plans.id"))
    pending_interval: Mapped[str | None] = mapped_column(String(8))
    plan: Mapped[Plan | None] = relationship(foreign_keys=[plan_id])
    pending_plan: Mapped[Plan | None] = relationship(foreign_keys=[pending_plan_id])


class InviteLink(Base):
    """An invite created by an operator (CLI). Redeeming it grants `duration_days` of `plan` for free,
    as a complimentary subscription without a Stripe subscription behind it (services/invites.py)."""

    __tablename__ = "invite_links"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    code: Mapped[str] = mapped_column(String(16), unique=True)
    plan_id: Mapped[str] = mapped_column(ForeignKey("plans.id"))
    duration_days: Mapped[int] = mapped_column(Integer, default=30)  # length of the free period it grants
    max_redemptions: Mapped[int | None] = mapped_column(Integer)  # NULL = unlimited
    redeemed_count: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime)  # cannot be redeemed after this; every invite expires
    note: Mapped[str | None] = mapped_column(String(255))  # operator's label (Telegram only with TELEGRAM_SHOW_EMAIL)
    created_by: Mapped[str | None] = mapped_column(String(64))  # what created it ("cli")
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    plan: Mapped[Plan] = relationship()


class InviteRedemption(Base):
    """Who redeemed which invite; an account can redeem a given invite once."""

    __tablename__ = "invite_redemptions"
    __table_args__ = (UniqueConstraint("invite_link_id", "user_id", name="uq_invite_redemption"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    invite_link_id: Mapped[str] = mapped_column(ForeignKey("invite_links.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class Order(Base):
    __tablename__ = "orders"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    expose_id: Mapped[str | None] = mapped_column(ForeignKey("exposes.id", ondelete="SET NULL"), index=True)
    stripe_session_id: Mapped[str] = mapped_column(String(128), unique=True)
    amount: Mapped[int] = mapped_column(Integer)  # net cents
    currency: Mapped[str] = mapped_column(String(3), default="EUR")
    status: Mapped[str] = mapped_column(String(16), default="pending")  # pending | paid
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class Consent(Base):
    """Proof of a consumer's consent before a purchase (kept after account deletion: user_id becomes NULL).

    kind "withdrawal_waiver": the customer asked us to start before the withdrawal period ends and acknowledged that
    the right of withdrawal then expires (§ 356 Abs. 4/5 BGB). `text` is the exact wording that was confirmed.
    """

    __tablename__ = "consents"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    email: Mapped[str] = mapped_column(String(255))
    kind: Mapped[str] = mapped_column(String(32))
    ref: Mapped[str] = mapped_column(String(64))  # what was bought: "expose:<id>" or "plan:<name>/<interval>"
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class Cancellation(Base):
    """A cancellation declared on the public cancellation page (§ 312k BGB), kept as proof (user_id becomes NULL when
    the account is deleted)."""

    __tablename__ = "cancellations"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    name: Mapped[str] = mapped_column(String(255))
    email: Mapped[str] = mapped_column(String(255))
    contract: Mapped[str | None] = mapped_column(String(255))  # what the customer named, e.g. "Pro-Abo"
    kind: Mapped[str] = mapped_column(String(16))  # ordinary | extraordinary
    reason: Mapped[str | None] = mapped_column(Text)
    ends_at: Mapped[datetime | None] = mapped_column(UTCDateTime)  # end of the subscription, when one was found
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class Invoice(Base):
    """Kept after account deletion (tax retention); user_id becomes NULL."""

    __tablename__ = "invoices"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    stripe_invoice_id: Mapped[str] = mapped_column(String(64), unique=True)
    number: Mapped[str | None] = mapped_column(String(64))
    pdf_url: Mapped[str | None] = mapped_column(String(1024))
    amount_net: Mapped[int] = mapped_column(Integer, default=0)
    tax: Mapped[int] = mapped_column(Integer, default=0)
    amount_gross: Mapped[int] = mapped_column(Integer, default=0)
    currency: Mapped[str] = mapped_column(String(3), default="EUR")
    issued_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class WebhookEvent(Base):
    __tablename__ = "webhook_events"
    stripe_event_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    type: Mapped[str] = mapped_column(String(64))
    processed_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class AccountReminder(Base):
    """Sent retention mails (tech.md section 13) so nothing is mailed twice. `ref` identifies the cycle."""

    __tablename__ = "account_reminders"
    __table_args__ = (UniqueConstraint("user_id", "kind", "ref", name="uq_reminder_cycle"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(32))  # inactivity_warning | subscription_ended | subscription_deletion
    ref: Mapped[str] = mapped_column(String(32))  # ISO date of last login / subscription end
    sent_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    deletion_at: Mapped[datetime | None] = mapped_column(UTCDateTime)


class SupportMessage(Base):
    """Message from the support form. Stored so nothing is lost when the notification mail fails."""

    __tablename__ = "support_messages"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str | None] = mapped_column(String(255))
    email: Mapped[str] = mapped_column(String(255))
    topic: Mapped[str] = mapped_column(String(32), default="general")
    message: Mapped[str] = mapped_column(Text)
    locale: Mapped[str] = mapped_column(String(2), default="de")
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, index=True)


class SignupEvent(Base):
    """One row per created account, keyed by a hash of the client address (never the address itself). Kept only for
    the sign-up window; it outlives account deletion so deleting and re-registering does not reset the limit."""

    __tablename__ = "signup_events"
    __table_args__ = (Index("ix_signup_events_ip_created", "ip_hash", "created_at"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    ip_hash: Mapped[str] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class RateLimitCounter(Base):
    """Fixed-window request counters shared by all instances (see security.RateLimiter)."""

    __tablename__ = "rate_limit_counters"
    key: Mapped[str] = mapped_column(String(128), primary_key=True)
    window_start: Mapped[int] = mapped_column(Integer, primary_key=True)  # unix time the window began
    count: Mapped[int] = mapped_column(Integer, default=0)


class OutboxMail(Base):
    """A mail that could not be sent (app/services/outbox.py): retried until it goes out, then deleted at once.
    One that still fails after MAIL_RETRY_HOURS stays as "failed" for MAIL_FAILED_RETENTION_DAYS."""

    __tablename__ = "mail_outbox"
    __table_args__ = (Index("ix_mail_outbox_status_next", "status", "next_attempt_at"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    to: Mapped[str] = mapped_column(String(255))
    subject: Mapped[str] = mapped_column(String(500))
    body: Mapped[str] = mapped_column(Text)
    reply_to: Mapped[str | None] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(String(16), default="pending")  # pending | failed
    attempts: Mapped[int] = mapped_column(Integer, default=1)
    last_error: Mapped[str | None] = mapped_column(String(500))
    next_attempt_at: Mapped[datetime] = mapped_column(UTCDateTime)
    expires_at: Mapped[datetime | None] = mapped_column(UTCDateTime)  # a link in the mail stops working then
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
