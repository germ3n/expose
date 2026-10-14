"""Font catalog for generated designs: one entry per font with the facts the generator needs to make a font FIT the design.

Generated once from the Google Fonts metadata that ships with next/font; edit moods / flags here, then run
`scripts/gen_font_catalog.py` to refresh the frontend files. `moods` are the design moods the font suits (see
services/design.py MOODS); `body` says whether it is offered for running text (BODY_FONTS); `caps` whether the heading may be set in
capitals (only = the face has no lowercase worth using); `onum` whether it has pleasant old-style numerals.
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Font:
    id: str
    google: str  # family name as in Google Fonts / next/font
    role: str  # condensed | geometric | grotesk | serif_display | serif_text
    weights: tuple[int, ...]  # usable heading weights (300-700) the family really has
    italic: bool  # serif faces whose true italic we load (used by heading_italic)
    moods: frozenset[str]
    body: bool
    caps: str  # ok | only | no
    onum: bool
    variable: bool  # next/font needs no explicit weight list
    next_weights: tuple[str, ...]  # explicit weights for next/font when not variable


FONT_LIST: tuple[Font, ...] = (
    Font('poppins', 'Poppins', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'bold', 'corporate', 'quiet'}), False, 'ok', False, False, ('100', '200', '300', '400', '500', '600', '700', '800', '900')),
    Font('outfit', 'Outfit', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'quiet'}), False, 'ok', False, True, ()),
    Font('montserrat', 'Montserrat', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'bold', 'corporate', 'graphic'}), False, 'ok', False, True, ()),
    Font('figtree', 'Figtree', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'corporate', 'quiet'}), False, 'ok', False, True, ()),
    Font('jakarta', 'Plus Jakarta Sans', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'corporate', 'quiet'}), False, 'ok', False, True, ()),
    Font('raleway', 'Raleway', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'classic', 'quiet'}), False, 'ok', False, True, ()),
    Font('manrope', 'Manrope', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'corporate', 'quiet'}), False, 'ok', False, True, ()),
    Font('work-sans', 'Work Sans', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'bold', 'editorial', 'corporate'}), False, 'ok', False, True, ()),
    Font('inter', 'Inter', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'bold', 'airy', 'corporate', 'editorial', 'quiet'}), True, 'ok', False, True, ()),
    Font('dm-sans', 'DM Sans', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('source-sans', 'Source Sans 3', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'heritage', 'corporate', 'classic'}), True, 'ok', False, True, ()),
    Font('lato', 'Lato', 'grotesk', (300, 400, 700), False, frozenset({'airy', 'corporate', 'classic', 'quiet'}), True, 'ok', False, False, ('100', '300', '400', '700', '900')),
)

FONT_META: dict[str, Font] = {f.id: f for f in FONT_LIST}

# Only simple sans-serif faces: ten for headings, four for running text (the `body` flag above matches BODY_FONTS).
HEADING_FONTS: tuple[str, ...] = (
    "poppins", "montserrat", "inter", "dm-sans", "manrope", "outfit", "jakarta", "work-sans", "raleway", "figtree",
)
BODY_FONTS: tuple[str, ...] = ("inter", "dm-sans", "lato", "source-sans")
