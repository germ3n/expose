"""Pydantic v2 request/response models matching API.md."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

Locale = Literal["de", "en", "es"]
RegionCode = Literal["DE", "ES", "GB", "US", "AU"]


class ErrorBody(BaseModel):
    code: str
    message: str
    fields: dict[str, str] | None = None


class ErrorResponse(BaseModel):
    error: ErrorBody


# ---- Auth ------------------------------------------------------------------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    locale: Locale
    region: RegionCode
    ref: str | None = Field(None, max_length=16)  # affiliate code of the account that referred this sign-up
    captcha: str | None = Field(None, max_length=4096)  # Turnstile token (services/captcha.py)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    captcha: str | None = Field(None, max_length=4096)  # bot-check token (services/captcha.py)


class ForgotIn(BaseModel):
    email: EmailStr
    captcha: str | None = Field(None, max_length=4096)  # Turnstile token (services/captcha.py)


class VerifyEmailIn(BaseModel):
    token: str = Field(min_length=10, max_length=512)


class ResetIn(BaseModel):
    token: str = Field(min_length=10, max_length=256)
    password: str = Field(min_length=8, max_length=128)


class PendingPlan(BaseModel):
    name: Literal["starter", "pro", "ultra"]
    interval: Literal["month", "year"]


class PlanState(BaseModel):
    name: Literal["starter", "pro", "ultra"]
    interval: Literal["month", "year"]
    status: str
    current_period_end: datetime | None
    quota_total: int | None
    quota_used: int
    pending: PendingPlan | None = None  # plan that replaces this one at current_period_end
    cancel_at_period_end: bool = False  # the subscription ends at current_period_end


class UserOut(BaseModel):
    id: str
    email: str
    locale: Locale
    region: RegionCode
    has_password: bool
    email_verified: bool
    plan: PlanState | None
    free_exposes_remaining: int = 0


# ---- Profile ---------------------------------------------------------------------
# Numeric fields are deliberately not range-constrained here: `services.design.repair` is the single authority
# that clamps them, so a hand-tweaked or model-written value is corrected instead of rejected.
class ProfileOut(BaseModel):
    """Account settings; company, name and address are printed on invoices."""
    locale: Locale
    region: RegionCode
    company: str | None
    name: str | None
    address: str | None


class ProfilePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    locale: Locale | None = None
    region: RegionCode | None = None
    company: str | None = Field(None, max_length=255)
    name: str | None = Field(None, max_length=255)
    address: str | None = Field(None, max_length=2000)


# ---- CV documents (stored in the `exposes` table, which keeps its name from the product's first version) ----
class ExposeSummary(BaseModel):
    id: str
    title: str | None          # the name on the CV
    status: Literal["draft", "purchased", "downloaded"]
    language: Locale
    kind: Literal["cv", "kit"] = "cv"  # a CV, or an application kit made from one (app/kit.py)
    created_at: datetime
    updated_at: datetime
    locked: bool               # downloaded: final, no further edits


class ExposeOut(ExposeSummary):
    can_download: bool         # paid for, or an allowance (plan / free CV) covers it


class ExposeCreate(BaseModel):
    language: Locale | None = None


class KitCreateIn(BaseModel):
    cv_id: str | None = Field(None, max_length=64)  # the CV to build the kit from (none: upload a resume next)
    language: Locale | None = None


class KitSourceIn(BaseModel):
    cv_id: str = Field(max_length=64)


class CvGenerateIn(BaseModel):
    mode: Literal["brief", "document"]
    text: str = Field(min_length=1, max_length=40000)


class CvSectionDraftIn(BaseModel):
    section: str = Field(max_length=32)
    notes: str = Field(min_length=1, max_length=8000)


# ---- Billing -----------------------------------------------------------------------
class Money(BaseModel):
    amount: int | None  # net cents, null while TBD
    currency: Literal["EUR"] = "EUR"


class PlanPrices(BaseModel):
    month: Money
    year: Money


class PlanOut(BaseModel):
    name: Literal["starter", "pro", "ultra"]
    prices: PlanPrices
    monthly_quota: int | None


class SubscribeIn(BaseModel):
    plan: Literal["starter", "pro", "ultra"]
    interval: Literal["month", "year"]


class UrlOut(BaseModel):
    url: str


class CheckoutOut(BaseModel):
    url: str | None
    paid_with_plan: bool = False
    free: bool = False  # covered by the user's free exposé


class InvoiceOut(BaseModel):
    id: str
    number: str | None
    amount_net: int
    tax: int
    amount_gross: int
    currency: str
    issued_at: datetime
    pdf_url: str | None




# ---- affiliate / support ---------------------------------------------------------------------------
class AffiliateOut(BaseModel):
    code: str | None  # null until the user creates one
    link: str | None
    signups: int = 0  # accounts registered through the link
    customers: int = 0  # of those, accounts that have paid for something
    # referral rewards in free exposés (0 = none): what each side gets per confirmed sign-up, how many sign-ups
    # can be rewarded (0 = no cap), and what this account has earned so far
    reward_inviter: int = 0
    reward_invitee: int = 0
    reward_after: Literal["signup", "payment"] = "signup"  # granted on a confirmed sign-up, or only once they pay
    reward_cap: int = 0
    rewarded_signups: int = 0


class SupportIn(BaseModel):
    name: str | None = Field(None, max_length=255)
    email: EmailStr
    topic: Literal["general", "billing", "technical", "privacy", "feedback"] = "general"
    message: str = Field(min_length=10, max_length=5000)
    locale: Locale = "de"
    website: str | None = Field(None, max_length=255)  # honeypot: humans leave it empty
    captcha: str | None = Field(None, max_length=4096)  # Turnstile token (services/captcha.py)
