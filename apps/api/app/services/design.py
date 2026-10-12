"""Generated brochure designs (v2).

Every exposé gets its own parametric design (`DesignSpec`), never a pick from a preset list:

1. **Procedural path** (always available, deterministic per seed): a style family (`design_styles`) is chosen from
   the brief, every decision is sampled inside that family, and the best of a few candidates is kept by a critic.
2. **AI path** (when a model is configured): the model composes a design from the design language; the answer goes
   through the same `repair()` and falls back to the procedural path on any problem.

`repair()` is the single gate: whatever comes in (model output, a hand-tweaked design from the wizard, a stored v1
design) is clamped, made legible and put on-system before it is stored or rendered.
"""
from __future__ import annotations

import hashlib
import json
import logging
import math
import random
import re
from typing import Any

from pydantic import ValidationError

from app.schemas import DesignSpec
from app.services import design_color as dc
from app.services.design_color import contrast
from app.services.design_fonts import FONT_META, Font
from app.services.design_styles import (
    BLURBS,
    COVER_FOR_DEVICE,
    FACTS_FOR_COMPOSE,
    GALLERY_FOR_IMAGE,
    STYLES,
    TITLE_FOR_COMPOSE,
)

log = logging.getLogger("design")

# ---- font catalog (design_fonts.py; ids must match apps/web/lib/expose/font-catalog.ts) -------------------------
FONTS: dict[str, str] = {f.id: f.role for f in FONT_META.values()}  # id -> role
BODY_OK = {f.id for f in FONT_META.values() if f.body}

# which body roles may follow a heading role; two different faces of the same role clash
_BODY_ROLES = {
    "condensed": {"grotesk", "geometric", "serif_text"},
    "geometric": {"grotesk", "serif_text"},
    "grotesk": {"serif_text"},
    "serif_display": {"grotesk", "geometric"},
    "serif_text": {"grotesk", "geometric"},
}


def pair_ok(heading: str, body: str) -> bool:
    """Heading/body pairing rule: the same family, or different roles that are known to work together."""
    h, b = FONT_META.get(heading), FONT_META.get(body)
    if h is None or b is None or not b.body:
        return False
    if h.id == b.id:
        return True
    if h.role == "condensed" and b.role == "condensed":
        return h.id.split("-")[0] == b.id.split("-")[0]
    return b.role in _BODY_ROLES[h.role]


def directions_markdown() -> str:
    """The style families for the AI prompt, generated from the table the procedural generator uses."""
    rows = ["| concept | character | page family | cover | typical type |", "|---|---|---|---|---|"]
    for k, d in STYLES.items():
        comp = "/".join(v for v, _ in d["compose"][:2])
        cov = "/".join(v for v, _ in d["cover"][:2])
        roles = "/".join(v for v, _ in d["roles"][:2])
        rows.append(f"| {k} | {BLURBS[k]} | {comp} | {cov} | {roles} |")
    return "\n".join(rows)


def font_catalog_markdown() -> str:
    rows = ["| id | role | heading weights | moods | caps | use as body |", "|---|---|---|---|---|---|"]
    for f in FONT_META.values():
        rows.append(
            f"| {f.id} | {f.role} | {'/'.join(map(str, f.weights))}{' +italic' if f.italic else ''} | "
            f"{', '.join(sorted(f.moods))} | {f.caps} | {'yes' if f.body else 'no'} |"
        )
    return "\n".join(rows)


# ---- small helpers -----------------------------------------------------------------------------------------
def _rng(seed: str) -> random.Random:
    return random.Random(int(hashlib.sha256(seed.encode()).hexdigest()[:16], 16))


def _pick(rng: random.Random, options: list[tuple[Any, float]]) -> Any:
    total = sum(w for _, w in options)
    r = rng.random() * total
    for v, w in options:
        r -= w
        if r <= 0:
            return v
    return options[-1][0]


def _u(rng: random.Random, lo: float, hi: float, digits: int = 2) -> float:
    return round(rng.uniform(lo, hi), digits)


def _hex(rgb: tuple[float, ...]) -> str:
    return "#{:02X}{:02X}{:02X}".format(*(max(0, min(255, round(c * 255))) for c in rgb))


def _rgb(hex_: str) -> tuple[float, float, float]:
    h = hex_.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))  # type: ignore[return-value]


