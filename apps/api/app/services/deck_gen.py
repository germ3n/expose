"""AI drafting for pitch decks: the three ways a deck gets its content.

- generate_from_brief: a short company description -> a full 12-slide deck.
- extract_from_document: the text of an uploaded doc -> a deck pre-filled with what the doc states.
- draft_slide: the founder's notes for one section -> that slide.

Each path renders a versioned prompt (app/services/prompts.py) and calls the active AI client (fake without a key).
The result is always normalised to the canonical slide set and order.
"""
import json

from app.deck import SLIDE_META, SLIDE_TYPES, DeckData, Slide
from app.integrations.registry import get_integrations
from app.services import prompts


def _ai():
    return get_integrations().ai


def _system(language: str) -> str:
    return prompts.render("deck_system", language=prompts.language_name(language))


def normalise(deck: DeckData) -> DeckData:
    """Exactly one slide per type, in the standard order; keeps whatever the model filled, drops stray types."""
    by_type: dict[str, Slide] = {}
    for s in deck.slides:
        by_type.setdefault(s.type, s)  # first of a type wins
    deck.slides = [by_type.get(t, Slide(type=t)) for t in SLIDE_TYPES]
    return deck


def generate_from_brief(brief: str, language: str) -> DeckData:
    deck = _ai().generate_deck(system=_system(language), user=prompts.render("deck_generate", brief=brief))
    return normalise(deck)


def extract_from_document(text: str, language: str) -> DeckData:
    deck = _ai().extract_deck(system=_system(language), user=prompts.render("deck_extract", document=text))
    return normalise(deck)


def draft_slide(deck: DeckData, slide_type: str, notes: str, language: str) -> Slide:
    if slide_type not in SLIDE_META:
        raise ValueError(f"unknown slide type: {slide_type}")
    company = deck.model_dump(include={"company", "tagline", "industry", "stage", "raising"}, exclude_none=True)
    user = prompts.render(
        "deck_slide",
        slide_type=slide_type,
        slide_brief=SLIDE_META[slide_type]["brief"],
        company_json=json.dumps(company, ensure_ascii=False),
        notes=notes,
    )
    slide = _ai().draft_slide(system=_system(language), user=user, slide_type=slide_type)
    slide.type = slide_type  # the model must not change which slide this is
    return slide
