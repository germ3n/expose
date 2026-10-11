"""Generated designs: unique per seed, always legible, anchored on the brand color, never a fixed preset."""
import json
import re
from pathlib import Path

import pytest

from app.schemas import DesignSpec
from app.services import design, prompts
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
    prints = {design.fingerprint(s) for s in specs}
    assert len(prints) >= 396  # effectively every seed gives a different design
    assert {s.shape.device for s in specs} == {
        "diagonal", "overlap", "band", "corner", "frame", "stripe", "circle", "slab", "arc", "dots", "none"}
    assert {s.cover.variant for s in specs} == {
        "bleed", "diagonal", "overlap", "split", "frame", "band", "masthead", "quarter", "poster", "window",
        "tiles", "typeset"}
    assert len({s.type.heading for s in specs}) >= 40
    assert len({s.type.body for s in specs}) >= 25
    # whole-document composition varies too, not just the cover
    assert {s.pages.band for s in specs} == {"none"}  # studio pages carry their own header
    assert {s.pages.text for s in specs} == {"plain", "lead", "quote", "sidebar"}
    assert {s.pages.contact for s in specs} == {"minimal", "panel", "split"}
    assert {s.facts for s in specs} == {"table", "columns", "cards", "ledger", "zebra"}
    assert {s.pages.compose for s in specs} == {"hero", "split", "statement"}
    assert {s.pages.rhythm for s in specs} == {"dense", "paced", "editorial"}
    assert len({s.concept for s in specs}) == 11  # every direction is reachable
    assert {s.gallery for s in specs} == {"grid", "stagger", "feature", "mosaic", "strip", "stack"}
    assert {s.furniture.section for s in specs} >= {"bar", "boxed", "tab", "stack", "ghost"}
    assert any(design._lum(s.palette.paper) < 0.18 for s in specs)  # dark-page designs exist
    assert len({round(s.shape.angle) for s in specs}) >= 15  # continuous parameters really vary


def test_same_seed_same_design():
    a = design.generate_procedural("abc", BRIEFS[1])
    b = design.generate_procedural("abc", BRIEFS[1])
    assert a == b
    assert design.fingerprint(a) != design.fingerprint(design.generate_procedural("abd", BRIEFS[1]))


def test_designs_obey_the_hard_rules():
    for s in _specs(300):
        p = s.palette
        assert design.contrast(p.ink, p.paper) >= 7.0
        assert design.contrast(p.accent, p.paper) >= 3.2 - 0.05
        assert design.contrast("#FFFFFF", p.dark) >= 4.5 - 0.05
        assert s.type.heading in design.FONTS and s.type.body in design.BODY_OK
        hm = design.FONT_META[s.type.heading]
        assert design.pair_ok(s.type.heading, s.type.body)  # the pairing rule holds for every design
        assert s.type.heading_weight in hm.weights  # the face really has this weight
        if hm.caps == "only":
            assert s.type.heading_case == "upper"
        if hm.caps == "no":
            assert s.type.heading_case == "none"
        if s.type.heading_italic:
            assert hm.italic and s.type.heading_case == "none"
        assert s.type.body_pt >= 9.0
        assert not (s.shape.device == "none" and s.furniture.section == "plain")
        night = design._lum(p.paper) < 0.18
        if night:
            assert design.contrast(p.ink, p.paper) >= 7.0
            assert design.contrast(p.dark, p.ink) >= 4.4  # light text on the dark panel stays readable
        if s.pages.band == "photo":
            assert s.shape.device not in ("diagonal", "overlap", "circle")


def test_brand_color_anchors_the_palette():
    brand = "#1F6F5C"
    specs = [design.generate_procedural(f"b{i}", {"brand_color": brand}) for i in range(60)]
    assert all(s.palette.accent.upper() == brand for s in specs)
    assert len({design.fingerprint(s) for s in specs}) >= 58  # still different designs


def test_mood_follows_the_brief():
    office = design.mood_weights({"property_type": "Bürogebäude"})
    assert max(office, key=office.get) == "corporate"
    villa = design.mood_weights({"property_type": "villa", "price": 3_000_000})
    assert max(villa, key=villa.get) in ("editorial", "classic")


