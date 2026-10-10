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
# Per mood: priors for each decision. Weights, not templates: every continuous parameter is sampled.
_PRIORS: dict[str, dict[str, Any]] = {
    "corporate": dict(
        device=[("diagonal", 6), ("corner", 2), ("band", 1.5), ("stripe", 1.2), ("frame", 0.5)],
        cover=[("diagonal", 5), ("bleed", 2.5), ("band", 1.5), ("split", 1), ("quarter", 1)],
        head=[("caps", 4), ("rule", 2), ("minimal", 1)],
        foot=[("number", 3), ("line", 2)],
        section=[("numbered", 5), ("rule", 2), ("tab", 1.5), ("plain", 0.5)],
        facts=[("table", 5), ("columns", 2), ("sidebar", 2), ("ledger", 1), ("cards", 1)],
        gallery=[("grid", 4), ("feature", 3), ("mosaic", 1.5), ("stagger", 1)],
        heading_roles=[("condensed", 6), ("grotesk", 2), ("geometric", 1.5)],
        hue=(185, 235), sat=(0.10, 0.28), accent_l=(0.34, 0.46), ink_l=(0.18, 0.25),
        paper=[("white", 5), ("tint", 1.5)], radius=[(0, 8), (1, 1.5)], dark=0.04,
        band=[("none", 3), ("color", 2.5), ("photo", 2), ("tint", 1)],
        background=[("paper", 6), ("tint", 1), ("alternate", 1)],
        text=[("plain", 3), ("lead", 3), ("sidebar", 2), ("quote", 0.5)],
        features=[("list", 3), ("columns", 3), ("numbered", 2), ("chips", 1)],
        contact=[("panel", 3), ("split", 3), ("minimal", 1.5)],
        rule=[("hairline", 4), ("thick", 3), ("none", 0.5)],
        image=[("flush", 5), ("inset", 1.5), ("offset", 1)],
        density=[("regular", 4), ("tight", 2), ("airy", 1)],
    ),
    "editorial": dict(
        device=[("overlap", 6), ("band", 2.5), ("circle", 1.5), ("none", 1.5), ("corner", 1)],
        cover=[("overlap", 5), ("split", 3), ("masthead", 2.5), ("bleed", 2), ("quarter", 2.5), ("poster", 1.5)],
        head=[("minimal", 3), ("none", 2), ("caps", 2)],
        foot=[("number", 4), ("none", 1.5)],
        section=[("ghost", 6), ("numbered", 2), ("stack", 2), ("plain", 1)],
        facts=[("cards", 4), ("columns", 3), ("ledger", 2.5), ("sidebar", 1.5), ("table", 1)],
        gallery=[("stagger", 6), ("mosaic", 3), ("feature", 2), ("strip", 1), ("grid", 1)],
        heading_roles=[("condensed", 4), ("geometric", 3), ("grotesk", 2), ("serif_display", 1.5)],
        hue=(90, 170), sat=(0.08, 0.24), accent_l=(0.30, 0.42), ink_l=(0.16, 0.24),
        paper=[("white", 4), ("tint", 2)], radius=[(0, 8), (2, 1)], dark=0.16,
        band=[("photo", 3), ("none", 3), ("tint", 1.5), ("color", 1)],
        background=[("paper", 4), ("tint", 2), ("alternate", 2)],
        text=[("lead", 4), ("quote", 3), ("plain", 1.5), ("sidebar", 1.5)],
        features=[("chips", 3), ("columns", 3), ("list", 1.5), ("numbered", 1)],
        contact=[("panel", 4), ("split", 2), ("minimal", 1)],
        rule=[("thick", 3), ("hairline", 2.5), ("none", 1.5)],
        image=[("offset", 3), ("flush", 3), ("inset", 2)],
        density=[("airy", 3), ("regular", 4), ("tight", 0.5)],
    ),
    "quiet": dict(
        device=[("none", 3), ("frame", 3), ("corner", 3), ("stripe", 2), ("band", 1.5), ("circle", 1)],
        cover=[("masthead", 5), ("frame", 3), ("band", 2.5), ("split", 1.5), ("quarter", 1.5)],
        head=[("minimal", 4), ("rule", 2), ("none", 1.5)],
        foot=[("number", 3), ("none", 3), ("line", 1)],
        section=[("numbered", 5), ("plain", 2), ("rule", 2), ("tab", 1)],
        facts=[("columns", 4), ("table", 3), ("ledger", 2), ("cards", 1.5)],
        gallery=[("feature", 4), ("grid", 3), ("strip", 2), ("stagger", 2), ("mosaic", 1)],
        heading_roles=[("geometric", 6), ("grotesk", 3), ("serif_display", 1)],
        hue=(20, 55), sat=(0.06, 0.20), accent_l=(0.36, 0.48), ink_l=(0.15, 0.22),
        paper=[("tint", 5), ("white", 2)], radius=[(0, 5), (2, 2), (4, 1)], dark=0.05,
        band=[("none", 6), ("tint", 2), ("photo", 1)],
        background=[("paper", 6), ("tint", 1.5)],
        text=[("plain", 4), ("lead", 3), ("sidebar", 1.5)],
        features=[("list", 3), ("columns", 3), ("chips", 1.5)],
        contact=[("minimal", 4), ("split", 1.5), ("panel", 1)],
        rule=[("hairline", 6), ("none", 2)],
        image=[("flush", 4), ("inset", 3), ("offset", 0.5)],
        density=[("airy", 4), ("regular", 3)],
    ),
    "classic": dict(
        device=[("frame", 5), ("none", 3), ("corner", 1.5), ("stripe", 1), ("band", 1)],
        cover=[("frame", 5), ("bleed", 3), ("masthead", 2), ("band", 1), ("quarter", 1)],
        head=[("rule", 4), ("caps", 3), ("minimal", 1)],
        foot=[("line", 4), ("number", 2)],
        section=[("rule", 4), ("numbered", 2), ("tab", 1.5), ("plain", 1.5)],
        facts=[("table", 5), ("columns", 2), ("ledger", 1)],
        gallery=[("grid", 4), ("feature", 3), ("strip", 1.5), ("stagger", 1)],
        heading_roles=[("serif_display", 6), ("serif_text", 2), ("geometric", 1)],
        hue=(205, 260), sat=(0.18, 0.40), accent_l=(0.30, 0.42), ink_l=(0.14, 0.22),
        paper=[("white", 4), ("tint", 3)], radius=[(0, 8)], dark=0.10,
        band=[("none", 5), ("tint", 2), ("color", 1.5)],
        background=[("paper", 5), ("tint", 2)],
        text=[("plain", 3), ("lead", 3), ("quote", 2)],
        features=[("list", 4), ("columns", 2), ("numbered", 2)],
        contact=[("minimal", 3), ("panel", 2), ("split", 1.5)],
        rule=[("double", 3), ("hairline", 4), ("thick", 1)],
        image=[("inset", 4), ("flush", 3), ("offset", 0.5)],
        density=[("regular", 4), ("airy", 2)],
    ),
    "bold": dict(
        device=[("band", 4), ("overlap", 3), ("diagonal", 2.5), ("corner", 2), ("circle", 2), ("stripe", 1.5)],
        cover=[("split", 4), ("band", 3.5), ("overlap", 3), ("poster", 3), ("diagonal", 1.5), ("quarter", 1.5)],
        head=[("caps", 3), ("minimal", 2.5), ("none", 1.5)],
        foot=[("number", 4), ("line", 1)],
        section=[("stack", 4), ("ghost", 3), ("numbered", 3), ("tab", 2)],
        facts=[("cards", 5), ("ledger", 3), ("sidebar", 2), ("columns", 2)],
        gallery=[("feature", 4), ("mosaic", 3), ("grid", 3), ("stagger", 2)],
        heading_roles=[("geometric", 4), ("condensed", 3.5), ("grotesk", 3)],
        hue=(0, 360), sat=(0.35, 0.65), accent_l=(0.36, 0.50), ink_l=(0.13, 0.20),
        paper=[("white", 6), ("tint", 1)], radius=[(0, 5), (2, 2)], dark=0.08,
        band=[("color", 4), ("photo", 2), ("none", 2)],
        background=[("paper", 4), ("alternate", 2), ("tint", 1)],
        text=[("lead", 4), ("sidebar", 2), ("quote", 2), ("plain", 1)],
        features=[("chips", 4), ("numbered", 3), ("columns", 2)],
        contact=[("panel", 5), ("split", 2)],
        rule=[("thick", 5), ("hairline", 1)],
        image=[("offset", 4), ("flush", 3)],
        density=[("regular", 4), ("tight", 2), ("airy", 1)],
    ),
    "airy": dict(
        device=[("none", 5), ("stripe", 2), ("circle", 2), ("frame", 1.5)],
        cover=[("masthead", 4), ("frame", 3), ("quarter", 3), ("band", 1.5)],
        head=[("minimal", 4), ("none", 3)],
        foot=[("number", 4), ("none", 3)],
        section=[("plain", 3), ("numbered", 3), ("tab", 1.5)],
        facts=[("columns", 4), ("ledger", 3), ("table", 1.5)],
        gallery=[("feature", 4), ("strip", 3), ("grid", 2)],
        heading_roles=[("geometric", 5), ("serif_display", 2.5), ("grotesk", 2)],
        hue=(0, 360), sat=(0.04, 0.16), accent_l=(0.38, 0.52), ink_l=(0.16, 0.24),
        paper=[("tint", 4), ("white", 4)], radius=[(0, 4), (3, 2), (4, 1)], dark=0.03,
        band=[("none", 8), ("tint", 1)],
        background=[("paper", 6), ("tint", 2)],
        text=[("plain", 4), ("lead", 3)],
        features=[("list", 3), ("chips", 3), ("columns", 2)],
        contact=[("minimal", 5), ("split", 1)],
        rule=[("hairline", 4), ("none", 4)],
        image=[("inset", 3), ("flush", 3)],
        density=[("airy", 8), ("regular", 1)],
    ),
    "graphic": dict(
        device=[("stripe", 3), ("band", 3), ("circle", 2.5), ("diagonal", 2), ("overlap", 2)],
        cover=[("poster", 5), ("split", 3), ("quarter", 3), ("band", 2), ("overlap", 1.5)],
        head=[("caps", 4), ("rule", 2), ("none", 1)],
        foot=[("line", 3), ("number", 3)],
        section=[("stack", 5), ("tab", 3), ("ghost", 2)],
        facts=[("ledger", 5), ("cards", 3), ("sidebar", 2)],
        gallery=[("mosaic", 4), ("feature", 3), ("stagger", 2), ("strip", 1)],
        heading_roles=[("condensed", 5), ("geometric", 3), ("grotesk", 2)],
        hue=(0, 360), sat=(0.40, 0.75), accent_l=(0.40, 0.52), ink_l=(0.10, 0.18),
        paper=[("white", 5), ("tint", 2)], radius=[(0, 8)], dark=0.14,
        band=[("color", 4), ("photo", 3), ("none", 1)],
        background=[("alternate", 3), ("paper", 3), ("tint", 1)],
        text=[("quote", 4), ("lead", 3), ("sidebar", 2)],
        features=[("chips", 4), ("numbered", 3), ("columns", 2)],
        contact=[("panel", 5), ("split", 2)],
        rule=[("thick", 6), ("double", 1.5)],
        image=[("offset", 5), ("flush", 2)],
        density=[("tight", 4), ("regular", 4)],
    ),
    "heritage": dict(
        device=[("frame", 5), ("stripe", 2.5), ("none", 2), ("corner", 1.5)],
        cover=[("frame", 5), ("masthead", 3), ("bleed", 2), ("quarter", 1.5)],
        head=[("rule", 4), ("caps", 3)],
        foot=[("line", 5), ("number", 1.5)],
        section=[("rule", 4), ("stack", 2), ("numbered", 2), ("tab", 1.5)],
        facts=[("table", 5), ("columns", 2), ("ledger", 1.5)],
        gallery=[("grid", 4), ("feature", 3), ("strip", 2)],
        heading_roles=[("serif_display", 6), ("serif_text", 3)],
        hue=(0, 50), sat=(0.15, 0.35), accent_l=(0.28, 0.40), ink_l=(0.13, 0.20),
        paper=[("tint", 5), ("white", 2)], radius=[(0, 8)], dark=0.08,
        band=[("none", 4), ("tint", 3), ("color", 1.5)],
        background=[("paper", 4), ("tint", 3)],
        text=[("quote", 3), ("plain", 3), ("lead", 2)],
        features=[("list", 4), ("numbered", 3), ("columns", 1.5)],
        contact=[("minimal", 3), ("panel", 2), ("split", 2)],
        rule=[("double", 5), ("hairline", 3), ("thick", 1)],
        image=[("inset", 5), ("flush", 2)],
        density=[("regular", 4), ("airy", 3)],
    ),
}

