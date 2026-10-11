"""Generated brochure designs.

Every exposé gets its own parametric design (`DesignSpec`), not a pick from a preset list:

1. **AI path** (when an AI key is configured): the model receives the design language
   (`prompts/brochure.md`, derived from the example brochures), a brief about the property and the output
   schema, and composes a new design.
2. **Procedural path** (always available, deterministic per seed): a seeded generator that samples every
   parameter from continuous ranges and weighted option sets; moods are only *priors* (they bias the
   sampling, they are not templates).

Both paths go through `repair()`, which enforces the hard rules of the design language (contrast, minimum
text size, catalog fonts, one shape device) so a generated design can never be unreadable.
"""
from __future__ import annotations

import colorsys
import hashlib
import json
import logging
import math
import random
import re
from typing import Any

from pydantic import ValidationError

from app.schemas import DesignSpec

log = logging.getLogger("design")

# ---- font catalog (see design_fonts.py; ids must match apps/web/lib/expose/font-catalog.ts) ----------------
from app.services.design_fonts import FONT_META, Font  # noqa: E402

FONTS: dict[str, str] = {f.id: f.role for f in FONT_META.values()}  # id -> role
BODY_OK = {f.id for f in FONT_META.values() if f.body}
HEADING_WEIGHTS = {r: [400] for r in ("condensed", "geometric", "grotesk", "serif_display", "serif_text")}

# Which body roles may follow a heading role. Two different faces of the same role clash, so the same role is
# only allowed as the very same family.
_BODY_ROLES = {
    "condensed": {"grotesk", "geometric", "serif_text"},
    "geometric": {"grotesk", "serif_text"},
    "grotesk": {"serif_text"},
    "serif_display": {"grotesk", "geometric"},
    "serif_text": {"grotesk", "geometric"},
}


def pair_ok(heading: str, body: str) -> bool:
    """Heading/body pairing rule: same family, or different roles that are known to work together."""
    h, b = FONT_META.get(heading), FONT_META.get(body)
    if h is None or b is None or not b.body:
        return False
    if h.id == b.id:
        return True
    if h.role == "condensed" and b.role == "condensed":
        return h.id.split("-")[0] == b.id.split("-")[0]  # fira-condensed + fira... only within one family
    return b.role in _BODY_ROLES[h.role]


def directions_markdown() -> str:
    """The design directions for the prompt, generated from the same table the procedural generator uses."""
    from app.services.design_directions import BLURBS, DIRECTIONS

    rows = ["| concept | character | typical page family / rhythm | typical type |", "|---|---|---|---|"]
    for k, d in DIRECTIONS.items():
        comp = "/".join(v for v, _ in d["compose"][:2])
        rhy = "/".join(v for v, _ in d["rhythm"][:2])
        roles = "/".join(v for v, _ in d["roles"][:2])
        rows.append(f"| {k} | {BLURBS[k]} | {comp}; {rhy} | {roles} |")
    return "\n".join(rows)


def font_catalog_markdown() -> str:
    """Compact table of the catalog for the design prompt (generated, so it can never drift from the code)."""
    rows = ["| id | role | heading weights | moods | caps | use as body |", "|---|---|---|---|---|---|"]
    for f in FONT_META.values():
        rows.append(
            f"| {f.id} | {f.role} | {'/'.join(map(str, f.weights))}{' +italic' if f.italic else ''} | "
            f"{', '.join(sorted(f.moods))} | {f.caps} | {'yes' if f.body else 'no'} |"
        )
    return "\n".join(rows)


MOODS = ("corporate", "editorial", "quiet", "classic", "bold", "airy", "graphic", "heritage")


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


def _hex(rgb: tuple[float, float, float]) -> str:
    return "#{:02X}{:02X}{:02X}".format(*(max(0, min(255, round(c * 255))) for c in rgb))


def _rgb(hex_: str) -> tuple[float, float, float]:
    h = hex_.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))  # type: ignore[return-value]


def _hls(h: float, l: float, s: float) -> str:
    return _hex(colorsys.hls_to_rgb((h % 360) / 360, max(0, min(1, l)), max(0, min(1, s))))