def test_repair_clamps_and_replaces_bad_values():
    spec = design.generate_procedural("x")
    raw = spec.model_dump(mode="json")
    raw["type"].update(heading="comic-sans", body="bodoni", body_pt=6, scale=3, heading_weight=460)
    raw["palette"].update(ink="#CCCCCC", paper="#FFFFFF", accent="#EEEEEE")
    raw["shape"]["angle"] = 80
    raw["grid"]["columns"] = 3
    fixed = design.repair(raw)
    assert fixed.type.heading == "poppins" and fixed.type.body == "inter"
    assert fixed.type.body_pt == 9.0 and fixed.type.scale == 1.5 and fixed.type.heading_weight in (400, 500)
    assert design.contrast(fixed.palette.ink, "#FFFFFF") >= 7.0
    assert fixed.shape.angle == 42 and fixed.grid.columns == 2


class _Ai:
    def __init__(self, reply):
        self.reply = reply

    def generate_design(self, *, system, user):
        assert "design_language" in system or "art director" in system
        assert "Brief" in user
        return self.reply


def test_ai_design_is_used_and_repaired():
    spec = design.generate_procedural("src").model_dump(mode="json")
    spec["name"] = "Model made"
    spec["type"]["body_pt"] = 7  # repaired
    out = design.design_for(seed="s1", brief={}, ai=_Ai("```json\n" + json.dumps(spec) + "\n```"))
    assert out.name == "Model made" and out.seed == "s1" and out.type.body_pt == 9.0


@pytest.mark.parametrize("reply", [None, "", "not json", '{"palette": 1}'])
def test_unusable_ai_output_falls_back_to_procedural(reply):
    out = design.design_for(seed="s2", brief={}, ai=_Ai(reply))
    assert out == design.generate_procedural("s2", {})


def test_design_language_document_is_valid_and_loaded():
    doc = prompts.design_language()
    assert "Reference designs" in doc and "Design parameters" in doc
    blocks = re.findall(r"```json\n(.*?)\n```", doc, re.S)
    assert len(blocks) >= 4
    for b in blocks:
        design.repair(json.loads(b))  # every reference in the document is a valid design


def test_catalog_matches_the_frontend_font_catalog():
    path = Path(__file__).resolve().parents[2] / "web" / "lib" / "expose" / "font-catalog.ts"
    if not path.exists():
        pytest.skip("web app not present")
    ids = set(re.findall(r'^\s*"?([a-z-]+)"?: \{', path.read_text(), re.M))
    assert set(design.FONTS) <= ids


def test_new_exposé_gets_a_design_and_can_regenerate(client, user, seeded):
    e = create_expose(client, DE_FULL)
    first = client.get(f"/api/exposes/{e['id']}").json()["style"]
    assert first["design"] and DesignSpec.model_validate(first["design"])
    r = client.post(f"/api/exposes/{e['id']}/design", json={})
    assert r.status_code == 200
    second = r.json()["design"]
    assert second["seed"] != first["design"]["seed"]
    assert design.fingerprint(second) != design.fingerprint(first["design"])
    # explicit seed is reproducible
    a = client.post(f"/api/exposes/{e['id']}/design", json={"seed": "fixed"}).json()["design"]
    b = client.post(f"/api/exposes/{e['id']}/design", json={"seed": "fixed"}).json()["design"]
    assert a == b
    # persisted
    assert client.get(f"/api/exposes/{e['id']}").json()["style"]["design"] == b


def test_two_new_exposes_never_share_a_design(client, user):
    prints = set()
    for _ in range(8):
        e = create_expose(client, DE_FULL)
        prints.add(design.fingerprint(client.get(f"/api/exposes/{e['id']}").json()["style"]["design"]))
    assert len(prints) == 8


@pytest.fixture
def seeded(monkeypatch):
    """Option sets draw their seeds from entropy; make them a fixed sequence so these tests cannot flake."""
    import itertools

    counter = itertools.count(1)
    monkeypatch.setattr(design, "new_seed", lambda: f"fixed{next(counter):04d}")


