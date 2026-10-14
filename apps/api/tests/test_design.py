"""Generated designs (v2): unique per seed, always legible, coherent, adjustable, never a fixed preset."""
import json
import re
from pathlib import Path

import pytest

from app.schemas import DesignSpec
from app.services import design, prompts
from app.services.design_styles import COVER_FOR_DEVICE, STYLES, TITLE_FOR_COMPOSE
from tests.conftest import DE_FULL, create_expose

BRIEFS = [
    {},
    {"marketing": "sale", "property_type": "office building", "price": 4_200_000},
    {"marketing": "rent", "property_type": "Wohnung", "price": 1200},
    {"marketing": "sale", "property_type": "villa", "price": 2_500_000, "brand_color": "#1F6F5C"},
]


def _specs(n: int = 400):
    return [design.generate_procedural(f"seed-{i}", BRIEFS[i % len(BRIEFS)]) for i in range(n)]


def test_designs_are_unique_not_presets():
    specs = _specs(400)
    assert len({design.fingerprint(s) for s in specs}) >= 396
    assert {s.frame.device for s in specs} == {"none", "bar", "edge", "frame"}  # no triangles, no dot grids
    assert {s.cover.variant for s in specs} == {"bleed", "split", "band", "frame", "type"}
    assert {s.pages.compose for s in specs} == {"hero", "split", "statement"}  # no angled overlay panels
    assert {s.pages.rhythm for s in specs} == {"dense", "paced", "editorial"}
    assert {s.frame.title for s in specs} == {"plain", "rule", "tag", "number", "bar"}
    assert {s.pages.facts for s in specs} == {"list", "cards", "columns"}
    assert {s.pages.gallery for s in specs} == {"grid", "mosaic", "strip"}
    assert len({s.concept for s in specs}) == len(STYLES)  # every style family is reachable
    assert {s.type.heading for s in specs} == set(design.HEADING_FONTS)  # every offered heading face is used
    assert {s.type.body for s in specs} == set(design.BODY_FONTS)
    assert any(design.dc._lum(s.palette.paper) < 0.18 for s in specs)  # dark-page designs exist
    assert len({round(s.frame.margin_mm) for s in specs}) >= 8  # continuous values really vary


def test_same_seed_same_design():
    a = design.generate_procedural("abc", BRIEFS[1])
    assert a == design.generate_procedural("abc", BRIEFS[1])
    assert design.fingerprint(a) != design.fingerprint(design.generate_procedural("abd", BRIEFS[1]))


def test_designs_obey_the_hard_rules():
    for s in _specs(300):
        p = s.palette
        assert design.contrast(p.ink, p.paper) >= 7.0
        assert design.contrast(p.accent, p.paper) >= 3.2 - 0.05
        assert design.contrast("#FFFFFF", p.dark) >= 4.5 - 0.05 or design.dc._lum(p.paper) < 0.18
        assert design.dc.contrast(p.panel, p.paper) >= 1.1  # chips, cards, tiles stay visible
        assert s.type.heading in design.FONTS and s.type.body in design.BODY_OK
        hm = design.FONT_META[s.type.heading]
        assert design.pair_ok(s.type.heading, s.type.body)
        assert s.type.weight in hm.weights
        if hm.caps == "only":
            assert s.type.case == "upper"
        if hm.caps == "no":
            assert s.type.case == "none"
        if s.type.italic:
            assert hm.italic and s.type.case == "none"
        assert 9.0 <= s.type.body_pt <= 10.6
        assert not (s.frame.device == "none" and s.frame.title == "plain")
        if design.dc._lum(p.paper) < 0.18:
            assert design.contrast(p.dark, p.ink) >= 4.4
        assert 14 <= s.frame.margin_mm <= 26


def test_brand_color_anchors_the_palette():
    brand = "#1F6F5C"
    specs = [design.generate_procedural(f"b{i}", {"brand_color": brand}) for i in range(60)]
    assert all(s.palette.accent.upper() == brand for s in specs)
    assert len({design.fingerprint(s) for s in specs}) >= 58


def test_dark_brand_color_never_gets_a_dark_page():
    for i in range(80):
        s = design.generate_procedural(f"dk{i}", {"brand_color": "#1B3A57"})
        assert design.dc._lum(s.palette.paper) > 0.18
        assert s.palette.accent.upper() == "#1B3A57"
        assert s.concept != "nocturne"