def _hue(hex_: str) -> float:
    r, g, b = _rgb(hex_)
    return colorsys.rgb_to_hls(r, g, b)[0] * 360


def _mix(a: str, b: str, t: float) -> str:
    ra, rb = _rgb(a), _rgb(b)
    return _hex(tuple(x + (y - x) * t for x, y in zip(ra, rb)))  # type: ignore[arg-type]


def _lum(hex_: str) -> float:
    def ch(c: float) -> float:
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (ch(c) for c in _rgb(hex_))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a: str, b: str) -> float:
    la, lb = _lum(a), _lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def _toward(color: str, target: str, min_contrast: float, against: str) -> str:
    """Move `color` toward `target` until it reaches `min_contrast` against `against`."""
    out = color
    for _ in range(24):
        if contrast(out, against) >= min_contrast:
            return out
        out = _mix(out, target, 0.12)
    return target


def fingerprint(spec: DesignSpec | dict) -> str:
    """Stable hash of the visual parameters (without seed/name) to compare designs."""
    d = spec.model_dump(mode="json") if isinstance(spec, DesignSpec) else dict(spec)
    d.pop("seed", None)
    d.pop("name", None)
    return hashlib.sha256(json.dumps(d, sort_keys=True).encode()).hexdigest()[:16]


# ---- brief -------------------------------------------------------------------------------------------------
_COMMERCIAL = re.compile(r"office|büro|buero|gewerbe|commercial|retail|einzelhandel|industr|lager|praxis|oficina|local|nave", re.I)
_HOUSE = re.compile(r"house|haus|villa|chalet|einfamilien|reihen|casa|finca|townhouse", re.I)
_FLAT = re.compile(r"apartment|wohnung|flat|etagen|loft|penthouse|piso|ático|atico", re.I)
LEGACY_HINT = {"minimal": "quiet", "elegant": "classic", "luxury": "editorial", "modern": "bold"}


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


def mood_weights(brief: dict) -> dict[str, float]:
    w = {m: 1.0 for m in MOODS}
    pt = str(brief.get("property_type") or "")
    if _COMMERCIAL.search(pt):
        w["corporate"] += 3.5
    elif _HOUSE.search(pt):
        w["editorial"] += 2.0
        w["classic"] += 1.2
    elif _FLAT.search(pt):
        w["quiet"] += 1.5
        w["editorial"] += 1.0
        w["bold"] += 0.5
    if brief.get("marketing") == "rent":
        w["quiet"] += 1.5
        w["bold"] += 1.0
    price = brief.get("price")
    if isinstance(price, (int, float)):
        if price >= 1_000_000:
            w["editorial"] += 2.0
            w["classic"] += 1.0
        elif price < 250_000:
            w["bold"] += 1.0
            w["quiet"] += 1.0
    yb = brief.get("year_built")
    if isinstance(yb, (int, float)) and yb < 1935:
        w["heritage"] += 3.0
        w["classic"] += 1.0
    if brief.get("marketing") == "rent" or _FLAT.search(pt):
        w["airy"] += 1.2
        w["graphic"] += 1.0
    if _COMMERCIAL.search(pt):
        w["graphic"] += 1.0
    hint = LEGACY_HINT.get(str(brief.get("style_hint") or ""))
    if hint:
        w[hint] += 2.0
    return w


# ---- procedural generator ----------------------------------------------------------------------------------
_WEIGHT_TARGET = {"quiet": 350, "airy": 330, "classic": 430, "heritage": 450, "corporate": 500, "editorial": 480,
                  "bold": 650, "graphic": 680}


def _pick_font(rng: random.Random, fonts: list[Font], mood: str) -> Font:
    """Weighted pick: fonts that list the mood are three times as likely."""
    return _pick(rng, [(f, 3.0 if mood in f.moods else 1.0) for f in fonts])


def _pick_body(rng: random.Random, heading: Font, mood: str) -> Font:
    options = [f for f in FONT_META.values() if f.body and pair_ok(heading.id, f.id)]
    if not options:
        return FONT_META["inter"]
    weighted = []
    for f in options:
        w = 3.0 if mood in f.moods else 1.0
        if f.id == heading.id:
            w *= 2.5  # one family for everything is the quietest, most coherent choice
        weighted.append((f, w))
    return _pick(rng, weighted)