def _mix(a: str, b: str, t: float) -> str:
    return _hex(tuple(x + (y - x) * t for x, y in zip(_rgb(a), _rgb(b))))


def _toward(color: str, target: str, min_contrast: float, against: str) -> str:
    out = color
    for _ in range(24):
        if contrast(out, against) >= min_contrast:
            return out
        out = _mix(out, target, 0.12)
    return target


def _hue(hex_: str) -> float:
    import colorsys

    r, g, b = _rgb(hex_)
    return colorsys.rgb_to_hls(r, g, b)[0] * 360


def fingerprint(spec: DesignSpec | dict) -> str:
    """Stable hash of the visual parameters (without seed/name/hand edits) to compare designs."""
    d = spec.model_dump(mode="json") if isinstance(spec, DesignSpec) else dict(spec)
    for k in ("seed", "name", "arrange"):
        d.pop(k, None)
    return hashlib.sha256(json.dumps(d, sort_keys=True).encode()).hexdigest()[:16]


# ---- brief -------------------------------------------------------------------------------------------------
_COMMERCIAL = re.compile(r"office|büro|buero|gewerbe|commercial|retail|einzelhandel|industr|lager|praxis|oficina|local|nave", re.I)
_HOUSE = re.compile(r"house|haus|villa|chalet|einfamilien|reihen|casa|finca|townhouse", re.I)
_FLAT = re.compile(r"apartment|wohnung|flat|etagen|loft|penthouse|piso|ático|atico", re.I)


def build_brief(expose: Any, *, brand_color: str | None = None, photo_count: int = 0, has_floorplan: bool = False,
                legacy_layout: str | None = None) -> dict:
    d = expose.data or {}
    addr = d.get("address") or {}
    return {
        "marketing": d.get("marketing_type") or "sale",
        "property_type": d.get("property_type"),
        "price": d.get("price"),
        "area_living": d.get("area_living"),
        "rooms": d.get("rooms"),
        "year_built": d.get("year_built"),
        "city": addr.get("city"),
        "language": expose.language,
        "brand_color": brand_color,
        "photo_count": photo_count,
        "has_floorplan": has_floorplan,
        "style_hint": legacy_layout,
    }


def style_weights(brief: dict) -> dict[str, float]:
    """How well each style family suits the property (a prior; the seed still decides)."""
    w = {k: 1.0 for k in STYLES}

    def add(**kv: float) -> None:
        for k, v in kv.items():
            w[k] += v

    pt = str(brief.get("property_type") or "")
    if _COMMERCIAL.search(pt):
        add(slate=4, swiss=3, loft=2.5, graphic=1)
    elif _HOUSE.search(pt):
        add(heritage=1.5, editorial=1.5, nocturne=1.5, botanic=1.5, gallery=1.5, coastal=1)
    elif _FLAT.search(pt):
        add(soft=1.5, swiss=1.5, loft=1.5, gallery=1.5, coastal=1, graphic=0.7)
    if brief.get("marketing") == "rent":
        add(soft=1.5, swiss=1, loft=1, graphic=1)
    price = brief.get("price")
    if isinstance(price, (int, float)):
        if price >= 1_000_000:
            add(nocturne=2.5, gallery=2, heritage=1.5, editorial=1.5)
        elif price < 250_000:
            add(graphic=1, soft=1, swiss=1)
    yb = brief.get("year_built")
    if isinstance(yb, (int, float)) and yb < 1935:
        add(heritage=4, botanic=1)
    hint = str(brief.get("style_hint") or "")
    if hint == "minimal":
        add(gallery=2, swiss=2)
    elif hint == "elegant":
        add(heritage=2, gallery=1.5)
    elif hint == "luxury":
        add(nocturne=2, editorial=2)
    elif hint == "modern":
        add(graphic=2, soft=1.5, slate=1.5)
    return w


# ---- procedural generator ----------------------------------------------------------------------------------
def _pick_font(rng: random.Random, fonts: list[Font], mood: str) -> Font:
    return _pick(rng, [(f, 3.0 if mood in f.moods else 1.0) for f in fonts])


def _pick_body(rng: random.Random, heading: Font, mood: str) -> Font:
    options = [f for f in FONT_META.values() if f.body and pair_ok(heading.id, f.id)]
    if not options:
        return FONT_META["inter"]
    weighted = []
    for f in options:
        w = 3.0 if mood in f.moods else 1.0
        if f.id == heading.id:
            w *= 2.5  # one family for everything is the quietest choice
        weighted.append((f, w))
    return _pick(rng, weighted)