def test_style_follows_the_brief():
    office = design.style_weights({"property_type": "Bürogebäude"})
    assert max(office, key=office.get) in ("slate", "swiss")
    old = design.style_weights({"year_built": 1900})
    assert max(old, key=old.get) == "heritage"


def test_designs_are_coherent_by_construction():
    specs = _specs(300)
    cover_ok = sum(1 for s in specs if s.cover.variant in dict(COVER_FOR_DEVICE[s.frame.device]))
    title_ok = sum(1 for s in specs if s.frame.title in dict(TITLE_FOR_COMPOSE[s.pages.compose]) or s.frame.title == "rule")
    assert cover_ok / len(specs) > 0.95
    assert title_ok / len(specs) > 0.9
    assert min(design.design_quality(s) for s in specs) > 60


def test_fonts_fit_the_mood_more_often_than_chance():
    hits = 0
    for i in range(300):
        s = design.generate_procedural(f"m{i}", {"property_type": "office building"})
        hits += "corporate" in design.FONT_META[s.type.heading].moods
    assert hits / 300 > 0.5


def test_repair_clamps_and_replaces_bad_values():
    raw = design.generate_procedural("x").model_dump(mode="json")
    raw["type"].update(heading="comic-sans", body="bodoni", body_pt=6, scale=3, weight=460, leading=3)
    raw["palette"].update(ink="#CCCCCC", paper="#FFFFFF", accent="#EEEEEE")
    raw["frame"].update(margin_mm=60, radius_mm=20, device_size=5)
    fixed = design.repair(raw)
    assert fixed.type.heading == "poppins" and fixed.type.body == "inter"
    assert fixed.type.body_pt == 9.0 and fixed.type.scale == 1.48 and fixed.type.leading == 1.72
    assert design.contrast(fixed.palette.ink, "#FFFFFF") >= 7.0
    assert fixed.frame.margin_mm == 26 and fixed.frame.radius_mm == 4 and fixed.frame.device_size == 1.0


def test_repair_fixes_clashing_pairs_and_unavailable_features():
    spec = design.generate_procedural("fit").model_dump(mode="json")
    # serif faces are no longer offered: an older design falls back to the default sans pair
    spec["type"].update(heading="playfair", body="lora", weight=300, case="upper", italic=True)
    fixed = design.repair(spec)
    assert (fixed.type.heading, fixed.type.body) == ("poppins", "inter")
    assert design.pair_ok(fixed.type.heading, fixed.type.body) and fixed.type.italic is False
    # a body-only face is not used for headings
    fixed = design.repair(dict(spec, type={**spec["type"], "heading": "lato", "body": "lato"}))
    assert (fixed.type.heading, fixed.type.body) == ("poppins", "lato")


def test_font_choice_is_ten_sans_headings_and_four_bodies():
    assert len(design.HEADING_FONTS) == 10 and len(design.BODY_FONTS) == 4
    assert all(design.FONT_META[f].role in ("geometric", "grotesk") for f in design.HEADING_FONTS + design.BODY_FONTS)
    assert design.pair_ok("manrope", "inter") and design.pair_ok("inter", "inter")
    assert not design.pair_ok("poppins", "poppins")  # Poppins is a heading face only
    assert not design.pair_ok("playfair", "dm-sans") and not design.pair_ok("lato", "inter")
    for i in range(60):
        t = design.generate_procedural(f"fonts-{i}").type
        assert t.heading in design.HEADING_FONTS and t.body in design.BODY_FONTS


def test_a_device_never_needs_a_plain_title_and_thin_devices_never_vanish():
    raw = design.generate_procedural("dev").model_dump(mode="json")
    raw["frame"].update(device="none", title="plain")
    assert design.repair(raw).frame.title == "rule"
    raw["frame"].update(device="bar", device_tone="panel")
    assert design.repair(raw).frame.device_tone == "accent"


