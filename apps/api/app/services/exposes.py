"""Expose domain logic: CRUD, field sources, missing-required, lock, duplicate, serialization."""
import copy
import uuid

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Expose, ExposeFile, ExposeText, LocationResult, User
from app.repositories import exposes as repo
from app.repositories import users as users_repo
from app.schemas import (
    DesignSpec,
    BrandOut,
    ExposeData,
    ExposeOut,
    ExposePatch,
    ExposeSummary,
    FileOut,
    LocationCategory,
    LocationItem,
    StyleModel,
    TextsModel,
)
from app.security import rate_limiter
from app.schemas import LocationResult as LocationResultOut
from app.services import billing, design, regions
from app.services.units import country_code

DEFAULT_STYLE = {
    "layout": "elegant",
    "palette": {"primary": "#1F3A5F", "secondary": "#8FA8C8", "accent": "#C8A15A",
                "background": "#FFFFFF", "text": "#1A1A1A"},
    "fonts": "default",
}
GROUPS = ("address", "energy")
CATEGORY_ORDER = ["shopping", "transit", "sport", "education", "health", "food", "nature"]


def file_url(file_id: str) -> str:
    return f"/api/files/{file_id}"


# ---- access / lock ---------------------------------------------------------------------------------
def get_owned(db: Session, user: User, expose_id: str) -> Expose:
    e = repo.get_owned(db, user.id, expose_id)
    if e is None:
        raise ApiError(404, "expose_not_found")
    return e


def is_locked(e: Expose) -> bool:
    return e.status == "downloaded"


def ensure_editable(e: Expose) -> None:
    if is_locked(e):
        raise ApiError(409, "expose_locked", "expose was downloaded and can no longer be changed")


# ---- create / duplicate / delete ---------------------------------------------------------------------
def check_create_rate(user: User) -> None:
    """Counted per account in the shared rate-limit table, so deleting exposés does not win the slots back."""
    s = get_settings()
    try:
        if s.exposes_per_hour > 0:
            rate_limiter.check(f"expose_create_h:{user.id}", s.exposes_per_hour, window=3600)
        if s.exposes_per_day > 0:
            rate_limiter.check(f"expose_create_d:{user.id}", s.exposes_per_day, window=86400)
    except ApiError as exc:
        raise ApiError(429, "expose_rate_limited", "too many new exposés, try again later") from exc


def create(db: Session, user: User, language: str | None) -> Expose:
    check_create_rate(user)
    hs = users_repo.get_house_style(db, user.id)
    style = (
        {"layout": hs.layout_style, "palette": hs.palette, "fonts": hs.font_pair} if hs else copy.deepcopy(DEFAULT_STYLE)
    )
    profile = users_repo.get_profile(db, user.id)
    if profile.brand_color and not hs:
        style["palette"]["primary"] = profile.brand_color
    e = Expose(user_id=user.id, language=language or user.locale, region=user.region, status="draft",
               data={}, field_sources={}, style=style, created_at=utcnow(), updated_at=utcnow())
    db.add(e)
    db.flush()
    # every exposé starts with its own generated design (procedural: instant, no model call)
    brand = (hs.palette or {}).get("primary") if hs else profile.brand_color
    brief = design.build_brief(e, brand_color=brand, legacy_layout=style.get("layout") if hs else None)
    e.style = design.style_with_design(style, design.generate_procedural(e.id, brief), keep_legacy=hs is not None)
    db.commit()
    return e


def design_palettes(db: Session, user: User) -> dict:
    """The ready-made palettes and the broker's own colours (saved house style, else the brand colour)."""
    from app.services import design_color as dc

    profile = users_repo.get_profile(db, user.id)
    hs = users_repo.get_house_style(db, user.id)
    own = design.palette_from_legacy(hs.palette) if hs else None
    brand = profile.brand_color if profile else None
    if own is None and brand:
        own = design.palette_for_brand(brand)
    if own is not None:
        probe = design.generate_procedural("own-palette").model_dump(mode="json")
        own = design.repair({**probe, "palette": own}).palette.model_dump()  # same legibility fixes as any design
    return {
        "own": own,
        "palettes": [
            {"name": p.name, "night": p.night,
             "palette": {"ink": p.ink, "paper": p.paper, "panel": p.panel, "accent": p.accent, "dark": p.dark}}
            for p in dc.BANK.values()
        ],
    }


