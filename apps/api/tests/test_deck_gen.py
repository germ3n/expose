"""Pitch-deck AI drafting (services/deck_gen.py) on the fake AI client — the three input paths produce valid decks."""
from app.deck import SLIDE_TYPES, DeckData
from app.services import deck_gen


def test_generate_from_a_brief_fills_every_slide():
    deck = deck_gen.generate_from_brief("We automate invoicing for small businesses.", "en")
    assert isinstance(deck, DeckData)
    assert [s.type for s in deck.slides] == list(SLIDE_TYPES)   # canonical set and order
    assert deck.company and deck.slides[1].headline               # cover + problem filled
    assert any(s.metrics for s in deck.slides)                    # some numbers landed


def test_extract_from_a_document_returns_a_deck():
    deck = deck_gen.extract_from_document("Northwind is a B2B SaaS. ARR $480K, raising $2M.", "en")
    assert [s.type for s in deck.slides] == list(SLIDE_TYPES)


def test_draft_one_slide_keeps_its_type():
    deck = deck_gen.generate_from_brief("x", "en")
    slide = deck_gen.draft_slide(deck, "ask", notes="Raising 2M for GTM and hiring", language="en")
    assert slide.type == "ask" and (slide.headline or slide.bullets)


def test_normalise_dedupes_and_orders():
    from app.deck import Slide
    messy = DeckData(slides=[Slide(type="ask"), Slide(type="cover", headline="Hi"), Slide(type="cover")])
    out = deck_gen.normalise(messy)
    assert [s.type for s in out.slides] == list(SLIDE_TYPES)
    assert out.slides[0].type == "cover" and out.slides[0].headline == "Hi"  # first of a type wins