def _pick_weight(rng: random.Random, font: Font, mood: str, night: bool) -> int:
    target = _WEIGHT_TARGET[mood]
    allowed = [w for w in font.weights if (w >= 400 or not night)]  # hairlines vanish on dark pages
    allowed = allowed or list(font.weights)
    return int(_pick(rng, [(w, math.exp(-abs(w - target) / 110)) for w in allowed]))


# ---- procedural generator: direction -> coupled decisions -> best of N by the critic ---------------------
from app.services import design_color as dc  # noqa: E402
from app.services.design_directions import (  # noqa: E402
    COVER_FOR_DEVICE,
    DIRECTIONS,
    FACTS_FOR_COMPOSE,
    GALLERY_FOR_IMAGE,
    SECTION_FOR_COMPOSE,
)


def direction_weights(brief: dict) -> dict[str, float]:
    """How well each design direction suits the property (a prior; the seed still decides)."""
    w = {k: 1.0 for k in DIRECTIONS}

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


def _couple(rng: random.Random, own: list[tuple[str, float]], ctx: list[tuple[str, float]] | None) -> str:
    """Pick from the direction's own options, weighted by how well each fits the decision it must agree with."""
    if not ctx:
        return _pick(rng, own)
    cw = dict(ctx)
    weighted = [(v, w * cw.get(v, 0.25)) for v, w in own]
    return _pick(rng, weighted)


def _brand_is_dark(brief: dict) -> bool:
    b = brief.get("brand_color")
    return bool(b and re.fullmatch(r"#[0-9a-fA-F]{6}", b) and dc._lum(b) < 0.2)


def _compose_one(seed: str, brief: dict, dir_id: str) -> DesignSpec:
    rng = _rng(seed)
    d = DIRECTIONS[dir_id]
    # a dark brand colour would not read as an accent on a dark page: keep the page light and the brand intact
    night = rng.random() < d["night"] and not _brand_is_dark(brief)
    base_pal, pal = dc.build_palette(rng, dir_id, brief.get("brand_color"), want_night=night)
    night = base_pal.night

    compose = _pick(rng, d["compose"])
    rhythm = _pick(rng, d["rhythm"])
    device = _pick(rng, d["device"])
    cover = _couple(rng, d["cover"], COVER_FOR_DEVICE[device])
    section = _pick(rng, SECTION_FOR_COMPOSE[compose])
    facts = _pick(rng, FACTS_FOR_COMPOSE[compose])
    image = _pick(rng, d["image"])
    gallery = _pick(rng, GALLERY_FOR_IMAGE[image])
    if int(brief.get("photo_count") or 0) == 1:
        gallery = "feature"

    # type: a face that suits the direction, a body face that may follow it, and weight/case/italics
    role = _pick(rng, d["roles"])
    hf = _pick_font(rng, [f for f in FONT_META.values() if f.role == role], d["mood"])
    bf = _pick_body(rng, hf, d["mood"])
    target = d["weight"]
    allowed = [w for w in hf.weights if (w >= 400 or not night)] or list(hf.weights)
    weight = int(_pick(rng, [(w, math.exp(-abs(w - target) / 110)) for w in allowed]))
    upper = hf.caps == "only" or (
        hf.caps == "ok" and role in ("condensed", "geometric", "grotesk") and rng.random() < d["caps"]
    )
    if upper:
        tracking = _u(rng, 0.05, 0.14)
    elif role == "condensed":
        tracking = _u(rng, 0.0, 0.04)
    elif role == "serif_display":
        tracking = _u(rng, -0.015, 0.01)
    else:
        tracking = _u(rng, -0.025, 0.015)
    italic = hf.italic and role == "serif_display" and not upper and rng.random() < d["italic"]
    oldstyle = (hf.onum or bf.onum) and rng.random() < d["oldstyle"]
    dropcap = role in ("serif_display", "serif_text") and rng.random() < d["dropcap"]

    density = _pick(rng, d["density"])
    shape_tone = _pick(rng, [("dark", 3), ("panel", 3), ("accent", 1.6)]) if device not in ("dots", "arc", "circle") else \
        _pick(rng, [("panel", 3), ("accent", 2)])
    spec = {
        "version": 1,
        "seed": seed,
        "name": f"{d['label']} · {base_pal.name}"[:60],
        "concept": dir_id,
        "palette": {k: pal[k] for k in ("ink", "paper", "panel", "accent", "dark")},
        "type": {
            "heading": hf.id, "body": bf.id,
            "scale": _u(rng, *d["scale"]), "heading_weight": weight,
            "heading_case": "upper" if upper else "none", "tracking": tracking,
            "body_pt": _u(rng, *d["body"]), "leading": _u(rng, *d["leading"]),
            "heading_italic": italic, "numerals": "oldstyle" if oldstyle else "lining", "drop_cap": dropcap,
        },
        "shape": {"device": device, "angle": _u(rng, *d["angle"], 1), "size": _u(rng, *d["size"]), "tone": shape_tone},
        "grid": {
            "margin_mm": _u(rng, *d["margin"], 1) + (2 if density == "airy" else 0),
            "columns": _pick(rng, [(1, 3), (2, 2)]), "gutter_mm": _u(rng, 4.5, 7.5, 1),
        },
        "cover": {
            "variant": cover,
            "align": "center" if (cover in ("frame", "window") and rng.random() < 0.5) else "left",
            "tone": _pick(rng, [("dark", 4), ("paper", 3), ("panel", 1.6), ("accent", 1.0)]),
            "photo_ratio": _u(rng, 0.58, 0.88),
        },
        "furniture": {"head": _pick(rng, d["head"]), "foot": _pick(rng, d["foot"]), "section": section},
        "facts": facts,
        "gallery": gallery,
        "radius_mm": float(_pick(rng, d["radius"])),
        "pages": {
            "compose": compose, "rhythm": rhythm,
            "band": _pick(rng, d["band"]), "background": _pick(rng, d["background"]),
            "text": _pick(rng, d["text"]), "features": _pick(rng, d["features"]),
            "contact": _pick(rng, d["contact"]), "rule": _pick(rng, d["rule"]),
            "image": image, "density": density,
        },
    }
    return repair(spec)


