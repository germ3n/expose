"""Design directions: coherent design systems the generator composes a brochure from.

Choosing every parameter independently gives designs that are individually valid but do not belong together.
A direction fixes the *character* (which families of cover, device, section style, type and palette go with each
other) and leaves the continuous values and the choices *within* that character to the seed. Context maps below
couple the decisions that must agree (a diagonal device wants a diagonal-ish cover, a column-led page family wants
bar/boxed section titles, ...).
"""
from __future__ import annotations

Opts = list[tuple[str, float]]

# ---- coupling maps (value of one decision -> weights for the decision that must agree with it) ------------
COVER_FOR_DEVICE: dict[str, Opts] = {
    "diagonal": [("diagonal", 4), ("quarter", 2), ("bleed", 1.5), ("band", 1)],
    "overlap": [("overlap", 4), ("quarter", 2.5), ("split", 1.5), ("tiles", 1)],
    "band": [("band", 3), ("split", 3), ("bleed", 2), ("typeset", 1), ("tiles", 1.5)],
    "corner": [("masthead", 2), ("bleed", 3), ("frame", 1.5), ("quarter", 1.5), ("tiles", 1)],
    "frame": [("frame", 4), ("window", 2), ("masthead", 2), ("bleed", 1.5)],
    "stripe": [("masthead", 2), ("typeset", 2), ("split", 2), ("band", 1.5), ("tiles", 1.5), ("bleed", 1.5)],
    "circle": [("window", 2), ("quarter", 2.5), ("masthead", 1.5), ("tiles", 1.2)],
    "slab": [("poster", 2.5), ("typeset", 2.5), ("tiles", 2), ("bleed", 1.5)],
    "arc": [("window", 2), ("quarter", 2), ("masthead", 2), ("bleed", 1.5)],
    "dots": [("typeset", 3), ("tiles", 2), ("quarter", 1.5)],
    "none": [("masthead", 3), ("typeset", 2.5), ("window", 1.6), ("poster", 2), ("bleed", 2.5), ("frame", 1), ("tiles", 1.2)],
}
SECTION_FOR_COMPOSE: dict[str, Opts] = {
    "hero": [("numbered", 3), ("rule", 2), ("tab", 1.5), ("bar", 1.5), ("plain", 1)],
    "split": [("bar", 3), ("boxed", 2), ("numbered", 2), ("tab", 1)],
    "statement": [("stack", 3), ("ghost", 3), ("numbered", 2), ("boxed", 1)],
}
FACTS_FOR_COMPOSE: dict[str, Opts] = {
    "hero": [("columns", 3), ("table", 3), ("zebra", 2), ("cards", 1.5)],
    "split": [("table", 3), ("zebra", 2), ("ledger", 2), ("columns", 1)],
    "statement": [("ledger", 3), ("columns", 3), ("cards", 2), ("table", 1)],
}
GALLERY_FOR_IMAGE: dict[str, Opts] = {
    "flush": [("mosaic", 2.5), ("feature", 2.5), ("grid", 2), ("stack", 1.5), ("strip", 1)],
    "inset": [("grid", 3), ("feature", 2.5), ("strip", 2), ("stack", 1)],
    "offset": [("stagger", 4), ("mosaic", 2), ("feature", 1.5)],
}


def _o(*pairs: tuple[str, float]) -> Opts:
    return list(pairs)


