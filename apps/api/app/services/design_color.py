"""Colour for generated designs: OKLCH maths and a curated palette bank.

Palettes are not computed from a random hue. They start from a hand-tuned palette (a real colour story with a
considered neutral, ink, panel, accent and dark), get a small perceptual jitter so no two brochures share exact
values, and, when the broker has a brand colour, are re-keyed around it in OKLCH: the accent *is* the brand
colour, the neutrals take on its temperature.
"""
from __future__ import annotations

import math
import random
import re
from dataclasses import dataclass


# ---- sRGB <-> OKLCH (Bjorn Ottosson's OKLab) ------------------------------------------------------------
def _lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _unlin(c: float) -> float:
    c = max(0.0, min(1.0, c))
    return 12.92 * c if c <= 0.0031308 else 1.055 * (c ** (1 / 2.4)) - 0.055


def hex_to_rgb(h: str) -> tuple[float, float, float]:
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))  # type: ignore[return-value]


def rgb_to_hex(r: float, g: float, b: float) -> str:
    return "#{:02X}{:02X}{:02X}".format(*(round(max(0.0, min(1.0, c)) * 255) for c in (r, g, b)))


def hex_to_oklch(h: str) -> tuple[float, float, float]:
    r, g, b = (_lin(c) for c in hex_to_rgb(h))
    l_ = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m_ = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s_ = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = (math.copysign(abs(x) ** (1 / 3), x) for x in (l_, m_, s_))
    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    b2 = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    return L, math.hypot(a, b2), math.degrees(math.atan2(b2, a)) % 360


def _oklch_to_rgb(L: float, C: float, h: float) -> tuple[float, float, float, bool]:
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    inside = all(-0.0005 <= c <= 1.0005 for c in (r, g, bl))
    return _unlin(r), _unlin(g), _unlin(bl), inside


def oklch_to_hex(L: float, C: float, h: float) -> str:
    """Convert, reducing chroma until the colour is inside the sRGB gamut."""
    L = max(0.0, min(1.0, L))
    for _ in range(40):
        r, g, b, ok = _oklch_to_rgb(L, C, h)
        if ok:
            return rgb_to_hex(r, g, b)
        C *= 0.93
    r, g, b, _ = _oklch_to_rgb(L, 0.0, h)
    return rgb_to_hex(r, g, b)


def _lum(hex_: str) -> float:
    r, g, b = (_lin(c) for c in hex_to_rgb(hex_))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a: str, b: str) -> float:
    la, lb = _lum(a), _lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


# ---- the palette bank ------------------------------------------------------------------------------------
@dataclass(frozen=True)
class Pal:
    name: str
    paper: str
    ink: str
    panel: str
    accent: str
    dark: str
    mood: str  # warm | cool | neutral
    night: bool = False