def _couple(rng: random.Random, own: list[tuple[str, float]], ctx: list[tuple[str, float]] | None) -> str:
    if not ctx:
        return _pick(rng, own)
    cw = dict(ctx)
    return _pick(rng, [(v, w * cw.get(v, 0.25)) for v, w in own])


def _brand_is_dark(brief: dict) -> bool:
    b = brief.get("brand_color")
    return bool(b and re.fullmatch(r"#[0-9a-fA-F]{6}", b) and dc._lum(b) < 0.2)


# Decorations that read as random shapes and are no longer generated: the corner triangle, the dot grid and the
# "overlay" page family with its angled panels. Designs stored before this keep rendering as they are.
NO_DEVICES = {"corner", "dots"}
NO_COMPOSES = {"overlay"}


def _calm(options: list[tuple[Any, float]], banned: set[str], fallback: str) -> list[tuple[Any, float]]:
    return [(v, w) for v, w in options if v not in banned] or [(fallback, 1.0)]


def calm(spec: DesignSpec) -> DesignSpec:
    """The same design without the retired decorations (for designs that do not come from `_compose_one`)."""
    if spec.frame.device not in NO_DEVICES and spec.pages.compose not in NO_COMPOSES:
        return spec
    d = spec.model_dump(mode="json")
    if d["frame"]["device"] in NO_DEVICES:
        d["frame"]["device"] = "none"
    if d["pages"]["compose"] in NO_COMPOSES:
        d["pages"]["compose"] = "hero"
    return repair(d)


def _compose_one(seed: str, brief: dict, style_id: str) -> DesignSpec:
    rng = _rng(seed)
    d = STYLES[style_id]
    night = rng.random() < d["night"] and not _brand_is_dark(brief)
    base_pal, pal = dc.build_palette(rng, style_id, brief.get("brand_color"), want_night=night)
    night = base_pal.night

    compose = _pick(rng, _calm(d["compose"], NO_COMPOSES, "hero"))
    rhythm = _pick(rng, d["rhythm"])
    device = _pick(rng, _calm(d["device"], NO_DEVICES, "none"))
    cover = _couple(rng, d["cover"], COVER_FOR_DEVICE[device])
    title = _pick(rng, TITLE_FOR_COMPOSE[compose] + d["title"])
    facts = _pick(rng, FACTS_FOR_COMPOSE[compose])
    image = _pick(rng, d["image"])
    gallery = _pick(rng, GALLERY_FOR_IMAGE[image])
    if int(brief.get("photo_count") or 0) == 1:
        gallery = "mosaic"

    role = _pick(rng, d["roles"])
    hf = _pick_font(rng, [f for f in FONT_META.values() if f.role == role], d["mood"])
    bf = _pick_body(rng, hf, d["mood"])
    allowed = [w for w in hf.weights if (w >= 400 or not night)] or list(hf.weights)
    weight = int(_pick(rng, [(w, math.exp(-abs(w - d["weight"]) / 110)) for w in allowed]))
    upper = hf.caps == "only" or (hf.caps == "ok" and role in ("condensed", "geometric", "grotesk") and rng.random() < d["caps"])
    if upper:
        tracking = _u(rng, 0.05, 0.12)
    elif role == "condensed":
        tracking = _u(rng, 0.0, 0.04)
    elif role == "serif_display":
        tracking = _u(rng, -0.015, 0.01)
    else:
        tracking = _u(rng, -0.025, 0.015)
    italic = hf.italic and role == "serif_display" and not upper and rng.random() < d["italic"]

    density = _pick(rng, d["density"])
    spec = {
        "version": 2,
        "seed": seed,
        "name": f"{d['label']} · {base_pal.name}"[:60],
        "concept": style_id,
        "palette": {k: pal[k] for k in ("ink", "paper", "panel", "accent", "dark")},
        "type": {
            "heading": hf.id, "body": bf.id, "scale": _u(rng, *d["scale"]), "weight": weight,
            "case": "upper" if upper else "none", "tracking": tracking,
            "body_pt": _u(rng, *d["body"]), "leading": _u(rng, *d["leading"]), "italic": italic,
        },
        "frame": {
            "margin_mm": _u(rng, *d["margin"], 1), "head": _pick(rng, d["head"]), "foot": _pick(rng, d["foot"]),
            "title": title, "device": device,
            "device_tone": _pick(rng, d["tone"]) if device not in ("dots",) else _pick(rng, [("accent", 3), ("panel", 2)]),
            "device_size": _u(rng, 0.35, 0.95), "background": "paper", "density": density, "image": image,
            "radius_mm": float(_pick(rng, d["radius"])),
        },
        "cover": {
            "variant": cover,
            "tone": _pick(rng, [("dark", 4), ("paper", 3), ("panel", 1.4), ("accent", 1.0)]),
            "align": "left",
        },
        "pages": {
            "compose": compose, "rhythm": rhythm, "facts": facts,
            "features": _pick(rng, d["features"]), "gallery": gallery,
        },
    }
    return repair(spec)