_EXTRA: dict[str, dict[str, list[tuple[str, float]]]] = {
    "corporate": {"device": [("slab", 2), ("dots", 0.8), ("arc", 0.6)], "cover": [("tiles", 1.5), ("typeset", 0.8), ("window", 0.4)],
                  "section": [("bar", 2), ("boxed", 1)], "facts": [("zebra", 1.5)], "gallery": [("stack", 1)]},
    "editorial": {"device": [("arc", 1.5), ("dots", 0.8), ("slab", 0.8)], "cover": [("window", 1.5), ("typeset", 2), ("tiles", 1.5)],
                  "section": [("bar", 1.5), ("boxed", 0.6)], "facts": [("zebra", 0.8)], "gallery": [("stack", 1.5)]},
    "quiet": {"device": [("arc", 2), ("dots", 1), ("slab", 1)], "cover": [("window", 2.5), ("typeset", 1.5), ("tiles", 1)],
              "section": [("bar", 1.5)], "facts": [("zebra", 1)], "gallery": [("stack", 1.5)]},
    "classic": {"device": [("arc", 1), ("slab", 0.8)], "cover": [("window", 2), ("typeset", 1)],
                "section": [("bar", 1), ("boxed", 0.5)], "facts": [("zebra", 1)], "gallery": [("stack", 1)]},
    "bold": {"device": [("slab", 3), ("dots", 1.5), ("arc", 1.5)], "cover": [("tiles", 2.5), ("typeset", 2.5)],
             "section": [("boxed", 3), ("bar", 2)], "facts": [("zebra", 1.5)], "gallery": [("stack", 1.5)]},
    "airy": {"device": [("arc", 2), ("dots", 1.5), ("slab", 0.8)], "cover": [("window", 3), ("typeset", 2)],
             "section": [("bar", 1.5)], "facts": [("zebra", 0.5)], "gallery": [("stack", 2)]},
    "graphic": {"device": [("slab", 3), ("dots", 2.5), ("arc", 1.5)], "cover": [("typeset", 3.5), ("tiles", 3)],
                "section": [("boxed", 3), ("bar", 2)], "facts": [("zebra", 2)], "gallery": [("stack", 1.5)]},
    "heritage": {"device": [("arc", 1.2), ("slab", 1)], "cover": [("window", 2.5), ("typeset", 1.2)],
                 "section": [("bar", 1.2), ("boxed", 0.6)], "facts": [("zebra", 1)], "gallery": [("stack", 1)]},
}
for _mood, _extras in _EXTRA.items():
    for _key, _opts in _extras.items():
        _PRIORS[_mood][_key] = _PRIORS[_mood][_key] + _opts