_BANK = (
    # light: warm
    Pal("Chalk & Bronze", "#FAF8F4", "#1F2328", "#EFEBE4", "#8B6B4A", "#2B2F36", "warm"),
    Pal("Limewash", "#F6F4EE", "#23261F", "#E9E6DA", "#5C6B4A", "#2F3628", "warm"),
    Pal("Terracotta", "#FBF7F3", "#2A211D", "#F0E6DE", "#B4553A", "#4A2B22", "warm"),
    Pal("Sand & Navy", "#FBF9F5", "#14213D", "#EEE9DF", "#B08D57", "#14213D", "warm"),
    Pal("Blush", "#FDF8F6", "#2B2224", "#F3E7E4", "#A8505B", "#4A2A31", "warm"),
    Pal("Ivory & Burgundy", "#FBF8F2", "#2A1E1F", "#EFE6DA", "#7A2E3A", "#3A1C22", "warm"),
    Pal("Stone", "#F7F5F2", "#2D2A27", "#E9E5DF", "#7A6F63", "#38332E", "warm"),
    Pal("Butter", "#FFFCF3", "#272319", "#F5EEDA", "#B8892B", "#3A331F", "warm"),
    Pal("Rosewood", "#FAF5F3", "#2C1F1D", "#EEE0DB", "#9A4A3C", "#43241F", "warm"),
    Pal("Pine & Brass", "#F4F2EA", "#1B2620", "#E4E2D4", "#A67C2E", "#22372B", "warm"),
    Pal("Concrete & Ember", "#F3F3F1", "#202020", "#E2E2DF", "#C8501E", "#2A2A2A", "neutral"),
    # light: cool / green / neutral
    Pal("Slate Blue", "#FFFFFF", "#1C2430", "#EDF0F4", "#2F5D8A", "#1F3550", "cool"),
    Pal("Sage Linen", "#F7F6F1", "#222A26", "#E8EBE3", "#5E7B6A", "#2D3D36", "cool"),
    Pal("Fog", "#F5F6F7", "#1B1F24", "#E6E9ED", "#5B6B7B", "#2A3139", "cool"),
    Pal("Forest", "#F6F7F3", "#1E2A22", "#E3E8DE", "#3F6B4F", "#1F3A2B", "cool"),
    Pal("Ocean", "#F7FAFB", "#14232B", "#E3EEF1", "#1F7A8C", "#14414D", "cool"),
    Pal("Mint Studio", "#F7FBF9", "#17262B", "#E2F0EA", "#2E8B7A", "#17413C", "cool"),
    Pal("Lavender Mist", "#FAF9FC", "#221F2E", "#ECE9F4", "#6A5BA8", "#2D2848", "cool"),
    Pal("Arctic", "#FFFFFF", "#0F1F2E", "#E8F1F8", "#2A7DBA", "#12324D", "cool"),
    Pal("Graphite & Signal", "#FFFFFF", "#16181A", "#EDEEEF", "#D2461F", "#1C1E21", "neutral"),
    # dark pages
    Pal("Obsidian Gold", "#121316", "#F2EEE6", "#1D1F24", "#C9A15A", "#1A1C20", "warm", True),
    Pal("Midnight Teal", "#0F1A1F", "#EAF1F2", "#172A31", "#4FB3A7", "#132329", "cool", True),
    Pal("Aubergine", "#1A1319", "#F4ECF1", "#271C25", "#D08AA6", "#221821", "warm", True),
    Pal("Deep Forest", "#101A14", "#EEF2EA", "#1B2A21", "#9FC27A", "#16231B", "cool", True),
    Pal("Charcoal Copper", "#1B1A19", "#F3EEE8", "#272523", "#D08650", "#222120", "warm", True),
    Pal("Navy Ivory", "#0E1626", "#F1EFE8", "#172238", "#E0B873", "#121D31", "cool", True),
)
BANK = {p.name: p for p in _BANK}

# which palettes each direction draws from (the list is a taste decision, not a constraint on the brand colour)
DIRECTION_PALETTES: dict[str, tuple[str, ...]] = {
    "gallery": ("Chalk & Bronze", "Stone", "Fog", "Limewash", "Sage Linen", "Butter", "Blush"),
    "slate": ("Slate Blue", "Fog", "Arctic", "Graphite & Signal", "Forest", "Sage Linen"),
    "editorial": ("Forest", "Pine & Brass", "Terracotta", "Rosewood", "Concrete & Ember", "Limewash", "Slate Blue"),
    "heritage": ("Ivory & Burgundy", "Sand & Navy", "Pine & Brass", "Rosewood", "Butter", "Stone"),
    "nocturne": ("Obsidian Gold", "Midnight Teal", "Aubergine", "Deep Forest", "Charcoal Copper", "Navy Ivory"),
    "graphic": ("Graphite & Signal", "Concrete & Ember", "Arctic", "Terracotta", "Lavender Mist", "Mint Studio"),
    "soft": ("Blush", "Mint Studio", "Lavender Mist", "Butter", "Ocean", "Sage Linen"),
    "swiss": ("Graphite & Signal", "Fog", "Arctic", "Stone", "Concrete & Ember"),
    "coastal": ("Ocean", "Sand & Navy", "Mint Studio", "Arctic", "Butter", "Fog"),
    "loft": ("Concrete & Ember", "Charcoal Copper", "Graphite & Signal", "Stone", "Fog"),
    "botanic": ("Forest", "Sage Linen", "Limewash", "Pine & Brass", "Deep Forest", "Mint Studio"),
}


def _jitter(rng: random.Random, hex_: str, dl: float, dc: float, dh: float) -> str:
    L, C, h = hex_to_oklch(hex_)
    return oklch_to_hex(L + rng.uniform(-dl, dl), max(0.0, C + rng.uniform(-dc, dc)), h + rng.uniform(-dh, dh))


