"""Pydantic v2 request/response models matching API.md."""
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Locale = Literal["de", "en", "es"]
RegionCode = Literal["DE", "ES", "GB", "US", "AU"]
HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]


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
class PaletteModel(BaseModel):
    model_config = ConfigDict(extra="forbid")
    primary: HexColor
    secondary: HexColor
    accent: HexColor
    background: HexColor
    text: HexColor


# ---- generated design (v2) -----------------------------------------------------------------------
# Numeric fields are deliberately not range-constrained here: `services.design.repair` is the single authority
# that clamps them, so a hand-tweaked or model-written value is corrected instead of rejected.
class DesignPalette(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ink: HexColor  # text
    paper: HexColor  # page background
    panel: HexColor  # quiet panels, chips, cards
    accent: HexColor  # price, markers, device
    dark: HexColor  # dark surfaces (cover, statement and contact pages)


class DesignType(BaseModel):
    model_config = ConfigDict(extra="forbid")
    heading: str = Field(min_length=1, max_length=40)  # font id from the catalog (services/design_fonts.py)
    body: str = Field(min_length=1, max_length=40)
    scale: float = 1.3  # modular-scale ratio, 1.16-1.48
    weight: int = 500  # heading weight, snapped to what the face has
    case: Literal["none", "upper"] = "none"
    tracking: float = 0.0  # em, -0.02..0.14
    body_pt: float = 9.8  # 9..10.6
    leading: float = 1.55  # 1.4..1.7
    italic: bool = False  # italic headings (serif faces that ship an italic)


class DesignFrame(BaseModel):
    """What every inner page shares: margins, running head/foot, page-title style, repeating device."""

    model_config = ConfigDict(extra="forbid")
    margin_mm: float = 19  # 14..26
    head: Literal["none", "minimal", "rule"] = "minimal"
    foot: Literal["none", "number", "rule"] = "number"
    title: Literal["plain", "rule", "tag", "number", "bar"] = "plain"  # page-title style
    device: Literal["none", "bar", "edge", "corner", "frame", "dots"] = "none"
    device_tone: Literal["accent", "dark", "panel"] = "accent"
    device_size: float = 0.6  # 0.3..1
    background: Literal["paper", "panel"] = "paper"
    density: Literal["airy", "regular", "tight"] = "regular"
    image: Literal["flush", "inset"] = "flush"
    radius_mm: float = 0.0  # 0..4


class DesignCover(BaseModel):
    model_config = ConfigDict(extra="forbid")
    variant: Literal["bleed", "split", "band", "frame", "type"] = "bleed"
    tone: Literal["dark", "paper", "accent", "panel"] = "dark"
    align: Literal["left", "center"] = "left"
    mark: bool = True  # show the broker's logo / name on the cover


class DesignPages(BaseModel):
    """How the content pages are built."""

    model_config = ConfigDict(extra="forbid")
    # photo-led pages (facts / description / features): hero = photo band under the title, split = photo column,
    # statement = type-led with a large lead
    compose: Literal["hero", "split", "statement", "overlay"] = "hero"
    rhythm: Literal["dense", "paced", "editorial"] = "dense"  # extra statement / photo / opener pages
    facts: Literal["list", "cards", "columns"] = "list"
    features: Literal["list", "chips", "columns"] = "list"
    gallery: Literal["grid", "mosaic", "strip"] = "grid"


class DesignOffset(BaseModel):
    """A text block moved by hand, in millimetres from where the design placed it."""

    model_config = ConfigDict(extra="forbid")
    x: float = 0  # clamped to +-70 by design.repair
    y: float = 0  # clamped to +-90 by design.repair


class DesignLayout(BaseModel):
    """A hand- or auto-made change to one page's layout, always within the document's own design vocabulary."""

    model_config = ConfigDict(extra="forbid")
    compose: Literal["hero", "split", "statement", "overlay"] | None = None  # page family of this page only
    style: Literal["list", "cards", "columns", "chips", "grid", "mosaic", "strip"] | None = None  # facts/features/gallery
    order: list[str] = Field(default_factory=list, max_length=12)  # block keys, top to bottom


class DesignElementStyle(BaseModel):
    """Hand-set properties of ONE element (a block of one page). Unset = what the design gives it."""

    model_config = ConfigDict(extra="forbid")
    size: float | None = None  # scale factor of the whole element, clamped to 0.6..1.8 by design.repair
    weight: int | None = None  # 300..800
    color: HexColor | None = None  # text colour
    align: Literal["left", "center", "right"] | None = None
    case: Literal["none", "upper"] | None = None
    bg: HexColor | None = None  # background of the items of a list-like element (chips, cards, figures)
    radius: float | None = None  # corner radius of those items in mm, clamped to 0..8


class DesignArrange(BaseModel):
    """Hand edits on top of a generated design: page order and moved text blocks. Never set by the generator."""

    model_config = ConfigDict(extra="forbid")
    order: list[str] = Field(default_factory=list, max_length=200)  # page ids, e.g. "facts", "photo-2"
    offsets: dict[str, DesignOffset] = Field(default_factory=dict)  # "<page id>.<block>" -> offset; cleaned by repair
    hidden: list[str] = Field(default_factory=list, max_length=200)  # page ids left out of the brochure
    layouts: dict[str, DesignLayout] = Field(default_factory=dict)  # page id -> layout of that page
    styles: dict[str, DesignElementStyle] = Field(default_factory=dict)  # "<page id>.<block>" -> properties


class DesignSpec(BaseModel):
    """A generated, parametric design (v2). Rendered by apps/web (components/expose/d2); never a preset."""

    model_config = ConfigDict(extra="forbid")
    version: Literal[2] = 2
    seed: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=60)
    concept: str = Field("", max_length=48)  # the style family this was composed from
    palette: DesignPalette
    type: DesignType
    frame: DesignFrame = Field(default_factory=DesignFrame)
    cover: DesignCover = Field(default_factory=DesignCover)
    pages: DesignPages = Field(default_factory=DesignPages)
    arrange: DesignArrange | None = None


class DesignOptionsIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int = Field(6, ge=1, le=12)
    # the client's colours: with them the options are layouts in exactly this palette (see design.generate_layouts)
    palette: DesignPalette | None = None
    # with a palette: which set of layouts (0 = the exposé's first set, "new suggestions" asks for the next one)
    round: int = Field(0, ge=0, le=500)


class NamedPalette(BaseModel):
    name: str
    night: bool = False  # dark pages
    palette: DesignPalette


class DesignPalettesOut(BaseModel):
    own: DesignPalette | None = None  # from the saved house style, else keyed to the brand colour
    palettes: list[NamedPalette]


class DesignGenerateIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    seed: str | None = Field(None, min_length=1, max_length=64)  # omit for a fresh random design


class StyleModel(BaseModel):
    model_config = ConfigDict(extra="forbid")
    layout: Literal["minimal", "elegant", "luxury", "modern"]
    palette: PaletteModel
    fonts: str = Field(min_length=1, max_length=64)
    design: DesignSpec | None = None  # when present the exposé is rendered from this, not from layout/palette/fonts


class PalettePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    primary: HexColor | None = None
    secondary: HexColor | None = None
    accent: HexColor | None = None
    background: HexColor | None = None
    text: HexColor | None = None


class StylePatch(BaseModel):
    """Partial style update (the wizard sends only the changed part); merged into the stored style."""

    model_config = ConfigDict(extra="forbid")
    layout: Literal["minimal", "elegant", "luxury", "modern"] | None = None
    palette: PalettePatch | None = None
    fonts: str | None = Field(None, min_length=1, max_length=64)
    design: DesignSpec | None = None


class ProfileOut(BaseModel):
    locale: Locale
    region: RegionCode
    company: str | None
    name: str | None
    phone: str | None
    email_public: str | None
    website: str | None
    address: str | None
    imprint: str | None
    brand_color: str | None
    logo_url: str | None
    photo_url: str | None
    house_style: StyleModel | None


class ProfilePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    locale: Locale | None = None
    region: RegionCode | None = None
    company: str | None = Field(None, max_length=255)
    name: str | None = Field(None, max_length=255)
    phone: str | None = Field(None, max_length=64)
    email_public: str | None = Field(None, max_length=255)
    website: str | None = Field(None, max_length=255)
    address: str | None = Field(None, max_length=2000)
    imprint: str | None = Field(None, max_length=20000)
    brand_color: HexColor | None = None
    house_style: StyleModel | None = None


# ---- Expose data -------------------------------------------------------------------
class AddressModel(BaseModel):
    street: str | None = Field(None, max_length=255)
    number: str | None = Field(None, max_length=32)
    zip: str | None = Field(None, max_length=32)
    city: str | None = Field(None, max_length=255)
    country: str | None = Field(None, max_length=64)


EventType = Literal["wedding", "birthday", "anniversary", "corporate", "conference", "party", "other"]
VendorCategory = Literal["venue", "catering", "photo", "video", "music", "flowers", "cake", "attire", "beauty", "decor",
                         "transport", "stationery", "rentals", "officiant", "lodging", "other"]