def test_v1_designs_are_upgraded_keeping_colours_and_fonts():
    v1 = {
        "version": 1, "seed": "old", "name": "Old · Stone", "concept": "gallery",
        "palette": {"ink": "#2E2D2B", "paper": "#F9F7F2", "panel": "#E8E3DD", "accent": "#79644F", "dark": "#383735"},
        "type": {"heading": "raleway", "body": "inter", "scale": 1.4, "heading_weight": 400, "heading_case": "none",
                 "tracking": -0.01, "body_pt": 10.1, "leading": 1.5, "heading_italic": False, "numerals": "lining", "drop_cap": False},
        "shape": {"device": "slab", "angle": 20, "size": 0.2, "tone": "panel"},
        "grid": {"margin_mm": 20.8, "columns": 2, "gutter_mm": 7.4},
        "cover": {"variant": "masthead", "align": "left", "tone": "panel", "photo_ratio": 0.7},
        "furniture": {"head": "caps", "foot": "line", "section": "numbered"},
        "facts": "ledger", "gallery": "feature", "radius_mm": 0,
        "pages": {"compose": "classic", "rhythm": "paced", "band": "photo", "background": "tint", "text": "lead",
                  "features": "numbered", "contact": "panel", "rule": "hairline", "image": "offset", "density": "airy"},
    }
    up = design.repair(v1)
    assert up.version == 2 and up.palette.accent == "#79644F" and up.type.heading == "raleway"
    assert up.frame.device == "bar" and up.cover.variant == "frame" and up.frame.title == "number"
    assert up.pages.compose == "hero" and up.frame.background == "panel" and up.frame.image == "inset"
    assert design.coerce(v1)["version"] == 2 and design.coerce("junk") is None


def test_arrange_is_cleaned():
    raw = design.generate_procedural("arr").model_dump(mode="json")
    raw["arrange"] = {
        "order": ["facts", "facts", "BAD ID", "photo-2"],
        "offsets": {"facts.title": {"x": 500, "y": -3}, "facts.x": {"x": 1, "y": 1}, "x y.title": {"x": 1, "y": 1},
                    "description.lead": {"x": 0, "y": 0}, "legal.energy": {"x": 4, "y": 4}},
    }
    arr = design.repair(raw).arrange
    assert arr.order == ["facts", "photo-2"]
    assert {k: (v.x, v.y) for k, v in arr.offsets.items()} == {"facts.title": (70.0, -3.0), "legal.energy": (4.0, 4.0)}
    raw["arrange"] = {"order": [], "offsets": {}}
    assert design.repair(raw).arrange is None


class _Ai:
    def __init__(self, reply):
        self.reply = reply

    def generate_design(self, *, system, user):
        assert "art director" in system and "Brief" in user
        return self.reply


def test_ai_design_is_used_and_repaired():
    spec = design.generate_procedural("src").model_dump(mode="json")
    spec["name"] = "Model made"
    spec["type"]["body_pt"] = 7
    spec["arrange"] = {"order": ["facts"], "offsets": {}}  # hand edits are never taken from a model
    out = design.design_for(seed="s1", brief={}, ai=_Ai("```json\n" + json.dumps(spec) + "\n```"))
    assert out.name == "Model made" and out.seed == "s1" and out.type.body_pt == 9.0 and out.arrange is None


@pytest.mark.parametrize("reply", [None, "", "not json", '{"palette": 1}'])
def test_unusable_ai_output_falls_back_to_procedural(reply):
    out = design.design_for(seed="s2", brief={}, ai=_Ai(reply))
    assert out == design.generate_procedural("s2", {})


def test_design_language_document_is_loaded():
    doc = prompts.design_language()
    assert "Design parameters" in doc and "{{FONT_CATALOG}}" not in doc and "{{DIRECTIONS}}" not in doc
    assert "| gallery |" in doc and "| poppins |" in doc


def test_catalog_matches_the_frontend_font_catalog():
    path = Path(__file__).resolve().parents[2] / "web" / "lib" / "expose" / "font-catalog.ts"
    if not path.exists():
        pytest.skip("web app not present")
    ids = set(re.findall(r'^\s*"?([a-z-]+)"?: \{', path.read_text(), re.M))
    assert set(design.FONTS) <= ids


@pytest.fixture
def seeded(monkeypatch):
    """Option sets draw their seeds from entropy; make them a fixed sequence so these tests cannot flake."""
    import itertools

    counter = itertools.count(1)
    monkeypatch.setattr(design, "new_seed", lambda: f"fixed{next(counter):04d}")