def test_options_are_distinct_and_varied(client, user, seeded):
    e = create_expose(client, DE_FULL)
    r = client.post(f"/api/exposes/{e['id']}/design/options", json={})
    assert r.status_code == 200
    opts = r.json()
    assert len(opts) == 6
    assert len({design.fingerprint(o) for o in opts}) == 6
    assert len({o["cover"]["variant"] for o in opts}) >= 4  # the picker offers real alternatives
    assert len({o["shape"]["device"] for o in opts}) >= 3
    again = client.post(f"/api/exposes/{e['id']}/design/options", json={"count": 3}).json()
    assert len(again) == 3 and {o["seed"] for o in again}.isdisjoint({o["seed"] for o in opts})


def test_select_stores_a_repaired_design(client, user, seeded):
    e = create_expose(client, DE_FULL)
    pick = client.post(f"/api/exposes/{e['id']}/design/options", json={}).json()[2]
    r = client.post(f"/api/exposes/{e['id']}/design/select", json=pick)
    assert r.status_code == 200 and r.json()["design"] == pick
    assert client.get(f"/api/exposes/{e['id']}").json()["style"]["design"] == pick
    # a tampered spec is repaired, not stored as sent; malformed specs are rejected
    bad = {**pick, "type": {**pick["type"], "body_pt": 9.0, "heading": "comic-sans"}}
    stored = client.post(f"/api/exposes/{e['id']}/design/select", json=bad).json()["design"]
    assert stored["type"]["heading"] == "poppins"
    assert client.post(f"/api/exposes/{e['id']}/design/select", json={"seed": "x"}).status_code == 422


def test_options_and_select_need_ownership(client, user):
    e = create_expose(client, DE_FULL)
    client.post("/api/auth/logout")
    assert client.post(f"/api/exposes/{e['id']}/design/options", json={}).status_code in (401, 403)


def test_font_pairing_rules():
    assert design.pair_ok("barlow-condensed", "inter")  # condensed heading + neutral grotesk
    assert design.pair_ok("playfair", "dm-sans")  # display serif + sans
    assert design.pair_ok("poppins", "poppins")  # one family
    assert not design.pair_ok("playfair", "lora")  # two serifs clash
    assert not design.pair_ok("manrope", "inter")  # two grotesks clash
    assert not design.pair_ok("inter", "bebas-neue")  # display-only face never as body


def test_repair_fixes_clashing_pairs_and_unavailable_features():
    spec = design.generate_procedural("fit").model_dump(mode="json")
    spec["type"].update(heading="playfair", body="lora", heading_weight=300, heading_case="upper", heading_italic=True)
    fixed = design.repair(spec)
    assert design.pair_ok(fixed.type.heading, fixed.type.body)
    assert fixed.type.heading_case == "none"  # Playfair is not set in capitals
    assert fixed.type.heading_weight in design.FONT_META["playfair"].weights
    caps_only = dict(spec, type={**spec["type"], "heading": "bebas-neue", "heading_case": "none", "heading_italic": True})
    fixed = design.repair(caps_only)
    assert fixed.type.heading_case == "upper" and fixed.type.heading_italic is False and fixed.type.heading_weight == 400


def test_fonts_fit_the_mood_more_often_than_chance():
    hits = total = 0
    for i in range(300):
        s = design.generate_procedural(f"m{i}", {"property_type": "office building"})  # corporate-leaning brief
        total += 1
        hits += "corporate" in design.FONT_META[s.type.heading].moods
    assert hits / total > 0.55  # random choice over the catalog would land around a third of the time


def test_designs_are_coherent_by_construction():
    """Decisions that must agree do: the cover fits the device, the section style fits the page family."""
    from app.services.design_directions import COVER_FOR_DEVICE, SECTION_FOR_COMPOSE

    specs = _specs(300)
    cover_ok = sum(1 for s in specs if s.cover.variant in dict(COVER_FOR_DEVICE[s.shape.device]))
    section_ok = sum(1 for s in specs if s.furniture.section in dict(SECTION_FOR_COMPOSE[s.pages.compose]))
    assert cover_ok / len(specs) > 0.95
    assert section_ok == len(specs)
    assert min(design.design_quality(s) for s in specs) > 70