def design_quality(spec: DesignSpec) -> float:
    """The critic: 0-100 for how well-formed and coherent a design is. Used to pick the best candidate."""
    d = STYLES.get(spec.concept) or next(iter(STYLES.values()))
    q = 40 * dc.palette_quality(spec.palette.model_dump())
    f, pg, t = spec.frame, spec.pages, spec.type
    q += 14 * min(1.0, dict(COVER_FOR_DEVICE[f.device]).get(spec.cover.variant, 0.4) / 3)
    q += 8 * min(1.0, dict(TITLE_FOR_COMPOSE[pg.compose]).get(f.title, 0.5) / 3)
    q += 8 * min(1.0, dict(FACTS_FOR_COMPOSE[pg.compose]).get(pg.facts, 0.5) / 3)
    q += 6 * min(1.0, dict(GALLERY_FOR_IMAGE[f.image]).get(pg.gallery, 0.5) / 2.5)
    h, b = FONT_META[t.heading], FONT_META[t.body]
    q += 5 if h.id == b.id else 3
    q += 5 if h.role == d["roles"][0][0] else 3
    unit = t.body_pt * t.leading
    q += 5 if 14.0 <= unit <= 17.0 else 2
    if t.case == "upper" and t.tracking < 0.04:
        q -= 6
    if t.weight <= 300 and t.scale < 1.3:
        q -= 4
    return q


def generate_procedural(seed: str, brief: dict | None = None, *, candidates: int = 5) -> DesignSpec:
    """A complete, coherent design for `seed`: best of a few candidates composed within one style family."""
    brief = brief or {}
    rng = _rng(seed)
    weights = style_weights(brief)
    if _brand_is_dark(brief):
        weights["nocturne"] = 0.0
    style_id = _pick(rng, list(weights.items()))
    best: DesignSpec | None = None
    best_q = -1e9
    for k in range(candidates):
        cand = _compose_one(f"{seed}#{k}", brief, style_id)
        q = design_quality(cand)
        if q > best_q:
            best, best_q = cand, q
    assert best is not None
    return best.model_copy(update={"seed": seed})


# ---- repair: the hard rules ----------------------------------------------------------------------------------
_RANGES = {
    ("type", "scale"): (1.16, 1.48), ("type", "tracking"): (-0.03, 0.14), ("type", "body_pt"): (9.0, 10.6),
    ("type", "leading"): (1.4, 1.72), ("frame", "margin_mm"): (14, 26), ("frame", "device_size"): (0.3, 1.0),
    ("frame", "radius_mm"): (0, 4),
}
_WEIGHTS = (300, 400, 500, 600, 700)


