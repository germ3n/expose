"""Pitch-deck content endpoints. The deck lives in the exposé's `data` column (app/services/deck_svc.py); drafting
runs through the AI client (app/services/deck_gen.py), which falls back to a deterministic fake without a key."""
from fastapi import APIRouter, Depends, Query, UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deck import DeckData
from app.deps import FileUpload, read_upload, verified_user
from app.models import User
from app.repositories import exposes as repo
from app.schemas import DeckGenerateIn, ErrorResponse, SlideDraftIn
from app.security import check_render_token
from app.services import deck_gen, deck_svc, extraction
from app.services import exposes as svc

router = APIRouter()
ERR = {404: {"model": ErrorResponse}, 409: {"model": ErrorResponse}}


@router.get("/exposes/{expose_id}/deck", response_model=DeckData, responses=ERR)
def get_deck(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return deck_svc.get_deck(svc.get_owned(db, user, expose_id))


@router.put("/exposes/{expose_id}/deck", response_model=DeckData, responses=ERR)
def put_deck(expose_id: str, body: DeckData, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Full replace: the wizard saves the deck the founder edited by hand."""
    return deck_svc.save_deck(db, svc.get_owned(db, user, expose_id), deck_gen.normalise(body))


@router.post("/exposes/{expose_id}/deck/generate", response_model=DeckData, responses=ERR)
def generate_deck(expose_id: str, body: DeckGenerateIn, user: User = Depends(verified_user),
                  db: Session = Depends(get_db)):
    """A whole deck from a short brief, or extracted from an uploaded document's text."""
    e = svc.get_owned(db, user, expose_id)
    deck = (deck_gen.generate_from_brief if body.mode == "brief" else deck_gen.extract_from_document)(body.text, e.language)
    return deck_svc.save_deck(db, e, deck)


@router.post("/exposes/{expose_id}/deck/slide", response_model=DeckData, responses=ERR)
def draft_slide(expose_id: str, body: SlideDraftIn, user: User = Depends(verified_user),
                db: Session = Depends(get_db)):
    """Draft or redraft one slide from the founder's notes, keeping the rest of the deck."""
    e = svc.get_owned(db, user, expose_id)
    deck = deck_svc.get_deck(e)
    slide = deck_gen.draft_slide(deck, body.slide_type, body.notes, e.language)
    return deck_svc.save_deck(db, e, deck_svc.set_slide(deck, slide))


@router.put("/exposes/{expose_id}/deck/theme", response_model=DeckData, responses=ERR)
def set_theme(expose_id: str, theme: str = Query(max_length=32), user: User = Depends(verified_user),
              db: Session = Depends(get_db)):
    return deck_svc.set_theme(db, svc.get_owned(db, user, expose_id), theme)


@router.get("/exposes/{expose_id}/deck/render-data")
def deck_render_data(expose_id: str, token: str = Query(...), db: Session = Depends(get_db)):
    """Internal: the Chromium render route fetches the deck + theme with a render token (no session)."""
    from app.errors import ApiError

    e = repo.get(db, expose_id)
    if e is None or not check_render_token(expose_id, token):
        raise ApiError(404, "expose_not_found")
    # the render route is only ever opened by the authorised PDF renderer (valid render token), so it is always
    # a clean render; the preview watermark belongs to the live preview, not the PDF.
    return deck_svc.render_data(e, watermark=False)


@router.post("/exposes/{expose_id}/deck/upload", response_model=DeckData, responses=ERR)
def upload_deck(expose_id: str, file: UploadFile = FileUpload, user: User = Depends(verified_user),
                db: Session = Depends(get_db)):
    """Build a deck from an uploaded PDF (one-pager, business plan or existing deck): its text -> extract -> deck."""
    e = svc.get_owned(db, user, expose_id)
    data = read_upload(file, get_settings().max_upload_mb * 1024 * 1024)
    deck = deck_gen.extract_from_document(extraction.pdf_text(data), e.language)
    return deck_svc.save_deck(db, e, deck)