def test_new_exposé_gets_a_design_and_can_regenerate(client, user, seeded):
    e = create_expose(client, DE_FULL)
    first = client.get(f"/api/exposes/{e['id']}").json()["style"]
    assert first["design"]["version"] == 2 and DesignSpec.model_validate(first["design"])
    r = client.post(f"/api/exposes/{e['id']}/design", json={})
    assert r.status_code == 200
    second = r.json()["design"]
    assert second["seed"] != first["design"]["seed"]
    assert design.fingerprint(second) != design.fingerprint(first["design"])
    a = client.post(f"/api/exposes/{e['id']}/design", json={"seed": "fixed"}).json()["design"]
    b = client.post(f"/api/exposes/{e['id']}/design", json={"seed": "fixed"}).json()["design"]
    assert a == b
    assert client.get(f"/api/exposes/{e['id']}").json()["style"]["design"] == b


def test_two_new_exposes_never_share_a_design(client, user):
    prints = set()
    for _ in range(8):
        e = create_expose(client, DE_FULL)
        prints.add(design.fingerprint(client.get(f"/api/exposes/{e['id']}").json()["style"]["design"]))
    assert len(prints) == 8


def test_options_are_distinct_and_varied(client, user, seeded):
    e = create_expose(client, DE_FULL)
    r = client.post(f"/api/exposes/{e['id']}/design/options", json={})
    assert r.status_code == 200
    opts = r.json()
    assert len(opts) == 6
    assert len({design.fingerprint(o) for o in opts}) == 6
    assert len({o["cover"]["variant"] for o in opts}) >= 3
    assert len({o["frame"]["device"] for o in opts}) >= 3
    assert len({o["concept"] for o in opts}) >= 4
    again = client.post(f"/api/exposes/{e['id']}/design/options", json={"count": 3}).json()
    assert len(again) == 3 and {o["seed"] for o in again}.isdisjoint({o["seed"] for o in opts})


def test_select_stores_a_repaired_design(client, user, seeded):
    e = create_expose(client, DE_FULL)
    pick = client.post(f"/api/exposes/{e['id']}/design/options", json={}).json()[2]
    r = client.post(f"/api/exposes/{e['id']}/design/select", json=pick)
    assert r.status_code == 200 and r.json()["design"] == pick
    assert client.get(f"/api/exposes/{e['id']}").json()["style"]["design"] == pick
    bad = {**pick, "type": {**pick["type"], "body_pt": 9.0, "heading": "comic-sans"}}
    assert client.post(f"/api/exposes/{e['id']}/design/select", json=bad).json()["design"]["type"]["heading"] == "poppins"
    assert client.post(f"/api/exposes/{e['id']}/design/select", json={"seed": "x"}).status_code == 422


def test_options_and_select_need_ownership(client, user):
    e = create_expose(client, DE_FULL)
    client.post("/api/auth/logout")
    assert client.post(f"/api/exposes/{e['id']}/design/options", json={}).status_code in (401, 403)


def test_patch_repairs_hand_tweaked_design(client, user, seeded):
    """Everything is adjustable from the wizard; the server repairs what comes in."""
    e = create_expose(client, DE_FULL)
    spec = client.get(f"/api/exposes/{e['id']}").json()["style"]["design"]
    spec["palette"]["ink"] = spec["palette"]["paper"]  # unreadable on purpose
    spec["type"]["heading"] = "raleway"
    spec["frame"].update(margin_mm=99, device="corner", title="tag")
    spec["pages"].update(compose="split", facts="cards")
    spec["cover"].update(variant="type", tone="accent")
    r = client.patch(f"/api/exposes/{e['id']}", json={"style": {"design": spec}})
    assert r.status_code == 200, r.text
    got = r.json()["style"]["design"]
    assert got["type"]["heading"] == "raleway"
    assert design.dc.contrast(got["palette"]["ink"], got["palette"]["paper"]) >= 4.5
    assert got["frame"]["margin_mm"] == 26 and got["frame"]["device"] == "corner" and got["frame"]["title"] == "tag"
    assert got["pages"]["compose"] == "split" and got["cover"]["variant"] == "type"