Short = Annotated[str, StringConstraints(max_length=200)]


class KeyDate(BaseModel):
    """A fixed date on the way to the event (save-the-date out, RSVP deadline, final numbers to the caterer)."""
    date: str = Field("", max_length=32)
    label: str = Field("", max_length=200)


class VendorPref(BaseModel):
    """A vendor the organiser has in mind or has booked, and what they want from them. An empty row is one the
    organiser is still filling in: stored (the editor saves as they type) but never printed."""
    category: VendorCategory = "other"
    name: str = Field("", max_length=120)
    note: str | None = Field(None, max_length=400)
    booked: bool = False


class TimelineItem(BaseModel):
    when: str = Field("", max_length=60)  # "12 months before", "6 weeks before", or a date
    task: str = Field("", max_length=300)
    done: bool = False


class ScheduleItem(BaseModel):
    """One line of the run-of-show on the day."""
    time: str = Field("", max_length=32)
    item: str = Field("", max_length=300)
    who: str | None = Field(None, max_length=120)  # who is responsible


class BudgetLine(BaseModel):
    category: str = Field("", max_length=80)
    percent: float = Field(0, ge=0, le=100)
    note: str | None = Field(None, max_length=300)


class Inquiry(BaseModel):
    """An e-mail template for asking a vendor about availability and prices."""
    category: str = Field("", max_length=40)
    subject: str = Field("", max_length=200)
    body: str = Field("", max_length=3000)


class ExposeData(BaseModel):
    """The planning packet of one event (stored in exposes.data). The guests live in their own table (EventGuest),
    so the guest list and the RSVPs keep changing after the packet was downloaded."""
    model_config = ConfigDict(populate_by_name=True)
    title: str | None = Field(None, max_length=255)  # "Anna & Ben's wedding"
    event_type: EventType | None = None
    hosts: str | None = Field(None, max_length=200)  # who is celebrating / organising
    date: str | None = Field(None, max_length=32)  # the day of the event, ISO yyyy-mm-dd from the form
    start_time: str | None = Field(None, max_length=32)
    end_time: str | None = Field(None, max_length=32)
    guests: int | None = Field(None, ge=1, le=5000)  # expected guests (the guest list may not be complete yet)
    budget: float | None = Field(None, ge=0, le=1e9)
    currency: Literal["EUR", "GBP", "USD", "CHF"] | None = None
    vibe: str | None = Field(None, max_length=400)  # theme, style, colours, mood
    venue_name: str | None = Field(None, max_length=200)
    address: AddressModel | None = None  # the venue
    table_size: int | None = Field(None, ge=2, le=30)  # seats per table for the seating chart (unset: 8)
    key_dates: list[KeyDate] | None = Field(None, max_length=20)
    vendors: list[VendorPref] | None = Field(None, max_length=30)
    # written by the AI (services/plan.py), then edited by hand
    timeline: list[TimelineItem] | None = Field(None, max_length=60)
    schedule: list[ScheduleItem] | None = Field(None, max_length=60)
    budget_split: list[BudgetLine] | None = Field(None, max_length=16)
    inquiries: list[Inquiry] | None = Field(None, max_length=12)


class GuestIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=1, max_length=120)
    email: str | None = Field(None, max_length=254)
    group: str | None = Field(None, max_length=80)  # family, friends, colleagues... kept together at the tables
    plus_ones: int = Field(0, ge=0, le=5)
    dietary: str | None = Field(None, max_length=200)
    rsvp: Literal["pending", "yes", "no"] = "pending"
    note: str | None = Field(None, max_length=400)


class GuestPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str | None = Field(None, min_length=1, max_length=120)
    email: str | None = Field(None, max_length=254)
    group: str | None = Field(None, max_length=80)
    plus_ones: int | None = Field(None, ge=0, le=5)
    dietary: str | None = Field(None, max_length=200)
    rsvp: Literal["pending", "yes", "no"] | None = None
    note: str | None = Field(None, max_length=400)


class GuestOut(GuestIn):
    id: str
    source: Literal["manual", "rsvp"] = "manual"
    dietary_consent: bool = False  # the guest consented to storing their dietary needs (RSVP page)
    updated_at: datetime


class GuestsIn(BaseModel):
    guests: list[GuestIn] = Field(max_length=500)


class RsvpLinkOut(BaseModel):
    path: str | None  # "/rsvp/<token>", or None when there is no link


