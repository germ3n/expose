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


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotIn(BaseModel):
    email: EmailStr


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


# ---- generated design ----------------------------------------------------------------------------
class DesignPalette(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ink: HexColor  # text
    paper: HexColor  # page background
    panel: HexColor  # quiet panels / image backing
    accent: HexColor  # headings, quotes, markers
    dark: HexColor  # dark panels (text on it is white or paper)


class DesignType(BaseModel):
    model_config = ConfigDict(extra="forbid")
    heading: str = Field(min_length=1, max_length=40)  # font id from the catalog (services/design.py)
    body: str = Field(min_length=1, max_length=40)
    scale: float = Field(ge=1.12, le=1.5)  # modular scale ratio for headings
    heading_weight: Literal[300, 400, 500, 600, 700]
    heading_case: Literal["none", "upper"]
    tracking: float = Field(ge=-0.03, le=0.14)  # em, headings
    body_pt: float = Field(ge=9.0, le=10.5)
    leading: float = Field(ge=1.35, le=1.75)
    heading_italic: bool = False  # only applied when the heading font has a true italic
    numerals: Literal["lining", "oldstyle"] = "lining"  # old-style figures suit text serifs
    drop_cap: bool = False  # drop cap on the first paragraph of the description


class DesignShape(BaseModel):
    """The one repeating graphic device of a brochure (brochure.md section 5)."""

    model_config = ConfigDict(extra="forbid")
    device: Literal["diagonal", "overlap", "band", "corner", "frame", "stripe", "circle", "slab", "arc", "dots", "none"]
    angle: float = Field(ge=10, le=42)  # degrees, diagonal / corner cuts
    size: float = Field(ge=0.15, le=0.45)  # fraction of the page
    tone: Literal["panel", "dark", "accent"]


class DesignGrid(BaseModel):
    model_config = ConfigDict(extra="forbid")
    margin_mm: float = Field(ge=12, le=22)
    columns: Literal[1, 2]
    gutter_mm: float = Field(ge=3, le=8)


class DesignCover(BaseModel):
    model_config = ConfigDict(extra="forbid")
    variant: Literal["bleed", "diagonal", "overlap", "split", "frame", "band", "masthead", "quarter", "poster", "window", "tiles", "typeset"]
    align: Literal["left", "center"]
    tone: Literal["dark", "paper", "accent", "panel"]
    photo_ratio: float = Field(ge=0.5, le=0.9)


class DesignFurniture(BaseModel):
    model_config = ConfigDict(extra="forbid")
    head: Literal["caps", "rule", "minimal", "none"]
    foot: Literal["line", "number", "none"]
    section: Literal["numbered", "ghost", "rule", "plain", "tab", "stack", "bar", "boxed"]


class DesignPages(BaseModel):
    """How the inner pages (not the cover) are composed. All fields default to the plain look."""

    model_config = ConfigDict(extra="forbid")
    # How the facts / description / features pages are composed (all three follow one family):
    #   hero = photo-led, split = column-led, statement = type-led, classic = the plain text-only pages
    compose: Literal["classic", "hero", "split", "statement"] = "classic"
    # Page sequence: dense = content pages only, paced = adds a statement and a full-bleed photo,
    # editorial = adds statement, full-bleed photos and chapter openers
    rhythm: Literal["dense", "paced", "editorial"] = "dense"
    band: Literal["none", "photo", "color", "tint"] = "none"  # header band across inner pages
    background: Literal["paper", "tint", "alternate"] = "paper"
    text: Literal["plain", "lead", "quote", "sidebar"] = "plain"  # description page composition
    features: Literal["list", "chips", "columns", "numbered"] = "list"
    contact: Literal["minimal", "panel", "split"] = "minimal"
    rule: Literal["hairline", "thick", "double", "none"] = "hairline"  # the line style used for dividers
    image: Literal["flush", "inset", "offset"] = "flush"  # photo treatment on inner pages
    density: Literal["airy", "regular", "tight"] = "regular"


class DesignOffset(BaseModel):
    """A text block moved by hand, in millimetres from where the design placed it."""

    model_config = ConfigDict(extra="forbid")
    x: float = 0  # clamped to +-70 by design.repair
    y: float = 0  # clamped to +-90 by design.repair


class DesignArrange(BaseModel):
    """Hand edits on top of a generated design: page order and moved text blocks. Never set by the generator."""

    model_config = ConfigDict(extra="forbid")
    order: list[str] = Field(default_factory=list, max_length=200)  # page ids, e.g. "facts", "photo-2"
    offsets: dict[str, DesignOffset] = Field(default_factory=dict)  # "<page id>.<block>" -> offset; cleaned by repair


class DesignSpec(BaseModel):
    """A generated, parametric design. Rendered by apps/web (components/expose); never picked from a preset list."""

    model_config = ConfigDict(extra="forbid")
    version: Literal[1] = 1
    seed: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=60)  # human label, e.g. "Slate diagonal, condensed"
    concept: str = Field("", max_length=48)  # the design direction this was composed from
    palette: DesignPalette
    type: DesignType
    shape: DesignShape
    grid: DesignGrid
    cover: DesignCover
    furniture: DesignFurniture
    facts: Literal["table", "columns", "cards", "sidebar", "ledger", "zebra"]
    gallery: Literal["grid", "stagger", "feature", "mosaic", "strip", "stack"]
    radius_mm: float = Field(ge=0, le=4)
    pages: DesignPages = Field(default_factory=DesignPages)
    arrange: DesignArrange | None = None


class DesignOptionsIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int = Field(6, ge=1, le=12)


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


class EnergyModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    certificate_type: str | None = Field(None, max_length=64)
    value: float | None = Field(None, ge=0, le=10000)
    carrier: str | None = Field(None, max_length=128)
    class_: str | None = Field(None, alias="class", max_length=4)


class ExposeData(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    title: str | None = Field(None, max_length=255)
    property_type: str | None = Field(None, max_length=64)
    marketing_type: Literal["sale", "rent"] | None = None
    price: float | None = Field(None, ge=0, le=1e12)
    area_living: float | None = Field(None, ge=0, le=1e7)
    area_plot: float | None = Field(None, ge=0, le=1e9)
    rooms: float | None = Field(None, ge=0, le=1000)
    bedrooms: int | None = Field(None, ge=0, le=1000)
    bathrooms: int | None = Field(None, ge=0, le=1000)
    floor: int | None = Field(None, ge=-10, le=500)
    year_built: int | None = Field(None, ge=1000, le=2200)
    condition: str | None = Field(None, max_length=128)
    heating: str | None = Field(None, max_length=128)
    features: list[Annotated[str, StringConstraints(max_length=128)]] | None = Field(None, max_length=100)
    address: AddressModel | None = None
    energy: EnergyModel | None = None
    commission: str | None = Field(None, max_length=255)
    additional_costs: float | None = Field(None, ge=0, le=1e9)
    service_charge: float | None = Field(None, ge=0, le=1e9)
    available_from: str | None = Field(None, max_length=64)
    extra: dict[Annotated[str, StringConstraints(max_length=64)], str | float | int | bool | None] | None = None


class TextsModel(BaseModel):
    object: str | None = None
    location: str | None = None


class TextsPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    object: str | None = Field(None, max_length=20000)
    location: str | None = Field(None, max_length=20000)


class FileOut(BaseModel):
    id: str
    kind: Literal["photo", "floorplan"]
    url: str
    position: int
    is_cover: bool


class LocationItem(BaseModel):
    name: str
    distance_m: int
    lat: float | None
    lng: float | None


class LocationCategory(BaseModel):
    key: Literal["shopping", "transit", "sport", "education", "health", "food", "nature"]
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
    # Taken from the exposé data, so the dashboard can filter without loading every exposé
    property_type: str | None = None
    marketing_type: str | None = None
    city: str | None = None


class ExposeOut(ExposeSummary):
    data: ExposeData
    field_sources: dict[str, Literal["pdf", "manual", "ai"]]
    missing_required: list[str]
    style: StyleModel
    texts: TextsModel
    hide_address: bool
    files: list[FileOut]
    location: LocationResult | None
    location_analyses_left: int
    can_download: bool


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
    kind: Literal["object", "location"]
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
    watermark: Literal[True] = True
    brand: BrandOut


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
    area_unit: Literal["sqm", "sqft"]
    required_fields: list[str]
    optional_fields: list[str]
    energy_classes: list[str]
    legal_notes: dict[str, str]
    todo_legal_review: bool = False


Json = dict[str, Any]