def design_options(db: Session, user: User, e: Expose, *, count: int = 6, palette: dict | None = None,
                   round_: int = 0) -> list[DesignSpec]:
    """A set of distinct procedural designs to choose from (not stored)."""
    from app.security import rate_limiter

    ensure_editable(e)
    rate_limiter.check(f"design-options:{e.id}", get_settings().design_options_per_hour, 3600)
    profile = users_repo.get_profile(db, user.id)
    hs = users_repo.get_house_style(db, user.id)
    files_ = repo.list_files(db, e.id, ("photo", "floorplan"))
    brand = (hs.palette or {}).get("primary") if hs else profile.brand_color
    brief = design.build_brief(
        e, brand_color=brand, photo_count=sum(1 for f in files_ if f.kind == "photo"),
        has_floorplan=any(f.kind == "floorplan" for f in files_),
    )
    if palette is not None:
        return design.generate_layouts(brief, palette, seed=f"{e.id}:{round_}" if round_ else e.id, n=count)
    return design.generate_options(brief, count)


def select_design(db: Session, user: User, e: Expose, spec: DesignSpec) -> dict:
    """Store a design the user picked. The spec is re-validated and repaired, never trusted as sent."""
    ensure_editable(e)
    hs = users_repo.get_house_style(db, user.id)
    fixed = design.repair(spec)
    e.style = design.style_with_design(e.style or copy.deepcopy(DEFAULT_STYLE), fixed, keep_legacy=hs is not None)
    e.updated_at = utcnow()
    db.commit()
    return e.style


def regenerate_design(db: Session, user: User, e: Expose, *, seed: str | None = None) -> dict:
    """New design for this exposé from the full brief (data, photos, brand). Uses the AI model when configured."""
    from app.integrations.registry import get_integrations
    from app.security import rate_limiter

    ensure_editable(e)
    rate_limiter.check(f"design:{e.id}", get_settings().design_generations_per_hour, 3600)
    profile = users_repo.get_profile(db, user.id)
    hs = users_repo.get_house_style(db, user.id)
    files_ = repo.list_files(db, e.id, ("photo", "floorplan"))
    brand = (hs.palette or {}).get("primary") if hs else profile.brand_color
    brief = design.build_brief(
        e, brand_color=brand, photo_count=sum(1 for f in files_ if f.kind == "photo"),
        has_floorplan=any(f.kind == "floorplan" for f in files_),
    )
    spec = design.design_for(seed=seed or design.new_seed(), brief=brief, ai=get_integrations().ai)
    e.style = design.style_with_design(e.style or copy.deepcopy(DEFAULT_STYLE), spec, keep_legacy=hs is not None)
    e.updated_at = utcnow()
    db.commit()
    return e.style


def duplicate(db: Session, user: User, src: Expose) -> Expose:
    check_create_rate(user)
    storage = get_integrations().storage
    e = Expose(user_id=user.id, language=src.language, region=src.region, status="draft",
               title=src.title, data=copy.deepcopy(src.data), field_sources=copy.deepcopy(src.field_sources),
               style=copy.deepcopy(src.style), hide_address=src.hide_address, lat=src.lat, lng=src.lng,
               location_analyses_count=src.location_analyses_count)
    db.add(e)
    db.flush()
    for f in repo.list_files(db, src.id, ("photo", "floorplan", "footer_logo")):
        ext = f.storage_key.rsplit(".", 1)[-1]
        key = f"users/{user.id}/exposes/{e.id}/{uuid.uuid4()}.{ext}"
        storage.put(key, storage.get(f.storage_key), f.content_type)
        db.add(ExposeFile(expose_id=e.id, kind=f.kind, storage_key=key, content_type=f.content_type,
                          original_name=f.original_name, size=f.size, position=f.position, is_cover=f.is_cover))
    for t in repo.get_texts(db, src.id).values():
        db.add(ExposeText(expose_id=e.id, kind=t.kind, text=t.text, is_manual_edit=t.is_manual_edit, version=1))
    for it in repo.get_location_items(db, src.id, include_removed=True):
        db.add(LocationResult(expose_id=e.id, category=it.category, name=it.name, distance_m=it.distance_m,
                              lat=it.lat, lng=it.lng, place_id=it.place_id))
    db.commit()
    return e


def delete(db: Session, e: Expose) -> None:
    if e.status != "draft":
        raise ApiError(409, "expose_locked", "only drafts can be deleted")
    purge(db, e)
    db.commit()


def purge(db: Session, e: Expose) -> None:
    """Remove stored blobs and the DB row (cascades to files, texts, location, jobs)."""
    get_integrations().storage.delete_prefix(f"users/{e.user_id}/exposes/{e.id}")
    db.delete(e)


