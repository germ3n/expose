"""Style families the generator composes a brochure from (v2).

A family fixes the *character*: which type roles, page family, cover, device and page-title styles go together,
and the ranges of the continuous values. The seed decides everything within it. Every option listed here is one
the renderer handles at any value (see apps/web/components/expose/d2), so a family can only produce valid pages.
"""
from __future__ import annotations

Opts = list[tuple[str, float]]


def _o(*pairs: tuple[str, float]) -> Opts:
    return list(pairs)


# decisions that must agree: device -> covers that sit well with it
COVER_FOR_DEVICE: dict[str, Opts] = {
    "none": [("bleed", 3), ("frame", 3), ("band", 2), ("type", 2), ("split", 2)],
    "bar": [("split", 3), ("band", 3), ("type", 3), ("bleed", 2)],
    "edge": [("split", 3), ("type", 3), ("band", 2.5), ("bleed", 2)],
    "corner": [("bleed", 3), ("frame", 2.5), ("band", 2), ("split", 1.5)],
    "frame": [("frame", 4), ("bleed", 2.5), ("band", 1.5)],
    "dots": [("type", 3), ("band", 2.5), ("frame", 2), ("split", 2)],
}
# page-title styles that suit each page family
TITLE_FOR_COMPOSE: dict[str, Opts] = {
    "hero": [("plain", 2), ("rule", 3), ("number", 3), ("tag", 1.5), ("bar", 1.5)],
    "split": [("bar", 3), ("number", 3), ("rule", 2), ("tag", 2), ("plain", 1)],
    "statement": [("number", 3), ("tag", 2), ("plain", 3), ("rule", 2), ("bar", 1)],
    # photo page with angled panels: the title sits on the light panel
    "overlay": [("bar", 3), ("number", 3), ("rule", 2.5), ("tag", 2), ("plain", 1.5)],
}
FACTS_FOR_COMPOSE: dict[str, Opts] = {
    "hero": [("columns", 3), ("list", 3), ("cards", 2)],
    "split": [("list", 4), ("cards", 2), ("columns", 1)],
    "statement": [("columns", 3), ("cards", 3), ("list", 2)],
    "overlay": [("list", 4), ("cards", 2), ("columns", 1)],  # a narrow text column, like split
}
GALLERY_FOR_IMAGE: dict[str, Opts] = {
    "flush": [("mosaic", 3), ("grid", 2.5), ("strip", 1.5)],
    "inset": [("grid", 3), ("mosaic", 2.5), ("strip", 1.5)],
}