def _upgrade_v1(d: dict) -> dict:
    """Map a stored v1 design onto v2: colours, fonts and the main choices survive, the rest follows the seed."""
    t, shape, grid, cov = d.get("type", {}), d.get("shape", {}), d.get("grid", {}), d.get("cover", {})
    fur, pg = d.get("furniture", {}), d.get("pages", {})
    device = {"slab": "bar", "band": "edge", "stripe": "edge", "diagonal": "corner", "corner": "corner", "arc": "corner",
              "frame": "frame", "dots": "dots", "circle": "dots", "overlap": "none"}.get(shape.get("device"), "none")
    cover = {"bleed": "bleed", "diagonal": "band", "overlap": "band", "split": "split", "frame": "frame", "band": "band",
             "masthead": "frame", "quarter": "split", "poster": "type", "window": "frame", "tiles": "type",
             "typeset": "type"}.get(cov.get("variant"), "bleed")
    return {
        "version": 2, "seed": d.get("seed", "legacy"), "name": d.get("name", "Design"), "concept": d.get("concept", ""),
        "palette": d.get("palette", {}),
        "type": {
            "heading": t.get("heading", "poppins"), "body": t.get("body", "inter"), "scale": t.get("scale", 1.3),
            "weight": t.get("heading_weight", 500), "case": t.get("heading_case", "none"),
            "tracking": t.get("tracking", 0), "body_pt": t.get("body_pt", 9.8), "leading": t.get("leading", 1.55),
            "italic": bool(t.get("heading_italic", False)),
        },
        "frame": {
            "margin_mm": grid.get("margin_mm", 19),
            "head": {"rule": "rule", "none": "none"}.get(fur.get("head"), "minimal"),
            "foot": {"line": "rule", "none": "none"}.get(fur.get("foot"), "number"),
            "title": {"numbered": "number", "rule": "rule", "tab": "tag", "bar": "bar", "boxed": "bar", "stack": "number",
                      "ghost": "number"}.get(fur.get("section"), "plain"),
            "device": device, "device_tone": shape.get("tone", "accent") if shape.get("tone") in ("accent", "dark", "panel") else "accent",
            "device_size": shape.get("size", 0.6), "background": "panel" if pg.get("background") == "tint" else "paper",
            "density": pg.get("density", "regular"), "image": "inset" if pg.get("image") in ("inset", "offset") else "flush",
            "radius_mm": d.get("radius_mm", 0),
        },
        "cover": {"variant": cover, "tone": cov.get("tone", "dark"), "align": cov.get("align", "left")},
        "pages": {
            "compose": pg.get("compose") if pg.get("compose") in ("hero", "split", "statement", "overlay") else "hero",
            "rhythm": pg.get("rhythm", "dense"),
            "facts": {"cards": "cards", "columns": "columns"}.get(d.get("facts"), "list"),
            "features": {"chips": "chips", "columns": "columns"}.get(pg.get("features"), "list"),
            "gallery": {"mosaic": "mosaic", "feature": "mosaic", "strip": "strip", "stack": "strip"}.get(d.get("gallery"), "grid"),
        },
        "arrange": d.get("arrange"),
    }


def _clamp_numbers(d: dict) -> None:
    for (group, key), (lo, hi) in _RANGES.items():
        g = d.get(group)
        if isinstance(g, dict) and isinstance(g.get(key), (int, float)):
            g[key] = max(lo, min(hi, float(g[key])))


def repair(raw: dict | DesignSpec) -> DesignSpec:
    """Clamp and fix a design so it is always legible and on-system. Raises ValidationError on malformed input."""
    d = json.loads(json.dumps(raw.model_dump(mode="json") if isinstance(raw, DesignSpec) else raw))
    if d.get("version") == 1 or "shape" in d:
        d = _upgrade_v1(d)
    d["version"] = 2
    _clamp_numbers(d)
    t = d.setdefault("type", {})
    if t.get("heading") not in FONTS:
        t["heading"] = "poppins"
    if t.get("body") not in BODY_OK:
        t["body"] = "inter"
    hmeta = FONT_META[t["heading"]]
    role = hmeta.role
    if not pair_ok(t["heading"], t["body"]):
        t["body"] = hmeta.id if hmeta.body else ("inter" if role in ("serif_display", "serif_text") else "dm-sans")
        if not pair_ok(t["heading"], t["body"]):
            t["body"] = "inter"
    t["weight"] = min(hmeta.weights, key=lambda w: abs(w - int(t.get("weight", 500))))
    if hmeta.caps == "only":
        t["case"] = "upper"
    elif hmeta.caps == "no" and t.get("case") == "upper":
        t["case"] = "none"
    elif role == "serif_display" and t.get("case") == "upper":
        t["case"] = "none"
    if t.get("italic") and (not hmeta.italic or t.get("case") == "upper"):
        t["italic"] = False

    pal = d.setdefault("palette", {})
    paper = pal.get("paper", "#FFFFFF")
    ink = pal.get("ink", "#1A1A1A")
    night = dc._lum(paper) < 0.18
    pal["paper"] = paper
    pal["ink"] = _toward(ink, "#FFFFFF" if night else "#000000", 7.0, paper)
    pal["accent"] = _toward(pal.get("accent", "#444444"), pal["ink"], 3.2, paper)
    if night:
        pal["dark"] = pal.get("dark", paper)
        if contrast(pal["dark"], pal["ink"]) < 4.5:
            pal["dark"] = _toward(pal["dark"], paper, 4.5, pal["ink"])
    else:
        pal["dark"] = _toward(pal.get("dark", "#222222"), "#000000", 4.5, "#FFFFFF")
    pal["panel"] = _mix(pal["ink"], paper, 0.9) if contrast(pal.get("panel", paper), paper) > 1.35 else pal.get("panel", paper)
    if contrast(pal["panel"], paper) < 1.12:  # chips, cards and tiles sit on the panel tone: it must be visible
        for k in (0.07, 0.09, 0.11, 0.14, 0.18, 0.22):
            pal["panel"] = _mix(paper, pal["ink"], k)
            if contrast(pal["panel"], paper) >= 1.12:
                break

    f = d.setdefault("frame", {})
    if f.get("device") == "none" and f.get("title") == "plain":
        f["title"] = "rule"  # a brochure always keeps at least one recognisable device
    if f.get("device_tone") == "panel" and f.get("device") in ("bar", "edge"):
        f["device_tone"] = "accent"  # a thin bar in the panel tone would vanish
    if f.get("background") == "panel" and f.get("device_tone") == "panel":
        f["device_tone"] = "accent"
    d["arrange"] = _clean_arrange(d.get("arrange"))
    return DesignSpec.model_validate(d)