# ---- data merging -------------------------------------------------------------------------------------
def _set_leaf(data: dict, sources: dict, key: str, value, source: str) -> None:
    parts = key.split(".")
    cur = data
    for p in parts[:-1]:
        cur = cur.setdefault(p, {})
    if value is None or value == "" or value == {} or value == []:
        cur.pop(parts[-1], None)
        sources.pop(key, None)
    else:
        cur[parts[-1]] = value
        sources[key] = source
    if len(parts) > 1 and not data.get(parts[0]):
        data.pop(parts[0], None)


def flatten_patch(raw: dict) -> dict[str, object]:
    """{"price": 1, "address": {"city": "x"}} -> {"price": 1, "address.city": "x"}; group=None clears the group."""
    out: dict[str, object] = {}
    for k, v in raw.items():
        if k in GROUPS:
            if v is None:
                out[f"{k}.*"] = None
            else:
                for sk, sv in v.items():
                    out[f"{k}.{sk}"] = sv
        else:
            out[k] = v
    return out


def apply_values(e: Expose, values: dict[str, object], source: str, *, respect_manual: bool) -> list[str]:
    """Merge flat `values` into e.data/e.field_sources. Manual fields are never overwritten when
    `respect_manual` (used by PDF extraction and AI). Returns the changed keys."""
    data = copy.deepcopy(e.data or {})
    sources = dict(e.field_sources or {})
    changed = []
    for key, val in values.items():
        if key.endswith(".*"):
            group = key[:-2]
            for sk in [k for k in sources if k.startswith(group + ".")]:
                sources.pop(sk)
            data.pop(group, None)
            changed.append(key)
            continue
        if respect_manual and sources.get(key) == "manual":
            continue
        _set_leaf(data, sources, key, val, source)
        changed.append(key)
    e.data, e.field_sources = data, sources
    e.title = data.get("title")
    return changed


_EU_SCALE = ["A+", "A", "B", "C", "D", "E", "F", "G", "H"]
_AG_SCALE = ["A", "B", "C", "D", "E", "F", "G"]
_COUNTRY_SCALE = {"DE": _EU_SCALE, "ES": _AG_SCALE, "GB": _AG_SCALE, "CH": _AG_SCALE, "US": _AG_SCALE}


def energy_scale(country: str | None, region: str) -> list[str]:
    """Valid energy classes: the country's scale (DE A+..H, ES/GB A..G), else the region's, else A..G."""
    c = (country or "").strip()
    code = country_code(c) or ""
    if code in _COUNTRY_SCALE:
        return _COUNTRY_SCALE[code]
    cfg = regions.get_region(region)
    return list(cfg.energy_classes) or _AG_SCALE


def validate_region_rules(data_flat: dict[str, object], region: str, current: dict | None = None) -> None:
    regions.get_region(region)  # unknown regions are rejected here
    cls = data_flat.get("energy.class")
    country = data_flat.get("address.country")
    if country is None:
        country = ((current or {}).get("address") or {}).get("country")
    if cls and cls not in energy_scale(str(country) if country else None, region):
        raise ApiError(422, "validation_error", fields={"data.energy.class": "invalid_choice"})


def patch(db: Session, user: User, e: Expose, body: ExposePatch) -> Expose:
    ensure_editable(e)
    sent = body.model_fields_set
    if "data" in sent and body.data is not None:
        raw = body.data.model_dump(by_alias=True, exclude_unset=True)
        flat = flatten_patch(raw)
        validate_region_rules(flat, e.region, e.data)
        apply_values(e, flat, "manual", respect_manual=False)
    if "style" in sent and body.style is not None:
        cur = copy.deepcopy(e.style or DEFAULT_STYLE)
        part = body.style.model_dump(exclude_none=True)
        cur["palette"] = {**cur.get("palette", {}), **part.pop("palette", {})}
        picked = part.pop("design", None)
        e.style = {**cur, **part}
        if picked is not None:  # a hand-tweaked design is repaired like any other: always legible, fonts on-system
            e.style["design"] = design.repair(picked).model_dump(mode="json")
    if "hide_address" in sent and body.hide_address is not None:
        e.hide_address = body.hide_address
    if "language" in sent and body.language is not None:
        e.language = body.language
    if "texts" in sent and body.texts is not None:
        texts = repo.get_texts(db, e.id)
        for kind in body.texts.model_fields_set:
            val = getattr(body.texts, kind)
            row = texts.get(kind)
            if val is None or val == "":
                if row:
                    db.delete(row)
            elif row:
                row.text, row.is_manual_edit, row.version = val, True, row.version + 1
            else:
                db.add(ExposeText(expose_id=e.id, kind=kind, text=val, is_manual_edit=True, version=1))
    e.updated_at = utcnow()
    db.commit()
    return e


