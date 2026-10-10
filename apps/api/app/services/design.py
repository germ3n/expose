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
import random
import re
from typing import Any

from pydantic import ValidationError

from app.schemas import DesignSpec

log = logging.getLogger("design")

# ---- font catalog (ids must match apps/web/lib/expose/font-catalog.ts; test_design.py checks it) -------------
# role: condensed | geometric | grotesk | serif_display | serif_text
FONTS: dict[str, str] = {
    "fira-condensed": "condensed",
    "barlow-condensed": "condensed",
    "poppins": "geometric",
    "outfit": "geometric",
    "jost": "geometric",
    "montserrat": "geometric",
    "manrope": "grotesk",
    "work-sans": "grotesk",
    "inter": "grotesk",
    "dm-sans": "grotesk",
    "source-sans": "grotesk",
    "lato": "grotesk",
    "playfair": "serif_display",
    "fraunces": "serif_display",
    "cormorant": "serif_display",
    "bodoni": "serif_display",
    "dm-serif": "serif_display",
    "instrument-serif": "serif_display",
    "libre-baskerville": "serif_text",
    "lora": "serif_text",
}
BODY_OK = {"inter", "dm-sans", "source-sans", "lato", "manrope", "work-sans", "jost", "poppins", "outfit",
           "fira-condensed", "lora", "libre-baskerville"}
HEADING_WEIGHTS = {
    "condensed": [500, 600, 700],
    "geometric": [300, 400, 500, 600],
    "grotesk": [400, 500, 600],
    "serif_display": [400, 500, 600],
    "serif_text": [400, 500, 700],
}

MOODS = ("corporate", "editorial", "quiet", "classic", "bold")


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
    hint = LEGACY_HINT.get(str(brief.get("style_hint") or ""))
    if hint:
        w[hint] += 2.0
    return w


# ---- procedural generator ----------------------------------------------------------------------------------
# Per mood: priors for each decision. Weights, not templates: every continuous parameter is sampled.
_PRIORS: dict[str, dict[str, Any]] = {
    "corporate": dict(
        device=[("diagonal", 6), ("corner", 2), ("band", 1.5), ("frame", 0.5)],
        cover=[("diagonal", 5), ("bleed", 2.5), ("band", 1.5), ("split", 1)],
        head=[("caps", 4), ("rule", 2), ("minimal", 1)],
        foot=[("number", 3), ("line", 2)],
        section=[("numbered", 5), ("rule", 2), ("plain", 1)],
        facts=[("table", 5), ("columns", 2), ("cards", 1)],
        gallery=[("grid", 4), ("feature", 3), ("stagger", 1)],
        heading_roles=[("condensed", 6), ("grotesk", 2), ("geometric", 1.5)],
        hue=(185, 235), sat=(0.10, 0.28), accent_l=(0.34, 0.46), ink_l=(0.18, 0.25),
        paper=[("white", 5), ("tint", 1.5)], radius=[(0, 8), (1, 1.5)],
    ),
    "editorial": dict(
        device=[("overlap", 6), ("band", 2.5), ("none", 1.5), ("corner", 1)],
        cover=[("overlap", 5), ("split", 3), ("masthead", 2.5), ("bleed", 2)],
        head=[("minimal", 3), ("none", 2), ("caps", 2)],
        foot=[("number", 4), ("none", 1.5)],
        section=[("ghost", 6), ("numbered", 2), ("plain", 1)],
        facts=[("cards", 4), ("columns", 3), ("table", 1)],
        gallery=[("stagger", 6), ("feature", 2), ("grid", 1)],
        heading_roles=[("condensed", 4), ("geometric", 3), ("grotesk", 2), ("serif_display", 1.5)],
        hue=(90, 170), sat=(0.08, 0.24), accent_l=(0.30, 0.42), ink_l=(0.16, 0.24),
        paper=[("white", 4), ("tint", 2)], radius=[(0, 8), (2, 1)],
    ),
    "quiet": dict(
        device=[("none", 3), ("frame", 3), ("corner", 3), ("band", 1.5)],
        cover=[("masthead", 5), ("frame", 3), ("band", 2.5), ("split", 1.5)],
        head=[("minimal", 4), ("rule", 2), ("none", 1.5)],
        foot=[("number", 3), ("none", 3), ("line", 1)],
        section=[("numbered", 5), ("plain", 2), ("rule", 2)],
        facts=[("columns", 4), ("table", 3), ("cards", 1.5)],
        gallery=[("feature", 4), ("grid", 3), ("stagger", 2)],
        heading_roles=[("geometric", 6), ("grotesk", 3), ("serif_display", 1)],
        hue=(20, 55), sat=(0.06, 0.20), accent_l=(0.36, 0.48), ink_l=(0.15, 0.22),
        paper=[("tint", 5), ("white", 2)], radius=[(0, 5), (2, 2), (4, 1)],
    ),
    "classic": dict(
        device=[("frame", 5), ("none", 3), ("corner", 1.5), ("band", 1)],
        cover=[("frame", 5), ("bleed", 3), ("masthead", 2), ("band", 1)],
        head=[("rule", 4), ("caps", 3), ("minimal", 1)],
        foot=[("line", 4), ("number", 2)],
        section=[("rule", 4), ("numbered", 2), ("plain", 2)],
        facts=[("table", 5), ("columns", 2)],
        gallery=[("grid", 4), ("feature", 3), ("stagger", 1)],
        heading_roles=[("serif_display", 6), ("serif_text", 2), ("geometric", 1)],
        hue=(205, 260), sat=(0.18, 0.40), accent_l=(0.30, 0.42), ink_l=(0.14, 0.22),
        paper=[("white", 4), ("tint", 3)], radius=[(0, 8)],
    ),
    "bold": dict(
        device=[("band", 4), ("overlap", 3), ("diagonal", 2.5), ("corner", 2)],
        cover=[("split", 4), ("band", 3.5), ("overlap", 3), ("diagonal", 1.5)],
        head=[("caps", 3), ("minimal", 2.5), ("none", 1.5)],
        foot=[("number", 4), ("line", 1)],
        section=[("ghost", 3), ("numbered", 4), ("plain", 1)],
        facts=[("cards", 5), ("columns", 2), ("table", 1)],
        gallery=[("feature", 4), ("grid", 3), ("stagger", 2)],
        heading_roles=[("geometric", 4), ("condensed", 3.5), ("grotesk", 3)],
        hue=(0, 360), sat=(0.35, 0.65), accent_l=(0.36, 0.50), ink_l=(0.13, 0.20),
        paper=[("white", 6), ("tint", 1)], radius=[(0, 5), (2, 2)],
    ),
}