def test_arrange_is_stored_and_reset_by_a_new_design(client, user, seeded):
    e = create_expose(client, DE_FULL)
    spec = client.get(f"/api/exposes/{e['id']}").json()["style"]["design"]
    spec["arrange"] = {"order": ["facts", "photo-2"], "offsets": {"facts.title": {"x": 500, "y": -3}}}
    r = client.patch(f"/api/exposes/{e['id']}", json={"style": {"design": spec}})
    assert r.status_code == 200, r.text
    arr = r.json()["style"]["design"]["arrange"]
    assert arr["order"] == ["facts", "photo-2"] and arr["offsets"] == {"facts.title": {"x": 70.0, "y": -3.0}}
    regen = client.post(f"/api/exposes/{e['id']}/design", json={}).json()
    assert regen["design"].get("arrange") is None


def test_stored_v1_design_is_served_as_v2(client, user, db):
    """Exposés created before v2 keep their colours and fonts and render with the new renderer."""
    from app.models import Expose

    e = create_expose(client, DE_FULL)
    row = db.get(Expose, e["id"])
    style = dict(row.style)
    d = style["design"]
    style["design"] = {
        "version": 1, "seed": "old", "name": "Old", "concept": "gallery", "palette": d["palette"],
        "type": {"heading": "outfit", "body": "inter", "scale": 1.3, "heading_weight": 500, "heading_case": "upper",
                 "tracking": 0.05, "body_pt": 9.8, "leading": 1.5},
        "shape": {"device": "stripe", "angle": 20, "size": 0.3, "tone": "dark"},
        "grid": {"margin_mm": 18, "columns": 2, "gutter_mm": 6},
        "cover": {"variant": "poster", "align": "left", "tone": "dark", "photo_ratio": 0.7},
        "furniture": {"head": "minimal", "foot": "number", "section": "tab"}, "facts": "zebra", "gallery": "stack",
        "radius_mm": 0, "pages": {"compose": "split", "rhythm": "dense", "band": "none", "background": "paper",
                                  "text": "plain", "features": "chips", "contact": "minimal", "rule": "hairline",
                                  "image": "flush", "density": "regular"},
    }
    row.style = style
    db.commit()
    got = client.get(f"/api/exposes/{e['id']}").json()["style"]["design"]
    assert got["version"] == 2 and got["type"]["heading"] == "outfit" and got["frame"]["device"] == "edge"
    assert got["cover"]["variant"] == "type" and got["pages"]["compose"] == "split"


def test_hidden_pages_and_page_layouts_are_cleaned():
    raw = design.generate_procedural("lay").model_dump(mode="json")
    raw["arrange"] = {
        "hidden": ["statement", "cover", "contact", "legal", "photo-2", "BAD ID", "statement"],
        "layouts": {
            "facts": {"compose": "split", "style": "cards", "order": ["stats", "price", "price", "BAD KEY"]},
            "gallery": {"compose": "diagonal", "style": "mosaic", "order": []},  # unknown compose dropped
            "legal": {"compose": None, "style": None, "order": []},  # empty: dropped
            "x y": {"compose": "hero"},  # malformed id: dropped
        },
    }
    arr = design.repair(raw).arrange
    assert arr.hidden == ["statement", "photo-2"]  # cover, contact and legal can never be hidden
    assert set(arr.layouts) == {"facts", "gallery"}
    assert arr.layouts["facts"].order == ["stats", "price"] and arr.layouts["facts"].compose == "split"
    assert arr.layouts["gallery"].compose is None and arr.layouts["gallery"].style == "mosaic"


def test_cover_mark_is_a_choice_that_defaults_to_shown():
    raw = design.generate_procedural("mark").model_dump(mode="json")
    assert raw["cover"]["mark"] is True
    raw["cover"]["mark"] = False
    assert design.repair(raw).cover.mark is False
    del raw["cover"]["mark"]  # stored designs from before the option
    assert design.repair(raw).cover.mark is True


def test_twelve_options_are_distinct_and_cheap(client, user, seeded):
    import time

    e = create_expose(client, DE_FULL)
    t0 = time.time()
    r = client.post(f"/api/exposes/{e['id']}/design/options", json={"count": 12})
    assert r.status_code == 200
    opts = r.json()
    assert len(opts) == 12 and len({design.fingerprint(o) for o in opts}) == 12
    assert len({o["concept"] for o in opts}) >= 6  # twelve suggestions still span the style families
    assert len({o["cover"]["variant"] for o in opts}) >= 4
    assert time.time() - t0 < 2.0
    assert client.post(f"/api/exposes/{e['id']}/design/options", json={"count": 13}).status_code == 422