def test_every_design_has_a_concept_and_a_composed_page_family():
    for s in _specs(100):
        assert s.concept in design.DIRECTIONS if hasattr(design, "DIRECTIONS") else s.concept
        assert s.pages.compose in ("hero", "split", "statement")  # never the plain text-only fallback
        assert s.name and "·" in s.name


def test_dark_brand_color_never_gets_a_dark_page():
    for i in range(80):
        s = design.generate_procedural(f"dk{i}", {"brand_color": "#1B3A57"})
        assert design._lum(s.palette.paper) > 0.18
        assert s.palette.accent.upper() == "#1B3A57"
        assert s.concept != "nocturne"


def test_options_span_several_directions(client, user, seeded):
    e = create_expose(client, DE_FULL)
    opts = client.post(f"/api/exposes/{e['id']}/design/options", json={}).json()
    assert len({o["concept"] for o in opts}) >= 4  # six suggestions are not six variations of one idea
    assert len({o["pages"]["compose"] for o in opts}) >= 2


def test_band_only_with_classic_pages():
    """A header band on only some pages looked broken: studio compositions never use one."""
    for i in range(40):
        spec = design.generate_procedural(f"band-{i}", {})
        if spec.pages.compose != "classic":
            assert spec.pages.band == "none"
    raw = design.generate_procedural("band-x", {}).model_dump(mode="json")
    raw["pages"].update(compose="hero", band="color")
    assert design.repair(raw).pages.band == "none"


def test_patch_repairs_hand_tweaked_design(client, user, seeded):
    """Colour/font edits from the wizard go through repair (contrast, pairing) before they are stored."""
    e = create_expose(client, DE_FULL)
    spec = client.get(f"/api/exposes/{e['id']}").json()["style"]["design"]
    spec["palette"]["ink"] = spec["palette"]["paper"]  # unreadable on purpose
    spec["type"]["heading"] = "oswald"
    r = client.patch(f"/api/exposes/{e['id']}", json={"style": {"design": spec}})
    assert r.status_code == 200, r.text
    got = r.json()["style"]["design"]
    assert got["type"]["heading"] == "oswald"
    assert design.dc.contrast(got["palette"]["ink"], got["palette"]["paper"]) >= 4.5


def test_panel_tone_is_visible_against_paper():
    """Chips, cards and tiles use the panel tone; it must never vanish into the page background."""
    for s in _specs(200):
        assert design.dc.contrast(s.palette.panel, s.palette.paper) >= 1.1, s.palette
    raw = design.generate_procedural("panel-x", {}).model_dump(mode="json")
    raw["palette"]["panel"] = raw["palette"]["paper"]
    fixed = design.repair(raw)
    assert design.dc.contrast(fixed.palette.panel, fixed.palette.paper) >= 1.1


def test_arrange_is_stored_cleaned_and_reset_by_a_new_design(client, user, seeded):
    e = create_expose(client, DE_FULL)
    spec = client.get(f"/api/exposes/{e['id']}").json()["style"]["design"]
    spec["arrange"] = {
        "order": ["facts", "facts", "BAD ID", "photo-2"],
        "offsets": {
            "facts.title": {"x": 500, "y": -3},  # clamped
            "facts.nope": {"x": 1, "y": 1},  # unknown block: dropped
            "x y.title": {"x": 1, "y": 1},  # malformed page id: dropped
            "description.lead": {"x": 0, "y": 0},  # no-op: dropped
        },
    }
    r = client.patch(f"/api/exposes/{e['id']}", json={"style": {"design": spec}})
    assert r.status_code == 200, r.text
    arr = r.json()["style"]["design"]["arrange"]
    assert arr["order"] == ["facts", "photo-2"]
    assert arr["offsets"] == {"facts.title": {"x": 70.0, "y": -3.0}}
    # a new design starts clean
    regen = client.post(f"/api/exposes/{e['id']}/design", json={}).json()
    assert regen["design"].get("arrange") is None