_HUE_NAMES = [(15, "Red"), (45, "Amber"), (70, "Olive"), (160, "Green"), (200, "Teal"), (255, "Blue"),
              (290, "Violet"), (345, "Plum"), (361, "Red")]
_DEVICE_LABEL = {"diagonal": "diagonal", "overlap": "overlap", "band": "band", "corner": "corner",
                 "frame": "frame", "none": "clean"}
_ROLE_LABEL = {"condensed": "condensed", "geometric": "geometric", "grotesk": "grotesk",
               "serif_display": "serif", "serif_text": "serif"}


def _hue_name(h: float, sat: float) -> str:
    if sat < 0.09:
        return "Stone"
    for lim, name in _HUE_NAMES:
        if h % 360 < lim:
            return name
    return "Red"


def generate_procedural(seed: str, brief: dict | None = None) -> DesignSpec:
    brief = brief or {}
    rng = _rng(seed)
    weights = mood_weights(brief)
    mood = _pick(rng, list(weights.items()))
    p = _PRIORS[mood]

    # palette: anchored on the brand color when there is one, otherwise a hue from the mood's range
    anchor = brief.get("brand_color")
    if anchor and re.fullmatch(r"#[0-9a-fA-F]{6}", anchor):
        hue = _hue(anchor)
        r, g, b = _rgb(anchor)
        brand_sat = colorsys.rgb_to_hls(r, g, b)[2]
    else:
        hue = rng.uniform(*p["hue"])
        brand_sat = None
    sat = rng.uniform(*p["sat"])
    ink = _hls(hue + _u(rng, -8, 8), _u(rng, *p["ink_l"]), _u(rng, 0.05, 0.16))
    paper_kind = _pick(rng, p["paper"])
    paper = "#FFFFFF" if paper_kind == "white" else _hls(_u(rng, 28, 52), _u(rng, 0.955, 0.985), _u(rng, 0.2, 0.55))
    panel = _mix(ink, paper, _u(rng, 0.86, 0.93))
    if anchor and brand_sat is not None and brand_sat > 0.12:
        accent = anchor
    else:
        accent = _hls(hue + _u(rng, -18, 22), _u(rng, *p["accent_l"]), min(0.7, sat + _u(rng, 0.05, 0.2)))
    dark = _hls(hue + _u(rng, -10, 10), _u(rng, 0.14, 0.27), min(0.45, sat + _u(rng, 0.0, 0.12)))

    # type
    role = _pick(rng, p["heading_roles"])
    heading = rng.choice([f for f, r in FONTS.items() if r == role])
    if role == "condensed":
        body = _pick(rng, [("inter", 2), ("dm-sans", 2), ("source-sans", 1), ("work-sans", 1.5), ("lato", 1)])
    elif role in ("serif_display", "serif_text"):
        body = _pick(rng, [("inter", 2), ("dm-sans", 1.5), ("source-sans", 2), ("lato", 1), ("manrope", 1)])
    else:
        body = _pick(rng, [(heading, 3), ("inter", 2), ("dm-sans", 1.5), ("source-sans", 1), ("work-sans", 1)])
    if body not in BODY_OK:
        body = "inter"

    device = _pick(rng, p["device"])
    cover_variant = _pick(rng, p["cover"])
    cover_tone = _pick(rng, [("dark", 4), ("paper", 3), ("panel", 2), ("accent", 1.2)])
    spec = {
        "version": 1,
        "seed": seed,
        "name": "",
        "palette": {"ink": ink, "paper": paper, "panel": panel, "accent": accent, "dark": dark},
        "type": {
            "heading": heading,
            "body": body,
            "scale": _u(rng, 1.2, 1.42),
            "heading_weight": rng.choice(HEADING_WEIGHTS[role]),
            "heading_case": "upper" if (role == "condensed" and rng.random() < 0.35) else "none",
            "tracking": _u(rng, -0.02, 0.02) if role != "condensed" else _u(rng, 0.0, 0.08),
            "body_pt": _u(rng, 9.2, 10.2),
            "leading": _u(rng, 1.42, 1.64),
        },
        "shape": {
            "device": device,
            "angle": _u(rng, 14, 38, 1),
            "size": _u(rng, 0.2, 0.4),
            "tone": _pick(rng, [("panel", 3), ("dark", 3), ("accent", 1.6)]),
        },
        "grid": {
            "margin_mm": _u(rng, 13, 20, 1),
            "columns": _pick(rng, [(1, 3), (2, 2)]),
            "gutter_mm": _u(rng, 4, 7, 1),
        },
        "cover": {
            "variant": cover_variant,
            "align": _pick(rng, [("left", 5), ("center", 1.5 if mood in ("classic", "quiet") else 0.5)]),
            "tone": cover_tone,
            "photo_ratio": _u(rng, 0.58, 0.86),
        },
        "furniture": {
            "head": _pick(rng, p["head"]),
            "foot": _pick(rng, p["foot"]),
            "section": _pick(rng, p["section"]),
        },
        "facts": _pick(rng, p["facts"]),
        "gallery": _pick(rng, p["gallery"]),
        "radius_mm": float(_pick(rng, p["radius"])),
    }
    spec["name"] = f"{_hue_name(hue, sat)} {_DEVICE_LABEL[device]}, {_ROLE_LABEL[role]}"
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
    role = FONTS[t["heading"]]
    if t.get("heading_weight") not in HEADING_WEIGHTS[role] and role == "condensed":
        t["heading_weight"] = min(HEADING_WEIGHTS[role], key=lambda w: abs(w - int(t.get("heading_weight", 500))))
    if role == "serif_display" and t.get("heading_case") == "upper":
        t["heading_case"] = "none"  # tracked caps on display serifs read as costume
    t["body_pt"] = max(9.0, min(10.5, float(t.get("body_pt", 9.5))))
    d["type"] = t

    pal = d.get("palette", {})
    paper = pal.get("paper", "#FFFFFF")
    ink = pal.get("ink", "#1A1A1A")
    pal["ink"] = _toward(ink, "#000000", 7.0, paper)
    pal["accent"] = _toward(pal.get("accent", "#444444"), pal["ink"], 3.2, paper)
    pal["dark"] = _toward(pal.get("dark", "#222222"), "#000000", 4.5, "#FFFFFF")
    pal["panel"] = _mix(pal["ink"], paper, 0.9) if contrast(pal.get("panel", paper), paper) > 1.35 else pal.get("panel", paper)
    d["palette"] = pal

    furniture = d.get("furniture", {})
    shape = d.get("shape", {})
    if shape.get("device") == "none" and furniture.get("section") == "plain":
        furniture["section"] = "rule"  # a brochure always keeps at least one recognisable device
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