STYLES: dict[str, dict] = {
    # quiet luxury: white space, fine type, photography leads
    "gallery": dict(
        label="Gallery", mood="quiet", night=0.03,
        roles=_o(("geometric", 5), ("serif_display", 3), ("grotesk", 2)),
        weight=350, caps=0.1, italic=0.2,
        compose=_o(("hero", 4), ("statement", 2), ("split", 1), ("overlay", 1)), rhythm=_o(("paced", 4), ("editorial", 2), ("dense", 1)),
        device=_o(("none", 4), ("frame", 2), ("corner", 1.2)), tone=_o(("accent", 3), ("panel", 2), ("dark", 1)),
        cover=_o(("frame", 3), ("bleed", 3), ("band", 1.5), ("type", 1)),
        title=_o(("plain", 4), ("rule", 3), ("number", 1)), head=_o(("minimal", 4), ("rule", 1), ("none", 1.5)),
        foot=_o(("number", 4), ("none", 2)), features=_o(("list", 3), ("columns", 3), ("chips", 1)),
        image=_o(("flush", 4), ("inset", 2.5)), density=_o(("airy", 5), ("regular", 2)),
        radius=_o(("0", 5), ("2", 1.5)), margin=(19, 25), scale=(1.28, 1.44), body=(9.6, 10.2), leading=(1.52, 1.66),
    ),
    # corporate / investment: structure, condensed type
    "slate": dict(
        label="Slate", mood="corporate", night=0.04,
        roles=_o(("condensed", 6), ("grotesk", 2), ("geometric", 1.5)),
        weight=520, caps=0.3, italic=0.0,
        compose=_o(("split", 4), ("hero", 3), ("statement", 1), ("overlay", 2)), rhythm=_o(("paced", 3), ("dense", 3), ("editorial", 1)),
        device=_o(("edge", 4), ("bar", 4), ("corner", 1.5), ("none", 1)), tone=_o(("accent", 3), ("dark", 3)),
        cover=_o(("split", 4), ("band", 3), ("bleed", 2)),
        title=_o(("bar", 4), ("number", 3), ("rule", 2)), head=_o(("rule", 3), ("minimal", 2)),
        foot=_o(("rule", 3), ("number", 3)), features=_o(("columns", 4), ("list", 2), ("chips", 1.5)),
        image=_o(("flush", 6), ("inset", 1.5)), density=_o(("regular", 5), ("tight", 2)),
        radius=_o(("0", 8), ("1", 1)), margin=(15, 19), scale=(1.24, 1.36), body=(9.4, 10.0), leading=(1.46, 1.58),
    ),
    # magazine: asymmetry, big numerals
    "editorial": dict(
        label="Editorial", mood="editorial", night=0.1,
        roles=_o(("condensed", 4), ("geometric", 3), ("serif_display", 2.5), ("grotesk", 1.5)),
        weight=500, caps=0.25, italic=0.15,
        compose=_o(("statement", 4), ("hero", 3), ("split", 2), ("overlay", 1)), rhythm=_o(("editorial", 5), ("paced", 2)),
        device=_o(("dots", 2), ("corner", 2), ("none", 3), ("bar", 2)), tone=_o(("accent", 3), ("dark", 2), ("panel", 1.5)),
        cover=_o(("type", 3), ("band", 3), ("split", 2.5), ("bleed", 2)),
        title=_o(("number", 4), ("tag", 2.5), ("plain", 2)), head=_o(("minimal", 3), ("none", 2)),
        foot=_o(("number", 4)), features=_o(("chips", 3), ("columns", 3), ("list", 1.5)),
        image=_o(("flush", 3), ("inset", 2.5)), density=_o(("airy", 3), ("regular", 4)),
        radius=_o(("0", 7), ("2", 1)), margin=(16, 21), scale=(1.3, 1.46), body=(9.4, 10.0), leading=(1.46, 1.6),
    ),
    # heritage / estate: serif, rules, frames
    "heritage": dict(
        label="Heritage", mood="heritage", night=0.05,
        roles=_o(("serif_display", 7), ("serif_text", 2)),
        weight=430, caps=0.0, italic=0.3,
        compose=_o(("hero", 4), ("statement", 2.5), ("split", 1)), rhythm=_o(("paced", 4), ("dense", 2), ("editorial", 1.5)),
        device=_o(("frame", 6), ("edge", 1.5), ("none", 1.5)), tone=_o(("accent", 3), ("dark", 2), ("panel", 1)),
        cover=_o(("frame", 5), ("bleed", 2), ("band", 1.5)),
        title=_o(("rule", 4), ("plain", 3), ("number", 1)), head=_o(("rule", 4), ("minimal", 2)),
        foot=_o(("rule", 4), ("number", 2)), features=_o(("list", 4), ("columns", 2)),
        image=_o(("inset", 5), ("flush", 2)), density=_o(("regular", 4), ("airy", 3)),
        radius=_o(("0", 8)), margin=(17, 22), scale=(1.26, 1.4), body=(9.6, 10.2), leading=(1.52, 1.66),
    ),
    # night luxe: dark pages, big images
    "nocturne": dict(
        label="Nocturne", mood="classic", night=1.0,
        roles=_o(("serif_display", 4), ("geometric", 3), ("grotesk", 2), ("condensed", 1)),
        weight=420, caps=0.2, italic=0.3,
        compose=_o(("hero", 4), ("statement", 3), ("split", 1.5), ("overlay", 2.5)), rhythm=_o(("editorial", 5), ("paced", 3)),
        device=_o(("none", 3), ("frame", 2), ("bar", 2), ("corner", 1)), tone=_o(("accent", 4), ("panel", 2)),
        cover=_o(("bleed", 4), ("type", 2.5), ("frame", 2), ("band", 1.5)),
        title=_o(("plain", 3), ("rule", 3), ("number", 2)), head=_o(("minimal", 3), ("none", 3)),
        foot=_o(("number", 4), ("none", 2)), features=_o(("list", 3), ("columns", 3)),
        image=_o(("flush", 5), ("inset", 2)), density=_o(("airy", 4), ("regular", 3)),
        radius=_o(("0", 7), ("2", 1)), margin=(17, 23), scale=(1.3, 1.46), body=(9.5, 10.1), leading=(1.5, 1.64),
    ),
    # bold graphic: big blocks, strong type
    "graphic": dict(
        label="Graphic", mood="graphic", night=0.04,
        roles=_o(("condensed", 5), ("geometric", 3), ("grotesk", 1.5)),
        weight=650, caps=0.55, italic=0.0,
        compose=_o(("split", 3), ("statement", 3), ("hero", 2), ("overlay", 3)), rhythm=_o(("paced", 4), ("editorial", 2)),
        device=_o(("bar", 3), ("edge", 3), ("dots", 2), ("corner", 2)), tone=_o(("accent", 5), ("dark", 2)),
        cover=_o(("type", 4), ("split", 3), ("band", 2.5), ("bleed", 1.5)),
        title=_o(("bar", 3), ("tag", 3), ("number", 3)), head=_o(("minimal", 3), ("rule", 1.5)),
        foot=_o(("number", 4), ("rule", 1)), features=_o(("chips", 3), ("columns", 3)),
        image=_o(("flush", 6), ("inset", 1.5)), density=_o(("regular", 5), ("airy", 2)),
        radius=_o(("0", 6), ("2", 1.5)), margin=(15, 20), scale=(1.3, 1.46), body=(9.4, 10.0), leading=(1.44, 1.56),
    ),
    # soft / friendly: rounded, light, airy
    "soft": dict(
        label="Soft", mood="airy", night=0.02,
        roles=_o(("geometric", 5), ("grotesk", 3), ("serif_display", 1)),
        weight=400, caps=0.0, italic=0.1,
        compose=_o(("hero", 4), ("split", 3), ("statement", 1.5)), rhythm=_o(("paced", 3), ("dense", 3), ("editorial", 1)),
        device=_o(("dots", 3), ("corner", 3), ("none", 3)), tone=_o(("accent", 3), ("panel", 3)),
        cover=_o(("band", 3), ("frame", 3), ("bleed", 3), ("split", 1.5)),
        title=_o(("tag", 3), ("plain", 3), ("number", 2)), head=_o(("minimal", 3), ("none", 2)),
        foot=_o(("number", 4), ("none", 1.5)), features=_o(("chips", 4), ("list", 2)),
        image=_o(("inset", 5), ("flush", 2)), density=_o(("airy", 4), ("regular", 3)),
        radius=_o(("3", 3), ("2", 3), ("4", 1)), margin=(17, 22), scale=(1.26, 1.4), body=(9.6, 10.2), leading=(1.5, 1.64),
    ),
    # swiss: grid, functional
    "swiss": dict(
        label="Swiss", mood="corporate", night=0.03,
        roles=_o(("grotesk", 5), ("geometric", 3), ("condensed", 1.5)),
        weight=500, caps=0.1, italic=0.0,
        compose=_o(("split", 4), ("hero", 3), ("statement", 1.5), ("overlay", 2.5)), rhythm=_o(("dense", 4), ("paced", 3)),
        device=_o(("bar", 3), ("edge", 3), ("none", 3)), tone=_o(("accent", 4), ("dark", 2)),
        cover=_o(("split", 3), ("type", 3), ("band", 3), ("bleed", 1)),
        title=_o(("number", 4), ("rule", 3), ("bar", 2)), head=_o(("rule", 4), ("minimal", 2)),
        foot=_o(("rule", 3), ("number", 3)), features=_o(("columns", 4), ("list", 3)),
        image=_o(("flush", 5), ("inset", 2)), density=_o(("regular", 5), ("tight", 2)),
        radius=_o(("0", 9)), margin=(16, 20), scale=(1.24, 1.36), body=(9.4, 10.0), leading=(1.46, 1.58),
    ),
    # coastal: light, air, blue/sand
    "coastal": dict(
        label="Coastal", mood="airy", night=0.02,
        roles=_o(("geometric", 5), ("grotesk", 3), ("serif_display", 1.5)),
        weight=380, caps=0.05, italic=0.1,
        compose=_o(("hero", 4), ("split", 2.5), ("statement", 1.5), ("overlay", 1.5)), rhythm=_o(("paced", 4), ("dense", 2), ("editorial", 1)),
        device=_o(("corner", 3), ("dots", 2), ("frame", 2), ("none", 3)), tone=_o(("accent", 3), ("panel", 3)),
        cover=_o(("bleed", 4), ("band", 3), ("frame", 2)),
        title=_o(("plain", 4), ("tag", 2), ("rule", 2)), head=_o(("minimal", 3), ("none", 2)),
        foot=_o(("number", 4), ("none", 1)), features=_o(("chips", 3), ("list", 3)),
        image=_o(("flush", 4), ("inset", 3)), density=_o(("airy", 5), ("regular", 2)),
        radius=_o(("0", 4), ("2", 2), ("3", 1.5)), margin=(18, 23), scale=(1.26, 1.4), body=(9.6, 10.2), leading=(1.52, 1.66),
    ),
    # loft: urban, raw, condensed
    "loft": dict(
        label="Loft", mood="bold", night=0.2,
        roles=_o(("condensed", 4), ("grotesk", 3), ("geometric", 2)),
        weight=580, caps=0.4, italic=0.0,
        compose=_o(("statement", 4), ("split", 3), ("hero", 2), ("overlay", 2.5)), rhythm=_o(("paced", 4), ("editorial", 3)),
        device=_o(("bar", 3), ("edge", 3), ("none", 2)), tone=_o(("accent", 4), ("dark", 3)),
        cover=_o(("type", 4), ("bleed", 3), ("split", 2.5)),
        title=_o(("tag", 3), ("bar", 3), ("number", 2)), head=_o(("minimal", 3), ("rule", 2)),
        foot=_o(("number", 3), ("rule", 2)), features=_o(("columns", 4), ("chips", 2)),
        image=_o(("flush", 6), ("inset", 1)), density=_o(("regular", 5), ("tight", 2)),
        radius=_o(("0", 8)), margin=(15, 20), scale=(1.28, 1.42), body=(9.4, 10.0), leading=(1.44, 1.56),
    ),
    # botanic: natural, serif, green
    "botanic": dict(
        label="Botanic", mood="quiet", night=0.06,
        roles=_o(("serif_display", 4), ("geometric", 3), ("grotesk", 1.5)),
        weight=400, caps=0.05, italic=0.25,
        compose=_o(("hero", 4), ("statement", 2.5), ("split", 1.5)), rhythm=_o(("paced", 4), ("editorial", 2), ("dense", 1.5)),
        device=_o(("frame", 3), ("corner", 3), ("dots", 2), ("none", 2)), tone=_o(("accent", 3), ("panel", 2), ("dark", 1.5)),
        cover=_o(("frame", 3), ("band", 3), ("bleed", 3)),
        title=_o(("rule", 3), ("plain", 3), ("number", 2)), head=_o(("minimal", 3), ("rule", 2)),
        foot=_o(("number", 3), ("rule", 2)), features=_o(("list", 3), ("chips", 3), ("columns", 1.5)),
        image=_o(("inset", 4), ("flush", 3)), density=_o(("airy", 4), ("regular", 3)),
        radius=_o(("0", 4), ("2", 2), ("3", 1.5)), margin=(17, 22), scale=(1.26, 1.4), body=(9.6, 10.2), leading=(1.52, 1.66),
    ),
}

BLURBS = {
    "gallery": "quiet luxury: white space, fine type, photography leads",
    "slate": "corporate / investment: structure, condensed type, strong edges",
    "editorial": "magazine: asymmetry, big numerals, statement pages",
    "heritage": "estate: serif type, rules and frames, calm rhythm",
    "nocturne": "night luxe: dark pages, accent colour, large images",
    "graphic": "bold: heavy condensed type, accent blocks, tags",
    "soft": "friendly: rounded corners, light colour, chips and cards",
    "swiss": "functional grid: numbered sections, hairline rules",
    "coastal": "light and airy: soft blues and sand, generous margins",
    "loft": "urban: raw, condensed, high-contrast",
    "botanic": "natural: serif headings, greens, inset photography",
}