_HUE_NAMES = [(15, "Red"), (45, "Amber"), (70, "Olive"), (160, "Green"), (200, "Teal"), (255, "Blue"),
              (290, "Violet"), (345, "Plum"), (361, "Red")]
_DEVICE_LABEL = {"diagonal": "diagonal", "overlap": "overlap", "band": "band", "corner": "corner",
                 "frame": "frame", "stripe": "stripe", "circle": "circle", "slab": "slab", "arc": "arc",
                 "dots": "dots", "none": "clean"}
_ROLE_LABEL = {"condensed": "condensed", "geometric": "geometric", "grotesk": "grotesk",
               "serif_display": "serif", "serif_text": "serif"}


def _hue_name(h: float, sat: float) -> str:
    if sat < 0.09:
        return "Stone"
    for lim, name in _HUE_NAMES:
        if h % 360 < lim:
            return name
    return "Red"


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


def generate_procedural(seed: str, brief: dict | None = None) -> DesignSpec:
    brief = brief or {}
    rng = _rng(seed)
    weights = mood_weights(brief)
    mood = _pick(rng, list(weights.items()))
    p = _PRIORS[mood]

    # palette: anchored on the brand color when there is one, otherwise a hue from the mood's range
    anchor = brief.get("brand_color")
    brand_ok = False
    if anchor and re.fullmatch(r"#[0-9a-fA-F]{6}", anchor):
        hue = _hue(anchor)
        r, g, b = _rgb(anchor)
        brand_ok = colorsys.rgb_to_hls(r, g, b)[2] > 0.12
    else:
        hue = rng.uniform(*p["hue"])
    sat = rng.uniform(*p["sat"])
    night = rng.random() < p["dark"]  # a dark-page brochure (light ink on a deep background)
    if night and brand_ok and _lum(anchor) < 0.2:
        night = False  # a dark brand color would not read on a dark page; keep the brand color intact

    # colour scheme: how far the accent sits from the base hue
    scheme = _pick(rng, [("mono", 3), ("analogous", 4), ("complement", 1.3), ("split", 1.2), ("triad", 0.9)])
    shift = {"mono": 0, "analogous": rng.uniform(-28, 28), "complement": 180 + rng.uniform(-12, 12),
             "split": rng.choice([150, 210]) + rng.uniform(-10, 10),
             "triad": rng.choice([120, 240]) + rng.uniform(-8, 8)}[scheme]

    if night:
        paper = _hls(hue + _u(rng, -6, 6), _u(rng, 0.07, 0.13), _u(rng, 0.10, 0.32))
        ink = _hls(hue + _u(rng, -6, 6), _u(rng, 0.92, 0.96), _u(rng, 0.05, 0.25))
        panel = _mix(paper, ink, _u(rng, 0.07, 0.12))
        dark = _mix(paper, ink, _u(rng, 0.0, 0.05))
        accent_l = _u(rng, 0.56, 0.72)
    else:
        ink = _hls(hue + _u(rng, -8, 8), _u(rng, *p["ink_l"]), _u(rng, 0.05, 0.16))
        paper_kind = _pick(rng, p["paper"])
        paper = "#FFFFFF" if paper_kind == "white" else _hls(_u(rng, 28, 52), _u(rng, 0.955, 0.985), _u(rng, 0.2, 0.55))
        panel = _mix(ink, paper, _u(rng, 0.86, 0.93))
        dark = _hls(hue + _u(rng, -10, 10), _u(rng, 0.14, 0.27), min(0.45, sat + _u(rng, 0.0, 0.12)))
        accent_l = _u(rng, *p["accent_l"])
    if brand_ok:
        accent = anchor
    else:
        accent = _hls(hue + shift, accent_l, min(0.75, sat + _u(rng, 0.05, 0.22)))

    # type: a heading face that suits the mood, a body face that is allowed to follow it, and weight / case /
    # tracking / italics chosen from what that particular face actually offers
    role = _pick(rng, p["heading_roles"])
    hf = _pick_font(rng, [f for f in FONT_META.values() if f.role == role], mood)
    bf = _pick_body(rng, hf, mood)
    heading, body = hf.id, bf.id
    weight = _pick_weight(rng, hf, mood, night)
    upper = hf.caps == "only" or (
        hf.caps == "ok" and role in ("condensed", "geometric") and rng.random() < (0.45 if mood in ("bold", "graphic") else 0.22)
    )
    if role == "condensed":
        tracking = _u(rng, 0.04, 0.12) if upper else _u(rng, 0.0, 0.04)
    elif upper:
        tracking = _u(rng, 0.05, 0.14)
    elif role == "serif_display":
        tracking = _u(rng, -0.015, 0.01)
    else:
        tracking = _u(rng, -0.025, 0.02)
    italic = (
        hf.italic and role == "serif_display" and not upper
        and mood in ("classic", "heritage", "airy", "editorial", "quiet") and rng.random() < 0.26
    )
    oldstyle = (hf.onum or bf.onum) and mood in ("classic", "heritage", "editorial", "quiet") and rng.random() < 0.45
    drop_cap = role in ("serif_display", "serif_text") and mood in ("classic", "heritage", "editorial") and rng.random() < 0.35

    device = _pick(rng, p["device"])
    cover_variant = _pick(rng, p["cover"])
    cover_tone = _pick(rng, [("dark", 4), ("paper", 3), ("panel", 2), ("accent", 1.2)])
    density = _pick(rng, p["density"])
    spec = {
        "version": 1,
        "seed": seed,
        "name": "",
        "palette": {"ink": ink, "paper": paper, "panel": panel, "accent": accent, "dark": dark},
        "type": {
            "heading": heading,
            "body": body,
            "scale": _u(rng, 1.2, 1.46),
            "heading_weight": weight,
            "heading_case": "upper" if upper else "none",
            "tracking": tracking,
            "body_pt": _u(rng, 9.2, 10.2),
            "leading": _u(rng, 1.42, 1.66),
            "heading_italic": italic,
            "numerals": "oldstyle" if oldstyle else "lining",
            "drop_cap": drop_cap,
        },
        "shape": {
            "device": device,
            "angle": _u(rng, 12, 40, 1),
            "size": _u(rng, 0.18, 0.42),
            "tone": _pick(rng, [("panel", 3), ("dark", 3), ("accent", 1.8)]),
        },
        "grid": {
            "margin_mm": _u(rng, 13, 21, 1) + (3 if density == "airy" else 0),
            "columns": _pick(rng, [(1, 3), (2, 2)]),
            "gutter_mm": _u(rng, 4, 7.5, 1),
        },
        "cover": {
            "variant": cover_variant,
            "align": _pick(rng, [("left", 5), ("center", 1.5 if mood in ("classic", "quiet", "heritage") else 0.5)]),
            "tone": cover_tone,
            "photo_ratio": _u(rng, 0.55, 0.88),
        },
        "furniture": {
            "head": _pick(rng, p["head"]),
            "foot": _pick(rng, p["foot"]),
            "section": _pick(rng, p["section"]),
        },
        "facts": _pick(rng, p["facts"]),
        "gallery": _pick(rng, p["gallery"]),
        "radius_mm": float(_pick(rng, p["radius"])),
        "pages": {
            "band": _pick(rng, p["band"]),
            "background": _pick(rng, p["background"]),
            "text": _pick(rng, p["text"]),
            "features": _pick(rng, p["features"]),
            "contact": _pick(rng, p["contact"]),
            "rule": _pick(rng, p["rule"]),
            "image": _pick(rng, p["image"]),
            "density": density,
        },
    }
    label = _hue_name(hue + (shift if not brand_ok else 0), sat)
    spec["name"] = f"{'Night ' if night else ''}{label} {_DEVICE_LABEL[device]}, {_ROLE_LABEL[role]}"
    return repair(spec)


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
    d["palette"] = pal

    furniture = d.get("furniture", {})
    shape = d.get("shape", {})
    if shape.get("device") == "none" and furniture.get("section") == "plain":
        furniture["section"] = "rule"  # a brochure always keeps at least one recognisable device
    pages = d.get("pages")
    if isinstance(pages, dict) and pages.get("band") == "photo" and shape.get("device") in ("diagonal", "overlap", "circle"):
        pages["band"] = "tint"  # a photo band would collide with a top-right device
    d["furniture"] = furniture
    return DesignSpec.model_validate(d)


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