class RsvpEventOut(BaseModel):
    """What the public RSVP page shows about the event (no guest data, no address details)."""
    title: str | None
    event_type: str | None
    hosts: str | None
    date: str | None
    start_time: str | None
    venue_name: str | None
    city: str | None
    language: Locale
    accent: str | None = None  # the packet design's accent colour, so the page looks like the invitation


class RsvpIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=1, max_length=120)
    email: str | None = Field(None, max_length=254)
    attending: bool
    plus_ones: int = Field(0, ge=0, le=5)
    dietary: str | None = Field(None, max_length=200)
    # explicit consent (Art. 9 GDPR) to store and pass on the dietary needs; required when `dietary` is given
    dietary_consent: bool = False
    note: str | None = Field(None, max_length=400)
    captcha: str | None = Field(None, max_length=4096)


class TextsModel(BaseModel):
    welcome: str | None = None
    location: str | None = None
    contact: str | None = None  # the line on the contact page; empty = the standard sentence


class TextsPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    welcome: str | None = Field(None, max_length=20000)
    location: str | None = Field(None, max_length=20000)
    contact: str | None = Field(None, max_length=600)


class FileOut(BaseModel):
    id: str
    kind: Literal["photo", "floorplan"]
    url: str
    position: int
    is_cover: bool


class LocationItem(BaseModel):
    id: str = ""
    name: str
    distance_m: int
    lat: float | None
    lng: float | None
    custom: bool = False  # added by hand (not from the analysis)


class LocationItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category: Literal["lodging", "florists", "bakeries", "beauty", "restaurants", "transit", "parking"]
    name: str = Field(min_length=1, max_length=120)
    distance_m: int = Field(ge=0, le=50000)


class LocationCategory(BaseModel):
    key: Literal["lodging", "florists", "bakeries", "beauty", "restaurants", "transit", "parking"]
    items: list[LocationItem]


class LocationResult(BaseModel):
    lat: float
    lng: float
    categories: list[LocationCategory]


class ExposeSummary(BaseModel):
    id: str
    title: str | None
    status: Literal["draft", "purchased", "downloaded"]
    language: Locale
    region: RegionCode
    cover_url: str | None
    created_at: datetime
    updated_at: datetime
    locked: bool
    # Taken from the event data, so the dashboard can filter without loading every packet
    event_type: str | None = None
    date: str | None = None
    city: str | None = None
    guests: int | None = None
    design: DesignSpec | None = None


class ExposeOut(ExposeSummary):
    data: ExposeData
    field_sources: dict[str, Literal["pdf", "web", "manual", "ai"]]
    missing_required: list[str]
    style: StyleModel
    texts: TextsModel
    hide_address: bool
    files: list[FileOut]
    # this exposé's own logo for the page footers; without one the profile logo is used there too
    footer_logo_url: str | None = None
    location: LocationResult | None
    location_analyses_left: int
    can_download: bool
    # the guest list (separate from the locked packet data); e-mail addresses are left out of the render payload
    guest_list: list[GuestOut] = []
    rsvp_link: str | None = None  # "/rsvp/<token>" while guests can answer online (premium)


class ExposeCreate(BaseModel):
    language: Locale | None = None


class ExposePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    data: ExposeData | None = None
    style: StylePatch | None = None
    texts: TextsPatch | None = None
    hide_address: bool | None = None
    language: Locale | None = None


class JobRef(BaseModel):
    job_id: str


class JobOut(BaseModel):
    status: Literal["pending", "running", "done", "failed"]
    error_code: str | None = None


class TextGenerateIn(BaseModel):
    kind: Literal["welcome", "location", "contact"]
    force: bool = False  # overwrite a manually edited text


class FileOrderIn(BaseModel):
    order: list[str]
    cover_id: str | None = None


class BrandOut(BaseModel):
    company: str | None
    name: str | None
    phone: str | None
    email_public: str | None
    website: str | None
    address: str | None
    imprint: str | None
    brand_color: str | None
    logo_url: str | None
    photo_url: str | None


class PreviewOut(BaseModel):
    expose: ExposeOut
    watermark: bool = True  # false once the exposé is paid for (purchased or downloaded)
    brand: BrandOut


class HtmlExportOut(BaseModel):
    """Short-lived access to the unwatermarked render route; the browser inlines it into one HTML file."""

    token: str
    filename: str


class RenderOut(BaseModel):
    """Internal: unwatermarked data for the PDF renderer (render-token protected)."""

    expose: ExposeOut
    watermark: Literal[False] = False
    brand: BrandOut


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


class RegionOut(BaseModel):
    code: RegionCode
    currency: str
    required_fields: list[str]
    optional_fields: list[str]


Json = dict[str, Any]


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
