"""Font catalog for generated designs: one entry per font with the facts the generator needs to make a font FIT the design.

Generated once from the Google Fonts metadata that ships with next/font; edit moods / flags here, then run
`scripts/gen_font_catalog.py` to refresh the frontend files. `moods` are the design moods the font suits (see
services/design.py MOODS); `body` says whether it is good for running text; `caps` whether the heading may be set in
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
    Font('fira-condensed', 'Fira Sans Condensed', 'condensed', (300, 400, 500, 600, 700), False, frozenset({'bold', 'corporate', 'graphic'}), True, 'ok', False, False, ('100', '200', '300', '400', '500', '600', '700', '800', '900')),
    Font('barlow-condensed', 'Barlow Condensed', 'condensed', (300, 400, 500, 600, 700), False, frozenset({'bold', 'editorial', 'graphic'}), False, 'ok', False, False, ('100', '200', '300', '400', '500', '600', '700', '800', '900')),
    Font('archivo-narrow', 'Archivo Narrow', 'condensed', (400, 500, 600, 700), False, frozenset({'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('oswald', 'Oswald', 'condensed', (300, 400, 500, 600, 700), False, frozenset({'bold', 'graphic'}), False, 'ok', False, True, ()),
    Font('bebas-neue', 'Bebas Neue', 'condensed', (400,), False, frozenset({'bold', 'graphic'}), False, 'only', False, False, ('400',)),
    Font('roboto-condensed', 'Roboto Condensed', 'condensed', (300, 400, 500, 600, 700), False, frozenset({'corporate'}), True, 'ok', False, True, ()),
    Font('sofia-condensed', 'Sofia Sans Condensed', 'condensed', (300, 400, 500, 600, 700), False, frozenset({'editorial', 'corporate'}), True, 'ok', False, True, ()),
    Font('barlow-semi', 'Barlow Semi Condensed', 'condensed', (300, 400, 500, 600, 700), False, frozenset({'editorial', 'corporate'}), True, 'ok', False, False, ('100', '200', '300', '400', '500', '600', '700', '800', '900')),
    Font('poppins', 'Poppins', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'bold', 'corporate', 'quiet'}), True, 'ok', False, False, ('100', '200', '300', '400', '500', '600', '700', '800', '900')),
    Font('outfit', 'Outfit', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'quiet'}), True, 'ok', False, True, ()),
    Font('jost', 'Jost', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'classic', 'quiet'}), True, 'ok', False, True, ()),
    Font('montserrat', 'Montserrat', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'bold', 'corporate', 'graphic'}), True, 'ok', False, True, ()),
    Font('figtree', 'Figtree', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('sora', 'Sora', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'bold', 'corporate', 'graphic'}), True, 'ok', False, True, ()),
    Font('syne', 'Syne', 'geometric', (400, 500, 600, 700), False, frozenset({'editorial', 'graphic'}), False, 'ok', False, True, ()),
    Font('jakarta', 'Plus Jakarta Sans', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('urbanist', 'Urbanist', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'quiet'}), True, 'ok', False, True, ()),
    Font('lexend', 'Lexend', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('red-hat', 'Red Hat Display', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'bold', 'editorial', 'corporate'}), True, 'ok', False, True, ()),
    Font('josefin', 'Josefin Sans', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'classic', 'quiet', 'heritage'}), False, 'ok', False, True, ()),
    Font('raleway', 'Raleway', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'classic', 'quiet'}), True, 'ok', False, True, ()),
    Font('unbounded', 'Unbounded', 'geometric', (300, 400, 500, 600, 700), False, frozenset({'bold', 'graphic'}), False, 'ok', False, True, ()),
    Font('manrope', 'Manrope', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('work-sans', 'Work Sans', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'bold', 'editorial', 'corporate'}), True, 'ok', False, True, ()),
    Font('inter', 'Inter', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'bold', 'airy', 'corporate', 'editorial', 'quiet'}), True, 'ok', False, True, ()),
    Font('dm-sans', 'DM Sans', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('source-sans', 'Source Sans 3', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'heritage', 'corporate', 'classic'}), True, 'ok', False, True, ()),
    Font('lato', 'Lato', 'grotesk', (300, 400, 700), False, frozenset({'airy', 'corporate', 'classic', 'quiet'}), True, 'ok', False, False, ('100', '300', '400', '700', '900')),
    Font('bricolage', 'Bricolage Grotesque', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'bold', 'editorial', 'graphic'}), True, 'ok', False, True, ()),
    Font('space-grotesk', 'Space Grotesk', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'bold', 'corporate', 'graphic'}), True, 'ok', False, True, ()),
    Font('albert-sans', 'Albert Sans', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'airy', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('hanken', 'Hanken Grotesk', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'editorial', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('instrument-sans', 'Instrument Sans', 'grotesk', (400, 500, 600, 700), False, frozenset({'editorial', 'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('onest', 'Onest', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'corporate', 'quiet'}), True, 'ok', False, True, ()),
    Font('ibm-plex', 'IBM Plex Sans', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'corporate', 'graphic'}), True, 'ok', False, True, ()),
    Font('public-sans', 'Public Sans', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'corporate', 'classic'}), True, 'ok', False, True, ()),
    Font('karla', 'Karla', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'airy', 'editorial', 'quiet'}), True, 'ok', False, True, ()),
    Font('schibsted', 'Schibsted Grotesk', 'grotesk', (400, 500, 600, 700), False, frozenset({'bold', 'editorial', 'graphic'}), True, 'ok', False, True, ()),
    Font('libre-franklin', 'Libre Franklin', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'heritage', 'editorial', 'corporate', 'classic'}), True, 'ok', False, True, ()),
    Font('archivo', 'Archivo', 'grotesk', (300, 400, 500, 600, 700), False, frozenset({'bold', 'corporate', 'graphic'}), True, 'ok', False, True, ()),
    Font('playfair', 'Playfair Display', 'serif_display', (400, 500, 600, 700), True, frozenset({'heritage', 'editorial', 'classic'}), False, 'no', True, True, ()),
    Font('fraunces', 'Fraunces', 'serif_display', (300, 400, 500, 600, 700), True, frozenset({'airy', 'editorial', 'classic'}), False, 'no', False, True, ()),
    Font('cormorant', 'Cormorant Garamond', 'serif_display', (300, 400, 500, 600, 700), True, frozenset({'heritage', 'airy', 'classic', 'quiet'}), False, 'no', False, True, ()),
    Font('bodoni', 'Bodoni Moda', 'serif_display', (400, 500, 600, 700), True, frozenset({'heritage', 'editorial', 'classic'}), False, 'no', False, True, ()),
    Font('dm-serif', 'DM Serif Display', 'serif_display', (400,), True, frozenset({'heritage', 'editorial', 'classic', 'bold'}), False, 'no', False, False, ('400',)),
    Font('instrument-serif', 'Instrument Serif', 'serif_display', (400,), True, frozenset({'airy', 'editorial', 'classic', 'quiet'}), False, 'no', False, False, ('400',)),
    Font('marcellus', 'Marcellus', 'serif_display', (400,), False, frozenset({'heritage', 'airy', 'classic'}), False, 'ok', False, False, ('400',)),
    Font('prata', 'Prata', 'serif_display', (400,), False, frozenset({'heritage', 'editorial', 'classic'}), False, 'no', False, False, ('400',)),
    Font('italiana', 'Italiana', 'serif_display', (400,), False, frozenset({'airy', 'classic', 'quiet'}), False, 'ok', False, False, ('400',)),
    Font('cinzel', 'Cinzel', 'serif_display', (400, 500, 600, 700), False, frozenset({'heritage', 'classic'}), False, 'only', False, True, ()),
    Font('gloock', 'Gloock', 'serif_display', (400,), False, frozenset({'bold', 'editorial', 'classic'}), False, 'no', False, False, ('400',)),
    Font('young-serif', 'Young Serif', 'serif_display', (400,), False, frozenset({'heritage', 'editorial', 'bold'}), False, 'no', False, False, ('400',)),
    Font('libre-caslon', 'Libre Caslon Display', 'serif_display', (400,), False, frozenset({'heritage', 'editorial', 'airy', 'classic'}), False, 'no', False, False, ('400',)),
    Font('bellefair', 'Bellefair', 'serif_display', (400,), False, frozenset({'airy', 'classic', 'heritage'}), False, 'ok', False, False, ('400',)),
    Font('abril', 'Abril Fatface', 'serif_display', (400,), False, frozenset({'bold', 'graphic', 'heritage'}), False, 'no', False, False, ('400',)),
    Font('libre-baskerville', 'Libre Baskerville', 'serif_text', (400, 500, 600, 700), True, frozenset({'heritage', 'classic'}), True, 'no', False, True, ()),
    Font('lora', 'Lora', 'serif_text', (400, 500, 600, 700), True, frozenset({'heritage', 'editorial', 'classic', 'quiet'}), True, 'no', False, True, ()),
    Font('newsreader', 'Newsreader', 'serif_text', (300, 400, 500, 600, 700), True, frozenset({'editorial', 'classic', 'quiet'}), True, 'no', True, True, ()),
    Font('eb-garamond', 'EB Garamond', 'serif_text', (400, 500, 600, 700), True, frozenset({'heritage', 'airy', 'classic'}), True, 'no', True, True, ()),
    Font('source-serif', 'Source Serif 4', 'serif_text', (300, 400, 500, 600, 700), True, frozenset({'editorial', 'corporate', 'classic'}), True, 'no', True, True, ()),
    Font('crimson', 'Crimson Pro', 'serif_text', (300, 400, 500, 600, 700), True, frozenset({'heritage', 'editorial', 'classic'}), True, 'no', True, True, ()),
    Font('literata', 'Literata', 'serif_text', (300, 400, 500, 600, 700), True, frozenset({'editorial', 'classic', 'quiet'}), True, 'no', True, True, ()),
    Font('spectral', 'Spectral', 'serif_text', (300, 400, 500, 600, 700), True, frozenset({'airy', 'editorial', 'classic'}), True, 'no', True, False, ('200', '300', '400', '500', '600', '700', '800')),
    Font('cardo', 'Cardo', 'serif_text', (400, 700), True, frozenset({'heritage', 'classic'}), True, 'no', True, False, ('400', '700')),
    Font('dm-serif-text', 'DM Serif Text', 'serif_text', (400,), True, frozenset({'heritage', 'classic'}), False, 'no', False, False, ('400',)),
)

FONT_META: dict[str, Font] = {f.id: f for f in FONT_LIST}