DIRECTIONS: dict[str, dict] = {
    # quiet luxury: white space, fine type, photography leads
    "gallery": dict(
        label="Gallery", mood="quiet", night=0.03,
        compose=_o(("hero", 4), ("statement", 2), ("split", 1)), rhythm=_o(("paced", 4), ("editorial", 2), ("dense", 1)),
        device=_o(("none", 4), ("frame", 2), ("corner", 1), ("arc", 1.2)),
        cover=_o(("masthead", 4), ("frame", 3), ("window", 2.5), ("typeset", 1.5), ("bleed", 1.5), ("poster", 1)),
        roles=_o(("geometric", 5), ("serif_display", 3), ("grotesk", 2)),
        weight=350, caps=0.1, italic=0.2, dropcap=0.15, oldstyle=0.3,
        head=_o(("minimal", 4), ("rule", 1.5), ("none", 1.5)), foot=_o(("number", 4), ("none", 2)),
        text=_o(("lead", 4), ("plain", 2)), features=_o(("list", 3), ("columns", 3), ("chips", 1)),
        contact=_o(("minimal", 4), ("split", 1.2)), rule=_o(("hairline", 5), ("none", 2)),
        image=_o(("flush", 4), ("inset", 2.5)), density=_o(("airy", 5), ("regular", 2)),
        band=_o(("none", 7), ("tint", 1)), background=_o(("paper", 6), ("tint", 1)),
        radius=_o(("0", 5), ("2", 1.5)),
        angle=(14, 26), size=(0.18, 0.28), margin=(16, 21), scale=(1.28, 1.46), body=(9.6, 10.2), leading=(1.52, 1.68),
    ),
    # corporate / investment: structure, diagonals, condensed type
    "slate": dict(
        label="Slate", mood="corporate", night=0.04,
        compose=_o(("split", 4), ("hero", 3), ("statement", 1)), rhythm=_o(("paced", 3), ("dense", 3), ("editorial", 1)),
        device=_o(("diagonal", 6), ("band", 2), ("corner", 1.5), ("stripe", 1.5), ("slab", 1)),
        cover=_o(("diagonal", 5), ("quarter", 2), ("split", 2), ("bleed", 2), ("band", 1.5)),
        roles=_o(("condensed", 6), ("grotesk", 2), ("geometric", 1.5)),
        weight=520, caps=0.3, italic=0.0, dropcap=0.0, oldstyle=0.0,
        head=_o(("caps", 4), ("rule", 2)), foot=_o(("number", 3), ("line", 2)),
        text=_o(("lead", 3), ("plain", 3), ("sidebar", 2)), features=_o(("columns", 4), ("numbered", 3), ("list", 2)),
        contact=_o(("panel", 4), ("split", 3)), rule=_o(("thick", 4), ("hairline", 3)),
        image=_o(("flush", 6), ("inset", 1.5)), density=_o(("regular", 5), ("tight", 2)),
        band=_o(("color", 3), ("none", 3), ("photo", 1.5)), background=_o(("paper", 6), ("alternate", 1)),
        radius=_o(("0", 8), ("1", 1)),
        angle=(24, 38), size=(0.26, 0.4), margin=(13, 18), scale=(1.24, 1.38), body=(9.4, 10.0), leading=(1.46, 1.58),
    ),
    # magazine: overlapping panels, ghost numerals, asymmetry
    "editorial": dict(
        label="Editorial", mood="editorial", night=0.1,
        compose=_o(("statement", 4), ("hero", 3), ("split", 2)), rhythm=_o(("editorial", 5), ("paced", 2)),
        device=_o(("overlap", 6), ("circle", 1.5), ("band", 1.5), ("arc", 1)),
        cover=_o(("overlap", 5), ("quarter", 3), ("split", 2.5), ("tiles", 2), ("typeset", 2)),
        roles=_o(("condensed", 4), ("geometric", 3), ("serif_display", 2.5), ("grotesk", 1.5)),
        weight=500, caps=0.25, italic=0.15, dropcap=0.15, oldstyle=0.2,
        head=_o(("minimal", 3), ("none", 2), ("caps", 1.5)), foot=_o(("number", 4)),
        text=_o(("quote", 4), ("lead", 3), ("sidebar", 1)), features=_o(("chips", 3), ("columns", 3), ("numbered", 2)),
        contact=_o(("panel", 4), ("split", 2)), rule=_o(("thick", 3), ("hairline", 3), ("none", 1)),
        image=_o(("offset", 4), ("flush", 3), ("inset", 1.5)), density=_o(("airy", 3), ("regular", 4)),
        band=_o(("photo", 3), ("none", 4), ("tint", 1)), background=_o(("paper", 4), ("tint", 2), ("alternate", 2)),
        radius=_o(("0", 7), ("2", 1)),
        angle=(14, 28), size=(0.22, 0.38), margin=(14, 19), scale=(1.3, 1.48), body=(9.4, 10.0), leading=(1.46, 1.6),
    ),
    # heritage / estate: serif, rules, frames, considered ornament
    "heritage": dict(
        label="Heritage", mood="heritage", night=0.05,
        compose=_o(("hero", 4), ("statement", 2.5), ("split", 1)), rhythm=_o(("paced", 4), ("dense", 2), ("editorial", 1.5)),
        device=_o(("frame", 6), ("stripe", 2), ("none", 1.5), ("corner", 1.2)),
        cover=_o(("frame", 5), ("window", 3), ("masthead", 2.5), ("bleed", 1.5), ("quarter", 1)),
        roles=_o(("serif_display", 7), ("serif_text", 2)),
        weight=430, caps=0.0, italic=0.3, dropcap=0.45, oldstyle=0.5,
        head=_o(("rule", 4), ("caps", 3)), foot=_o(("line", 5), ("number", 1.5)),
        text=_o(("quote", 3), ("plain", 3), ("lead", 2)), features=_o(("list", 4), ("numbered", 3)),
        contact=_o(("minimal", 3), ("panel", 2), ("split", 2)), rule=_o(("double", 5), ("hairline", 3)),
        image=_o(("inset", 5), ("flush", 2)), density=_o(("regular", 4), ("airy", 3)),
        band=_o(("none", 5), ("tint", 3)), background=_o(("paper", 4), ("tint", 3)),
        radius=_o(("0", 8)),
        angle=(14, 24), size=(0.18, 0.3), margin=(15, 20), scale=(1.26, 1.4), body=(9.6, 10.2), leading=(1.52, 1.66),
    ),
    # night luxe: dark pages, gold, big images
    "nocturne": dict(
        label="Nocturne", mood="classic", night=1.0,
        compose=_o(("hero", 4), ("statement", 3), ("split", 1.5)), rhythm=_o(("editorial", 5), ("paced", 3)),
        device=_o(("none", 3), ("frame", 2), ("slab", 1.5), ("stripe", 2), ("arc", 1)),
        cover=_o(("poster", 4), ("bleed", 3), ("typeset", 2.5), ("window", 2), ("quarter", 1.5), ("masthead", 1.5)),
        roles=_o(("serif_display", 4), ("geometric", 3), ("grotesk", 2), ("condensed", 1)),
        weight=420, caps=0.2, italic=0.3, dropcap=0.2, oldstyle=0.25,
        head=_o(("minimal", 3), ("none", 3), ("caps", 1.5)), foot=_o(("number", 4), ("none", 2)),
        text=_o(("quote", 3), ("lead", 3), ("plain", 1.5)), features=_o(("list", 3), ("columns", 3), ("numbered", 2)),
        contact=_o(("panel", 3), ("minimal", 3)), rule=_o(("hairline", 5), ("thick", 1)),
        image=_o(("flush", 5), ("inset", 2)), density=_o(("airy", 4), ("regular", 3)),
        band=_o(("none", 6), ("tint", 1)), background=_o(("paper", 6), ("tint", 1)),
        radius=_o(("0", 6), ("2", 2)),
        angle=(14, 26), size=(0.18, 0.3), margin=(15, 20), scale=(1.3, 1.48), body=(9.6, 10.2), leading=(1.52, 1.66),
    ),
    # bold graphic: big caps, thick rules, offset images
    "graphic": dict(
        label="Graphic", mood="graphic", night=0.12,
        compose=_o(("statement", 5), ("split", 2.5), ("hero", 1)), rhythm=_o(("editorial", 4), ("paced", 3), ("dense", 1)),
        device=_o(("slab", 3), ("stripe", 3), ("band", 3), ("circle", 2), ("dots", 2), ("diagonal", 1.5)),
        cover=_o(("typeset", 5), ("poster", 3.5), ("tiles", 3), ("split", 2.5), ("band", 1.5)),
        roles=_o(("condensed", 5), ("geometric", 3.5), ("grotesk", 2)),
        weight=660, caps=0.5, italic=0.0, dropcap=0.0, oldstyle=0.0,
        head=_o(("caps", 4), ("rule", 2), ("none", 1)), foot=_o(("line", 3), ("number", 3)),
        text=_o(("quote", 4), ("lead", 3), ("sidebar", 1.5)), features=_o(("chips", 4), ("numbered", 3), ("columns", 1.5)),
        contact=_o(("panel", 5), ("split", 2)), rule=_o(("thick", 6), ("double", 1)),
        image=_o(("offset", 5), ("flush", 2)), density=_o(("tight", 3), ("regular", 4)),
        band=_o(("color", 4), ("photo", 2.5), ("none", 1.5)), background=_o(("alternate", 3), ("paper", 3), ("tint", 1)),
        radius=_o(("0", 8)),
        angle=(20, 40), size=(0.24, 0.42), margin=(13, 17), scale=(1.34, 1.5), body=(9.4, 9.9), leading=(1.44, 1.56),
    ),
    # soft modern: rounded, friendly, pastel
    "soft": dict(
        label="Soft", mood="airy", night=0.02,
        compose=_o(("hero", 4), ("split", 2.5), ("statement", 1.5)), rhythm=_o(("paced", 4), ("dense", 2), ("editorial", 1.5)),
        device=_o(("circle", 3), ("arc", 3), ("none", 2), ("dots", 1.5)),
        cover=_o(("window", 4), ("quarter", 3), ("masthead", 2), ("frame", 1.5), ("tiles", 1.5)),
        roles=_o(("geometric", 6), ("grotesk", 2.5), ("serif_display", 1)),
        weight=450, caps=0.1, italic=0.1, dropcap=0.0, oldstyle=0.0,
        head=_o(("minimal", 4), ("none", 2)), foot=_o(("number", 4), ("none", 2)),
        text=_o(("lead", 4), ("plain", 3)), features=_o(("chips", 4), ("list", 3), ("columns", 2)),
        contact=_o(("minimal", 3), ("split", 2.5), ("panel", 1.5)), rule=_o(("hairline", 4), ("none", 3)),
        image=_o(("inset", 4), ("flush", 3)), density=_o(("airy", 5), ("regular", 3)),
        band=_o(("none", 6), ("tint", 2)), background=_o(("paper", 4), ("tint", 3)),
        radius=_o(("3", 4), ("4", 3), ("2", 2)),
        angle=(14, 26), size=(0.2, 0.34), margin=(15, 20), scale=(1.24, 1.4), body=(9.6, 10.2), leading=(1.55, 1.7),
    ),
    # swiss: strict grid, grotesk, hairlines, no decoration
    "swiss": dict(
        label="Grid", mood="corporate", night=0.04,
        compose=_o(("split", 4), ("statement", 3), ("hero", 1.5)), rhythm=_o(("dense", 4), ("paced", 3)),
        device=_o(("none", 4), ("band", 2), ("stripe", 2), ("slab", 1.5), ("corner", 1)),
        cover=_o(("typeset", 4), ("band", 3), ("split", 3), ("masthead", 2.5), ("bleed", 1.5)),
        roles=_o(("grotesk", 6), ("geometric", 2), ("condensed", 1.5)),
        weight=500, caps=0.15, italic=0.0, dropcap=0.0, oldstyle=0.0,
        head=_o(("rule", 3), ("minimal", 3), ("caps", 2)), foot=_o(("number", 4), ("line", 2)),
        text=_o(("sidebar", 4), ("plain", 3), ("lead", 2)), features=_o(("columns", 5), ("numbered", 3)),
        contact=_o(("split", 3), ("minimal", 3), ("panel", 1.5)), rule=_o(("hairline", 4), ("thick", 3)),
        image=_o(("flush", 6), ("inset", 1)), density=_o(("regular", 5), ("tight", 2)),
        band=_o(("none", 5), ("color", 2), ("tint", 1.5)), background=_o(("paper", 7)),
        radius=_o(("0", 9)),
        angle=(14, 26), size=(0.18, 0.3), margin=(13, 17), scale=(1.24, 1.36), body=(9.4, 10.0), leading=(1.46, 1.58),
    ),
    # coastal / resort: light, airy, arches
    "coastal": dict(
        label="Coastal", mood="airy", night=0.02,
        compose=_o(("hero", 5), ("statement", 2), ("split", 1)), rhythm=_o(("paced", 4), ("editorial", 3)),
        device=_o(("arc", 4), ("circle", 3), ("none", 2), ("frame", 1.5)),
        cover=_o(("window", 5), ("quarter", 3), ("masthead", 2), ("poster", 1.5)),
        roles=_o(("geometric", 4), ("serif_display", 4), ("grotesk", 1.5)),
        weight=380, caps=0.1, italic=0.25, dropcap=0.1, oldstyle=0.2,
        head=_o(("minimal", 4), ("none", 3)), foot=_o(("number", 4), ("none", 2)),
        text=_o(("lead", 4), ("quote", 2), ("plain", 2)), features=_o(("list", 3), ("chips", 3), ("columns", 2)),
        contact=_o(("minimal", 3), ("split", 3)), rule=_o(("hairline", 4), ("none", 3)),
        image=_o(("inset", 3), ("flush", 4)), density=_o(("airy", 5), ("regular", 2)),
        band=_o(("none", 6), ("tint", 2), ("photo", 1)), background=_o(("paper", 5), ("tint", 2)),
        radius=_o(("2", 3), ("3", 3), ("0", 2)),
        angle=(14, 26), size=(0.2, 0.34), margin=(15, 20), scale=(1.26, 1.42), body=(9.6, 10.2), leading=(1.54, 1.68),
    ),
    # urban loft: dark ink, concrete, condensed, tiles
    "loft": dict(
        label="Loft", mood="bold", night=0.25,
        compose=_o(("statement", 3.5), ("split", 3), ("hero", 2)), rhythm=_o(("paced", 3), ("editorial", 3), ("dense", 1.5)),
        device=_o(("slab", 3), ("stripe", 3), ("band", 2.5), ("none", 2), ("diagonal", 1.5)),
        cover=_o(("tiles", 4), ("poster", 3.5), ("typeset", 3), ("split", 2), ("bleed", 2)),
        roles=_o(("condensed", 5), ("grotesk", 3), ("geometric", 1.5)),
        weight=600, caps=0.4, italic=0.0, dropcap=0.0, oldstyle=0.0,
        head=_o(("caps", 3), ("minimal", 2.5), ("rule", 1.5)), foot=_o(("number", 3), ("line", 2)),
        text=_o(("lead", 3), ("quote", 3), ("sidebar", 2)), features=_o(("numbered", 3), ("columns", 3), ("chips", 2)),
        contact=_o(("panel", 5), ("split", 2)), rule=_o(("thick", 5), ("hairline", 2)),
        image=_o(("flush", 5), ("offset", 3)), density=_o(("regular", 4), ("tight", 3)),
        band=_o(("color", 3), ("photo", 2.5), ("none", 2)), background=_o(("paper", 4), ("alternate", 2), ("tint", 1)),
        radius=_o(("0", 9)),
        angle=(20, 36), size=(0.22, 0.4), margin=(13, 18), scale=(1.3, 1.46), body=(9.4, 10.0), leading=(1.44, 1.58),
    ),
    # botanic: organic, greens, arches, serif italics
    "botanic": dict(
        label="Botanic", mood="classic", night=0.08,
        compose=_o(("hero", 4.5), ("split", 2), ("statement", 1.5)), rhythm=_o(("paced", 4), ("editorial", 3), ("dense", 1)),
        device=_o(("arc", 4), ("circle", 3), ("frame", 1.5), ("none", 2)),
        cover=_o(("window", 5), ("quarter", 3), ("frame", 2), ("masthead", 2)),
        roles=_o(("serif_display", 5), ("serif_text", 2), ("geometric", 2)),
        weight=420, caps=0.0, italic=0.35, dropcap=0.35, oldstyle=0.4,
        head=_o(("minimal", 3), ("rule", 2), ("none", 2)), foot=_o(("number", 3), ("line", 2)),
        text=_o(("lead", 3), ("quote", 3), ("plain", 2)), features=_o(("list", 4), ("chips", 2), ("numbered", 2)),
        contact=_o(("minimal", 3), ("panel", 2), ("split", 2)), rule=_o(("hairline", 4), ("none", 2)),
        image=_o(("inset", 3), ("flush", 3), ("offset", 1.5)), density=_o(("airy", 4), ("regular", 3)),
        band=_o(("none", 5), ("tint", 2), ("photo", 1.5)), background=_o(("paper", 4), ("tint", 3)),
        radius=_o(("2", 3), ("3", 3), ("0", 2)),
        angle=(14, 26), size=(0.2, 0.34), margin=(15, 20), scale=(1.26, 1.42), body=(9.6, 10.2), leading=(1.54, 1.68),
    ),
}

BLURBS: dict[str, str] = {
    "gallery": "Quiet luxury. Generous white space, fine type, photography leads; paced with full-bleed photo pages.",
    "slate": "Corporate and investment. Structured: diagonal cuts, condensed type, strong rules, column-led pages.",
    "editorial": "Magazine. Overlapping panels, ghost numerals, pull quotes, asymmetric image play, editorial rhythm.",
    "heritage": "Estates and period buildings. Display serifs, double rules, frames, drop caps, old-style numerals.",
    "nocturne": "Night luxe. Dark pages, one warm accent, big photography, chapter openers, light type.",
    "graphic": "Bold and graphic. Big capitals, thick rules, offset images, typeset covers, high contrast.",
    "soft": "Friendly and modern. Rounded, pastel, airy; chips and arches; family homes and rentals.",
    "swiss": "Strict grid. Grotesk type, hairlines, almost no decoration; clarity above all.",
    "coastal": "Resort and coastal. Light and airy, arches and circles, serif italics.",
    "loft": "Urban loft. Dark ink and concrete, condensed type, tiles and slabs.",
    "botanic": "Organic and green. Arches, serif italics, greens, generous margins.",
}