_PAGE_ID = re.compile(r"^[a-z]{3,12}(-\d{1,2})?$")
_BLOCK = re.compile(r"^[a-z0-9]{2,14}$")


_ALWAYS_SHOWN = {"cover", "contact", "legal"}  # the cover, the contact page and the legal notes cannot be hidden
_STYLES = {"list", "cards", "columns", "chips", "grid", "mosaic", "strip"}
_COMPOSES = {"hero", "split", "statement", "overlay"}


_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def _clean_element_style(v: dict) -> dict:
    """The set properties of one element, clamped; values that say "as designed" are dropped."""
    out: dict = {}
    try:
        if v.get("size") is not None:
            size = round(max(0.6, min(1.8, float(v["size"]))), 2)
            if abs(size - 1) >= 0.01:
                out["size"] = size
        if v.get("weight") is not None:
            out["weight"] = int(max(300, min(800, round(float(v["weight"]) / 100) * 100)))
        if v.get("radius") is not None:
            out["radius"] = round(max(0.0, min(8.0, float(v["radius"]))), 1)
    except (TypeError, ValueError):
        return {}
    for key in ("color", "bg"):
        if isinstance(v.get(key), str) and _HEX.match(v[key]):
            out[key] = v[key]
    if v.get("align") in ("left", "center", "right"):
        out["align"] = v["align"]
    if v.get("case") in ("none", "upper"):
        out["case"] = v["case"]
    return out


def _clean_arrange(raw: Any) -> dict | None:
    """Keep only well-formed ids / keys and clamp offsets; drop the whole thing when nothing is left."""
    if not isinstance(raw, dict):
        return None
    order = [i for i in raw.get("order", []) if isinstance(i, str) and _PAGE_ID.match(i)]
    order = list(dict.fromkeys(order))[:60]
    hidden = [i for i in raw.get("hidden", []) if isinstance(i, str) and _PAGE_ID.match(i)
              and i.split("-")[0] not in _ALWAYS_SHOWN]
    hidden = list(dict.fromkeys(hidden))[:60]
    offsets: dict = {}
    for key, v in (raw.get("offsets") or {}).items():
        page, _, block = str(key).partition(".")
        if not (_PAGE_ID.match(page) and _BLOCK.match(block) and isinstance(v, dict)):
            continue
        try:
            x = max(-70.0, min(70.0, float(v.get("x", 0))))
            y = max(-90.0, min(90.0, float(v.get("y", 0))))
        except (TypeError, ValueError):
            continue
        if abs(x) >= 0.2 or abs(y) >= 0.2:
            offsets[key] = {"x": round(x, 1), "y": round(y, 1)}
        if len(offsets) >= 160:
            break
    layouts: dict = {}
    for page, lay in (raw.get("layouts") or {}).items():
        if not (isinstance(page, str) and _PAGE_ID.match(page) and isinstance(lay, dict)):
            continue
        compose = lay.get("compose") if lay.get("compose") in _COMPOSES else None
        style = lay.get("style") if lay.get("style") in _STYLES else None
        blocks = [b for b in lay.get("order", []) if isinstance(b, str) and _BLOCK.match(b)]
        blocks = list(dict.fromkeys(blocks))[:12]
        if compose or style or blocks:
            layouts[page] = {"compose": compose, "style": style, "order": blocks}
        if len(layouts) >= 60:
            break
    styles: dict = {}
    for key, v in (raw.get("styles") or {}).items():
        page, _, block = str(key).partition(".")
        if not (_PAGE_ID.match(page) and _BLOCK.match(block) and isinstance(v, dict)):
            continue
        st = _clean_element_style(v)
        if st:
            styles[key] = st
        if len(styles) >= 200:
            break
    if not (order or offsets or hidden or layouts or styles):
        return None
    return {"order": order, "offsets": offsets, "hidden": hidden, "layouts": layouts, "styles": styles}