def design_quality(spec: DesignSpec) -> float:
    """The critic: 0-100 for how well-formed and coherent a design is. Used to pick the best candidate."""
    d = DIRECTIONS.get(spec.concept) or next(iter(DIRECTIONS.values()))
    pal = spec.palette.model_dump()
    q = 40 * dc.palette_quality(pal)
    pg = spec.pages
    # decisions that must agree
    q += 15 * min(1.0, dict(COVER_FOR_DEVICE[spec.shape.device]).get(spec.cover.variant, 0.4) / 3)
    q += 10 * min(1.0, dict(SECTION_FOR_COMPOSE.get(pg.compose, [])).get(spec.furniture.section, 0.5) / 3)
    q += 8 * min(1.0, dict(FACTS_FOR_COMPOSE.get(pg.compose, [])).get(spec.facts, 0.5) / 3)
    q += 6 * min(1.0, dict(GALLERY_FOR_IMAGE[pg.image]).get(spec.gallery, 0.5) / 2.5)
    # type
    h, b = FONT_META[spec.type.heading], FONT_META[spec.type.body]
    q += 5 if h.id == b.id else 3
    q += 5 if h.role == d["roles"][0][0] else 3
    unit = spec.type.body_pt * spec.type.leading
    q += 5 if 14.0 <= unit <= 17.0 else 2
    if spec.type.heading_case == "upper" and spec.type.tracking < 0.04:
        q -= 6  # capitals need air
    if spec.type.heading_weight <= 300 and spec.type.scale < 1.3:
        q -= 4  # hairlines at a small size
    # a device that fights the page family
    if spec.shape.device in ("diagonal", "overlap", "circle") and pg.band == "photo":
        q -= 5
    return q