# ---- serialization --------------------------------------------------------------------------------------
def summary(db: Session, e: Expose) -> ExposeSummary:
    cover = next((f for f in repo.list_files(db, e.id, ("photo",)) if f.is_cover), None)
    data = e.data or {}
    style = StyleModel.model_validate(design.coerce_style(e.style or DEFAULT_STYLE))
    return ExposeSummary(
        id=e.id, title=e.title, status=e.status, language=e.language, region=e.region,  # type: ignore[arg-type]
        cover_url=file_url(cover.id) if cover else None, created_at=e.created_at, updated_at=e.updated_at,
        locked=is_locked(e), property_type=(e.data or {}).get("property_type"),
        marketing_type=(e.data or {}).get("marketing_type"), city=((e.data or {}).get("address") or {}).get("city"),
        price=data.get("price"), area_living=data.get("area_living"), rooms=data.get("rooms"), design=style.design,
    )


def location_out(db: Session, e: Expose, *, public: bool = False) -> LocationResultOut | None:
    items = repo.get_location_items(db, e.id)
    if e.lat is None or e.lng is None or not (items or repo.get_location_items(db, e.id, include_removed=True)):
        return None
    hide = public and e.hide_address
    by_cat: dict[str, list[LocationItem]] = {}
    for it in sorted(items, key=lambda i: i.distance_m):
        by_cat.setdefault(it.category, []).append(
            LocationItem(id=it.id, name=it.name, distance_m=it.distance_m, lat=None if hide else it.lat,
                         lng=None if hide else it.lng, custom=(it.place_id or "").startswith("custom:"))
        )
    cats = [LocationCategory(key=k, items=by_cat[k]) for k in CATEGORY_ORDER if k in by_cat]  # type: ignore[arg-type]
    lat, lng = (round(e.lat, 2), round(e.lng, 2)) if hide else (e.lat, e.lng)  # ~1 km precision when hidden
    return LocationResultOut(lat=lat, lng=lng, categories=cats)


def can_download(db: Session, e: Expose) -> bool:
    if e.status in ("purchased", "downloaded"):
        return True
    return billing.can_pay_without_checkout(db, e.user_id)


def to_out(db: Session, e: Expose, *, public: bool = False, url_suffix: str = "") -> ExposeOut:
    """`public=True` is used for preview/render: applies hide_address (no street/number, coarse coordinates).
    `url_suffix` (e.g. '?token=...') is appended to file urls for the PDF renderer."""
    data = copy.deepcopy(e.data or {})
    missing = regions.missing_required(data, e.region)
    if public and e.hide_address and isinstance(data.get("address"), dict):
        data["address"].pop("street", None)
        data["address"].pop("number", None)
    files = repo.list_files(db, e.id, ("photo", "floorplan"))
    footer_logo = next(iter(repo.list_files(db, e.id, ("footer_logo",))), None)
    texts = repo.get_texts(db, e.id)
    sources = {k: v for k, v in (e.field_sources or {}).items() if k.split(".")[0] in data}
    summ = summary(db, e)
    if url_suffix and summ.cover_url:
        summ.cover_url += url_suffix
    return ExposeOut(
        **summ.model_dump(),
        data=ExposeData.model_validate(data),
        field_sources=sources,
        missing_required=missing,
        style=StyleModel.model_validate(design.coerce_style(e.style or DEFAULT_STYLE)),
        texts=TextsModel(object=texts["object"].text if "object" in texts else None,
                         location=texts["location"].text if "location" in texts else None,
                         contact=texts["contact"].text if "contact" in texts else None),
        hide_address=e.hide_address,
        files=[FileOut(id=f.id, kind=f.kind, url=file_url(f.id) + url_suffix, position=f.position,  # type: ignore[arg-type]
                       is_cover=f.is_cover) for f in files],
        footer_logo_url=file_url(footer_logo.id) + url_suffix if footer_logo else None,
        location=location_out(db, e, public=public),
        location_analyses_left=max(0, get_settings().max_location_analyses - e.location_analyses_count),
        can_download=can_download(db, e),
    )


def brand_out(db: Session, user_id: str, *, expose_id: str | None = None, url_suffix: str = "") -> BrandOut:
    p = users_repo.get_profile(db, user_id)

    def u(which: str, key: str | None) -> str | None:
        if not key:
            return None
        if expose_id:  # renderer path: token-authenticated, scoped to the expose
            return f"/api/exposes/{expose_id}/brand/{which}{url_suffix}"
        return f"/api/profile/{which}"

    return BrandOut(company=p.company, name=p.name, phone=p.phone, email_public=p.email_public, website=p.website,
                    address=p.address, imprint=p.imprint, brand_color=p.brand_color, logo_url=u("logo", p.logo_key),
                    photo_url=u("photo", p.photo_key))