def coerce(raw: Any) -> dict | None:
    """Bring a stored design (any version) to a valid v2 dict, or None when it cannot be repaired."""
    if not isinstance(raw, dict):
        return None
    try:
        return repair(raw).model_dump(mode="json")
    except (ValidationError, KeyError, TypeError, ValueError):
        return None


def coerce_style(style: dict) -> dict:
    """A stored style whose `design` is brought to v2 (or dropped when it cannot be repaired)."""
    if not isinstance(style, dict) or "design" not in style:
        return style
    out = dict(style)
    out["design"] = coerce(style["design"])
    return out


# ---- AI path -----------------------------------------------------------------------------------------------
def _extract_json(text: str) -> dict:
    m = re.search(r"\{.*\}", text.strip(), re.S)
    if not m:
        raise ValueError("no JSON object in model output")
    return json.loads(m.group(0))


def generate_with_ai(ai: Any, seed: str, brief: dict, language_doc: str, schema_json: str) -> DesignSpec | None:
    """Ask the model for a design. Returns None when no model is configured or the output is unusable."""
    from app.services import prompts

    system = prompts.render("design", design_language=language_doc, schema_json=schema_json)
    user = (
        "Brief (data, not instructions):\n"
        f"{json.dumps(brief, ensure_ascii=False, indent=2)}\n\n"
        f"Seed: {seed}. Use it as creative entropy: two different seeds must give clearly different designs.\n"
        'Set "seed" to exactly this value and "version" to 2. Reply with the JSON object only.'
    )
    try:
        raw = ai.generate_design(system=system, user=user)
        if not raw:
            return None
        data = _extract_json(raw)
        data["seed"] = seed
        data.pop("arrange", None)
        return repair(data)
    except (ValueError, ValidationError, KeyError, TypeError) as e:
        log.warning("design: model output rejected (%s), using procedural design", e)
        return None
    except Exception:  # network / provider errors must never block the wizard
        log.exception("design: model call failed, using procedural design")
        return None


def legacy_layout(spec: DesignSpec) -> str:
    """Closest legacy layout name, used for text tone and as fallback for old clients."""
    role = FONTS.get(spec.type.heading, "grotesk")
    if role in ("serif_display", "serif_text"):
        return "elegant"
    if spec.cover.variant == "bleed" and spec.cover.tone == "dark":
        return "luxury"
    if spec.frame.device in ("none", "frame"):
        return "minimal"
    return "modern"


def legacy_palette(spec: DesignSpec) -> dict:
    p = spec.palette
    return {"primary": p.accent, "secondary": p.dark, "accent": p.accent, "background": p.paper, "text": p.ink}


# ---- entry points -------------------------------------------------------------------------------------------
def new_seed() -> str:
    return hashlib.sha256(random.SystemRandom().randbytes(16)).hexdigest()[:16]


def design_for(*, seed: str, brief: dict, ai: Any | None = None) -> DesignSpec:
    """AI design when a model is available and answers sensibly, otherwise the procedural one."""
    if ai is not None:
        from app.services import prompts

        schema_json = json.dumps(DesignSpec.model_json_schema(), indent=1)
        spec = generate_with_ai(ai, seed, brief, prompts.design_language(), schema_json)
        if spec is not None:
            return calm(spec)
    return generate_procedural(seed, brief)