def generate_procedural(seed: str, brief: dict | None = None, *, candidates: int = 5) -> DesignSpec:
    """A complete, coherent design for `seed`: best of a few candidates composed within one direction."""
    brief = brief or {}
    rng = _rng(seed)
    weights = direction_weights(brief)
    if _brand_is_dark(brief):
        weights["nocturne"] = 0.0
    dir_id = _pick(rng, list(weights.items()))
    best: DesignSpec | None = None
    best_q = -1e9
    for k in range(candidates):
        cand = _compose_one(f"{seed}#{k}", brief, dir_id)
        q = design_quality(cand)
        if q > best_q:
            best, best_q = cand, q
    assert best is not None
    return best.model_copy(update={"seed": seed})


# ---- repair: the hard rules of the design language ------------------------------------------------------
_RANGES = {
    ("type", "scale"): (1.12, 1.5), ("type", "tracking"): (-0.03, 0.14), ("type", "body_pt"): (9.0, 10.5),
    ("type", "leading"): (1.35, 1.75), ("shape", "angle"): (10, 42), ("shape", "size"): (0.15, 0.45),
    ("grid", "margin_mm"): (12, 22), ("grid", "gutter_mm"): (3, 8), ("cover", "photo_ratio"): (0.5, 0.9),
}


def _clamp_numbers(d: dict) -> None:
    """Snap numeric fields into their allowed range so a slightly-off model answer is repaired, not rejected."""
    for (group, key), (lo, hi) in _RANGES.items():
        g = d.get(group)
        if isinstance(g, dict) and isinstance(g.get(key), (int, float)):
            g[key] = max(lo, min(hi, float(g[key])))
    if isinstance(d.get("radius_mm"), (int, float)):
        d["radius_mm"] = max(0.0, min(4.0, float(d["radius_mm"])))
    t = d.get("type")
    if isinstance(t, dict) and isinstance(t.get("heading_weight"), (int, float)):
        t["heading_weight"] = min((300, 400, 500, 600, 700), key=lambda w: abs(w - t["heading_weight"]))
    g = d.get("grid")
    if isinstance(g, dict) and isinstance(g.get("columns"), (int, float)):
        g["columns"] = 2 if g["columns"] >= 2 else 1


def repair(raw: dict | DesignSpec) -> DesignSpec:
    """Clamp and fix a design so it is always legible and on-system. Raises ValidationError on malformed input."""
    d = json.loads(json.dumps(raw.model_dump(mode="json") if isinstance(raw, DesignSpec) else raw))
    _clamp_numbers(d)
    t = d.get("type", {})
    # fonts must exist in the catalog; keep roles sensible
    if t.get("heading") not in FONTS:
        t["heading"] = "poppins"
    if t.get("body") not in BODY_OK:
        t["body"] = "inter"
    if FONTS[t["body"]] in ("serif_display",):
        t["body"] = "inter"
    hmeta = FONT_META[t["heading"]]
    role = hmeta.role
    if not pair_ok(t["heading"], t["body"]):  # a pairing that clashes: fall back to the closest allowed body face
        t["body"] = hmeta.id if hmeta.body else ("inter" if role in ("serif_display", "serif_text") else "dm-sans")
        if not pair_ok(t["heading"], t["body"]):
            t["body"] = "inter"
    # weight must be one the face really has, capitals only where the face supports them, italics only if it exists
    t["heading_weight"] = min(hmeta.weights, key=lambda w: abs(w - int(t.get("heading_weight", 500))))
    if hmeta.caps == "only":
        t["heading_case"] = "upper"
    elif hmeta.caps == "no" and t.get("heading_case") == "upper":
        t["heading_case"] = "none"
    elif role == "serif_display" and t.get("heading_case") == "upper":
        t["heading_case"] = "none"  # tracked caps on display serifs read as costume
    if t.get("heading_italic") and not hmeta.italic:
        t["heading_italic"] = False
    if t.get("heading_case") == "upper":
        t["heading_italic"] = False
    t["body_pt"] = max(9.0, min(10.5, float(t.get("body_pt", 9.5))))
    d["type"] = t

    pal = d.get("palette", {})
    paper = pal.get("paper", "#FFFFFF")
    ink = pal.get("ink", "#1A1A1A")
    night = _lum(paper) < 0.18  # dark page: ink must be light, text on dark panels is light too
    pal["ink"] = _toward(ink, "#FFFFFF" if night else "#000000", 7.0, paper)
    pal["accent"] = _toward(pal.get("accent", "#444444"), pal["ink"], 3.2, paper)
    if night:
        pal["dark"] = pal.get("dark", paper)
        if contrast(pal["dark"], pal["ink"]) < 4.5:  # light text on the dark panel must stay readable
            pal["dark"] = _toward(pal["dark"], paper, 4.5, pal["ink"])
    else:
        pal["dark"] = _toward(pal.get("dark", "#222222"), "#000000", 4.5, "#FFFFFF")
    pal["panel"] = _mix(pal["ink"], paper, 0.9) if contrast(pal.get("panel", paper), paper) > 1.35 else pal.get("panel", paper)
    if contrast(pal["panel"], paper) < 1.12:  # chips, cards and tiles sit on the panel tone: it must be visible
        for k in (0.07, 0.09, 0.11, 0.14, 0.18, 0.22):
            pal["panel"] = _mix(paper, pal["ink"], k)
            if contrast(pal["panel"], paper) >= 1.12:
                break
    d["palette"] = pal

    furniture = d.get("furniture", {})
    shape = d.get("shape", {})
    if shape.get("device") == "none" and furniture.get("section") == "plain":
        furniture["section"] = "rule"  # a brochure always keeps at least one recognisable device
    pages = d.get("pages")
    if isinstance(pages, dict) and pages.get("band") == "photo" and shape.get("device") in ("diagonal", "overlap", "circle"):
        pages["band"] = "tint"  # a photo band would collide with a top-right device
    if isinstance(pages, dict) and pages.get("compose", "classic") != "classic":
        pages["band"] = "none"  # studio pages compose their own header; a band on only some pages looks broken
    d["furniture"] = furniture
    d["arrange"] = _clean_arrange(d.get("arrange"))
    return DesignSpec.model_validate(d)


