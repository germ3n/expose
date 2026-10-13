"""Deck persistence on the exposé record: the deck lives in the `data` JSON column. Thin layer between the
deck router and the stored document, so the pitch-deck flow does not touch the (retired) property schemas."""
from sqlalchemy.orm import Session

from app.db import utcnow
from app.deck import DeckData, Slide, new_deck
from app.errors import ApiError
from app.models import Expose


def get_deck(e: Expose) -> DeckData:
    data = e.data or {}
    return DeckData.model_validate(data) if "slides" in data else new_deck()


def save_deck(db: Session, e: Expose, deck: DeckData) -> DeckData:
    if e.status == "downloaded":
        raise ApiError(409, "expose_locked")
    e.data = deck.model_dump(mode="json")
    e.title = deck.company or e.title
    e.updated_at = utcnow()
    db.commit()
    return deck


def set_slide(deck: DeckData, slide: Slide) -> DeckData:
    for i, s in enumerate(deck.slides):
        if s.type == slide.type:
            deck.slides[i] = slide
            return deck
    deck.slides.append(slide)
    return deck


CORE_SLIDES = {"cover", "problem", "solution", "ask"}


def get_theme(e: Expose) -> str:
    return (e.data or {}).get("theme") or "midnight"


def set_theme(db: Session, e: Expose, theme: str) -> DeckData:
    deck = get_deck(e)
    deck.theme = theme
    return save_deck(db, e, deck)


def missing_required(deck: DeckData) -> list[str]:
    """A deck is ready to export when it has a company and the core slides carry a headline."""
    missing: list[str] = []
    if not (deck.company or "").strip():
        missing.append("company")
    for slide in deck.slides:
        if slide.type in CORE_SLIDES and not (slide.headline or "").strip():
            missing.append(slide.type)
    return missing


def render_data(e: Expose, *, watermark: bool) -> dict:
    """Payload for the render route / PDF renderer (deck + theme), under a render token."""
    deck = get_deck(e)
    return {"deck": deck.model_dump(mode="json"), "theme": deck.theme or "midnight", "company": deck.company, "watermark": watermark}