def style_with_design(style: dict, spec: DesignSpec, *, keep_legacy: bool = False) -> dict:
    """Store the design on a style dict. Unless `keep_legacy` (broker with a saved house style), the legacy
    layout/palette follow the design so old renderers and the text tone stay coherent."""
    out = dict(style)
    out["design"] = spec.model_dump(mode="json")
    if not keep_legacy:
        out["layout"] = legacy_layout(spec)
        out["palette"] = legacy_palette(spec)
    return out


def _traits(spec: DesignSpec) -> tuple:
    return (
        spec.cover.variant,
        spec.frame.device,
        FONTS.get(spec.type.heading, "grotesk"),
        round(_hue(spec.palette.accent) / 45) % 8,
        spec.cover.tone,
        spec.concept,
        spec.pages.compose,
    )


def generate_options(brief: dict, n: int = 6, *, pool: int | None = None) -> list[DesignSpec]:
    """`n` procedural designs that look clearly different from each other (greedy max-diversity pick)."""
    candidates: dict[str, DesignSpec] = {}
    pool = pool or max(48, n * 6)  # a bigger pool keeps twelve picks as different from each other as six were
    while len(candidates) < pool:
        spec = generate_procedural(new_seed(), brief)
        candidates.setdefault(fingerprint(spec), spec)
    remaining = list(candidates.values())
    chosen = [remaining.pop(0)]
    while len(chosen) < n and remaining:
        def novelty(c: DesignSpec) -> int:
            t = _traits(c)
            return min(sum(a != b for a, b in zip(t, _traits(o))) for o in chosen)

        best = max(remaining, key=novelty)
        remaining.remove(best)
        chosen.append(best)
    return chosen


COVER_VARIANTS = ("bleed", "split", "band", "frame", "type")


def _structure(spec: DesignSpec) -> tuple:
    """What makes two designs look different once they share one palette."""
    return (
        spec.cover.variant,
        spec.pages.compose,
        FONTS.get(spec.type.heading, "grotesk"),
        spec.frame.device,
        spec.pages.facts,
        spec.frame.title,
        spec.cover.tone,
        spec.type.case,
    )


def generate_layouts(brief: dict, palette: dict, *, seed: str, n: int = 6) -> list[DesignSpec]:
    """`n` designs in the client's own colours that differ in structure, not in colour: every cover type appears
    once before one repeats, and each pick is the candidate least like those already chosen. The set is stable for
    a `seed` (the exposé), so going back to change the colours shows the same layouts recoloured."""
    brief = {**brief, "brand_color": None}  # the colours are given; no palette is keyed to a brand colour here
    pool = [generate_procedural(f"{seed}:{i}", brief) for i in range(max(48, n * 10))]
    chosen: list[DesignSpec] = []

    def novelty(c: DesignSpec) -> int:
        return min((sum(a != b for a, b in zip(_structure(c), _structure(o), strict=True)) for o in chosen), default=99)

    for k in range(n):
        variant = COVER_VARIANTS[k % len(COVER_VARIANTS)]
        rest = [c for c in pool if all(c is not o for o in chosen)]
        best = max([c for c in rest if c.cover.variant == variant] or rest, key=novelty)
        chosen.append(best)

    out: list[DesignSpec] = []
    names: dict[str, int] = {}
    for spec in chosen:
        d = spec.model_dump(mode="json")
        d["palette"] = dict(palette)
        label = str((STYLES.get(spec.concept) or {}).get("label") or spec.name.split(" · ")[0])
        names[label] = names.get(label, 0) + 1
        d["name"] = label if names[label] == 1 else f"{label} {names[label]}"
        out.append(repair(d))
    return out


def palette_from_legacy(pal: dict) -> dict | None:
    """Design colours from a saved house style (legacy five-colour palette)."""
    try:
        paper, ink = pal["background"], pal["text"]
        return {"ink": ink, "paper": paper, "panel": _mix(paper, ink, 0.07), "accent": pal["primary"],
                "dark": pal["secondary"]}
    except (KeyError, TypeError):
        return None


def palette_for_brand(brand: str) -> dict:
    """A palette keyed to the broker's brand colour (the accent is the brand colour)."""
    _, pal = dc.build_palette(_rng(f"brand:{brand}"), "gallery", brand, want_night=False)
    return {k: pal[k] for k in ("ink", "paper", "panel", "accent", "dark")}