def _ensure_contrast(fg: str, bg: str, minimum: float, step: float = 0.015) -> str:
    """Move `fg` lighter or darker (in OKLCH lightness) until it reaches `minimum` against `bg`."""
    L, C, h = hex_to_oklch(fg)
    bg_light = _lum(bg) > 0.4
    for _ in range(70):
        cand = oklch_to_hex(L, C, h)
        if contrast(cand, bg) >= minimum:
            return cand
        L += -step if bg_light else step
        L = max(0.0, min(1.0, L))
    return oklch_to_hex(0.0 if bg_light else 1.0, 0.0, h)


def build_palette(rng: random.Random, direction: str, brand: str | None, want_night: bool | None = None) -> tuple[Pal, dict]:
    """Choose a palette for the direction, jitter it, and key it to the brand colour when there is one."""
    names = DIRECTION_PALETTES[direction]
    pool = [BANK[n] for n in names]
    if want_night is not None:
        filtered = [p for p in pool if p.night == want_night]
        if not filtered:  # direction has no palette of that kind: use the whole bank
            filtered = [p for p in _BANK if p.night == want_night]
        pool = filtered
    brand_ok = bool(brand and re.fullmatch(r"#[0-9a-fA-F]{6}", brand))
    base = rng.choice(pool)
    if brand_ok:
        bL, bC, bh = hex_to_oklch(brand)  # type: ignore[arg-type]
        brand_ok = bC > 0.03  # a grey brand colour carries no hue to key the palette to
        if brand_ok:
            temp = "warm" if 15 <= bh <= 115 else "cool"
            tempered = [p for p in pool if p.mood in (temp, "neutral")]
            base = rng.choice(tempered or pool)

    paper = _jitter(rng, base.paper, 0.006, 0.004, 8)
    ink = _jitter(rng, base.ink, 0.015, 0.006, 8)
    panel = _jitter(rng, base.panel, 0.008, 0.005, 10)
    dark = _jitter(rng, base.dark, 0.02, 0.012, 10)
    accent = _jitter(rng, base.accent, 0.03, 0.02, 9)

    if brand_ok:
        bL, bC, bh = hex_to_oklch(brand)  # type: ignore[arg-type]
        accent = brand  # type: ignore[assignment]
        # neutrals take on the brand's temperature, very quietly
        pL, pC, _ = hex_to_oklch(panel)
        panel = oklch_to_hex(pL, min(0.03, pC * 0.5 + 0.010), bh)
        dL, dC, _ = hex_to_oklch(dark)
        dark = oklch_to_hex(dL, max(0.02, min(0.07, bC * 0.45)), bh)
        iL, _, _ = hex_to_oklch(ink)
        ink = oklch_to_hex(iL, 0.014, bh)

    night = base.night
    ink = _ensure_contrast(ink, paper, 9.0)
    accent = _ensure_contrast(accent, paper, 3.4) if not brand_ok else _ensure_contrast(accent, paper, 3.2)
    if night:
        dark = _ensure_contrast(dark, ink, 4.6)  # light text on the dark panel
    else:
        dark = _ensure_contrast(dark, "#FFFFFF", 5.0)
    return base, {"ink": ink, "paper": paper, "panel": panel, "accent": accent, "dark": dark, "brand": brand_ok}


def palette_quality(pal: dict) -> float:
    """0..1 score for how well-balanced a palette is (used by the design critic)."""
    paper, ink, panel, accent, dark = (pal[k] for k in ("paper", "ink", "panel", "accent", "dark"))
    s = 0.0
    c_ip = contrast(ink, paper)
    s += 0.25 if c_ip >= 10 else 0.25 * (c_ip - 7) / 3 if c_ip > 7 else 0
    c_ap = contrast(accent, paper)
    s += 0.25 if 3.4 <= c_ap <= 9 else 0.12
    pl, _, _ = hex_to_oklch(panel)
    ql, _, _ = hex_to_oklch(paper)
    dl = abs(pl - ql)
    s += 0.25 if 0.025 <= dl <= 0.13 else 0.1  # panel visible, but not loud
    _, ac, _ = hex_to_oklch(accent)
    s += 0.25 if 0.03 <= ac <= 0.19 else 0.1  # accent present, not neon
    return s