def test_overlay_page_family_survives_repair():
    spec = design.generate_procedural("overlay-check", BRIEFS[0]).model_dump(mode="json")
    spec["pages"]["compose"] = "overlay"
    spec["arrange"] = {"layouts": {"facts": {"compose": "overlay", "style": "list", "order": []}}}
    got = design.repair(spec).model_dump(mode="json")
    assert got["pages"]["compose"] == "overlay"
    assert got["arrange"]["layouts"]["facts"]["compose"] == "overlay"


PALETTE = {"ink": "#1C2430", "paper": "#FFFFFF", "panel": "#EDF0F4", "accent": "#2F5D8A", "dark": "#1F3550"}


def test_layout_options_share_the_palette_and_differ_in_structure(client, user, seeded):
    e = create_expose(client, DE_FULL)
    r = client.post(f"/api/exposes/{e['id']}/design/options", json={"count": 6, "palette": PALETTE})
    assert r.status_code == 200, r.text
    opts = r.json()
    assert len(opts) == 6 and all(o["palette"] == PALETTE for o in opts)
    assert {o["cover"]["variant"] for o in opts[:5]} == {"bleed", "split", "band", "frame", "type"}
    assert len({o["pages"]["compose"] for o in opts}) >= 2
    assert all(o["frame"]["device"] in ("none", "bar", "edge", "frame") for o in opts)
    assert all(o["pages"]["compose"] != "overlay" for o in opts)
    assert len({o["name"] for o in opts}) == 6 and len({o["seed"] for o in opts}) == 6
    # the same exposé gets the same layouts again, in other colours when the palette changes
    other = {**PALETTE, "accent": "#B4553A"}
    again = client.post(f"/api/exposes/{e['id']}/design/options", json={"count": 6, "palette": other}).json()
    assert [o["seed"] for o in again] == [o["seed"] for o in opts]
    assert all(o["palette"]["accent"] == "#B4553A" for o in again)
    pick = client.post(f"/api/exposes/{e['id']}/design/select", json=again[1])
    assert pick.status_code == 200 and pick.json()["design"]["palette"]["accent"] == "#B4553A"


def test_palettes_endpoint_offers_ready_made_and_own_colours(client, user, seeded):
    got = client.get("/api/design/palettes").json()
    assert got["own"] is None and len(got["palettes"]) >= 20
    assert {"name", "night", "palette"} <= set(got["palettes"][0])
    client.patch("/api/profile", json={"brand_color": "#B4553A"})
    assert client.get("/api/design/palettes").json()["own"]["accent"].upper() == "#B4553A"


def test_element_styles_are_kept_clamped_and_cleaned():
    spec = design.generate_procedural("element-styles", BRIEFS[0]).model_dump(mode="json")
    spec["arrange"] = {"styles": {
        "facts.title": {"size": 9, "weight": 690, "color": "#B4553A", "align": "center", "case": "upper"},
        "features.features": {"bg": "#EEEEEE", "radius": 99},
        "cover.price": {"size": 1.0},  # nothing set: dropped
        "cover.title": {"color": "red", "align": "justify"},  # invalid values: dropped
        "../evil.title": {"size": 1.2},  # not a page id
    }}
    got = design.repair(spec).model_dump(mode="json")["arrange"]["styles"]
    assert set(got) == {"facts.title", "features.features"}
    assert got["facts.title"] == {"size": 1.8, "weight": 700, "color": "#B4553A", "align": "center", "case": "upper",
                                  "bg": None, "radius": None}
    assert got["features.features"]["bg"] == "#EEEEEE" and got["features.features"]["radius"] == 8.0


def test_new_suggestions_give_another_set_of_layouts(client, user, seeded):
    e = create_expose(client, DE_FULL)
    url = f"/api/exposes/{e['id']}/design/options"
    first = client.post(url, json={"palette": PALETTE}).json()
    second = client.post(url, json={"palette": PALETTE, "round": 1}).json()
    assert {o["seed"] for o in first}.isdisjoint({o["seed"] for o in second})
    assert {o["cover"]["variant"] for o in second[:5]} == {"bleed", "split", "band", "frame", "type"}
    assert client.post(url, json={"palette": PALETTE, "round": 1}).json() == second  # a round is stable too