_PAGE_ID = re.compile(r"^[a-z]{3,12}(-\d{1,2})?$")
_BLOCKS = {"title", "lead", "body", "price", "stats", "list", "quote", "place"}


def _clean_arrange(raw) -> dict | None:
    """Keep only well-formed page ids / block keys and clamp offsets; drop the whole thing when nothing is left."""
    if not isinstance(raw, dict):
        return None
    order = [i for i in raw.get("order", []) if isinstance(i, str) and _PAGE_ID.match(i)]
    order = list(dict.fromkeys(order))[:60]
    offsets: dict = {}
    for key, v in (raw.get("offsets") or {}).items():
        page, _, block = str(key).partition(".")
        if not (_PAGE_ID.match(page) and block in _BLOCKS and isinstance(v, dict)):
            continue
        try:
            x = max(-70.0, min(70.0, float(v.get("x", 0))))
            y = max(-90.0, min(90.0, float(v.get("y", 0))))
        except (TypeError, ValueError):
            continue
        if abs(x) >= 0.2 or abs(y) >= 0.2:
            offsets[key] = {"x": round(x, 1), "y": round(y, 1)}
        if len(offsets) >= 120:
            break
    return {"order": order, "offsets": offsets} if (order or offsets) else None


# ---- AI path -----------------------------------------------------------------------------------------------
def _extract_json(text: str) -> dict:
    text = text.strip()
    m = re.search(r"\{.*\}", text, re.S)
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
        'Set "seed" to exactly this value. Reply with the JSON object only.'
    )
    try:
        raw = ai.generate_design(system=system, user=user)
        if not raw:
            return None
        data = _extract_json(raw)
        data["seed"] = seed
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
    if spec.cover.variant in ("overlap", "bleed") and spec.cover.tone == "dark":
        return "luxury"
    if spec.shape.device in ("none", "frame"):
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
            return spec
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
        spec.shape.device,
        FONTS.get(spec.type.heading, "grotesk"),
        round(_hue(spec.palette.accent) / 45) % 8,  # hue bucket
        spec.cover.tone,
        spec.concept,
    )


def generate_options(brief: dict, n: int = 6, *, pool: int = 48) -> list[DesignSpec]:
    """`n` procedural designs that look clearly different from each other (greedy max-diversity pick)."""
    candidates: dict[str, DesignSpec] = {}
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

