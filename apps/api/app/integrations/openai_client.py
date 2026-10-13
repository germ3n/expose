"""OpenAI integration (structured extraction + text generation) and a deterministic fake."""
import base64
import logging
from abc import ABC, abstractmethod

from app.deck import DeckData, Slide
from app.extraction_schema import ExtractedAddress, ExtractedData, ExtractedEnergy, ExtraItem

log = logging.getLogger("openai")


class AiClient(ABC):
    @abstractmethod
    def extract(self, *, system: str, text: str, images: list[bytes] | None = None) -> ExtractedData: ...

    @abstractmethod
    def generate_text(self, *, system: str, user: str, facts: dict, kind: str, language: str,
                      images: list[bytes] | None = None) -> str:
        """`images` are JPEG photos of the property the model may look at (property description only)."""

    #: text kinds written by the (cheaper) short-text model
    SHORT_TEXT_KINDS = frozenset({"location", "contact"})

    def generate_design(self, *, system: str, user: str) -> str | None:
        """Raw JSON text of a brochure design, or None when no model is available (fake client)."""
        return None

    # --- pitch decks ---
    def generate_deck(self, *, system: str, user: str) -> DeckData:
        """A full investor deck from a short company brief."""
        raise NotImplementedError

    def extract_deck(self, *, system: str, user: str) -> DeckData:
        """A deck pulled from an uploaded document's text."""
        raise NotImplementedError

    def draft_slide(self, *, system: str, user: str, slide_type: str) -> Slide:
        """One slide drafted from the founder's notes."""
        raise NotImplementedError


class OpenAiClient(AiClient):
    def __init__(self, api_key: str, model_extract: str, model_text: str, model_design: str | None = None,
                 model_short: str | None = None):
        from openai import OpenAI

        self.client = OpenAI(api_key=api_key, max_retries=3, timeout=90)
        self.model_extract = model_extract
        self.model_text = model_text
        self.model_design = model_design or model_text
        self.model_short = model_short or model_text

    def extract(self, *, system: str, text: str, images: list[bytes] | None = None) -> ExtractedData:
        content: list[dict] = [{"type": "text", "text": f"<document>\n{text}\n</document>"}]
        for img in images or []:
            b64 = base64.b64encode(img).decode()
            content.append({"type": "image_url", "image_url": {"url": f"data:image/png;base64,{b64}"}})
        resp = self.client.chat.completions.parse(
            model=self.model_extract,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": content}],
            response_format=ExtractedData,
        )
        log.info("openai extract tokens=%s", getattr(resp.usage, "total_tokens", None))
        parsed = resp.choices[0].message.parsed
        if parsed is None:
            raise ValueError("model returned no parsable output")
        return parsed

    def generate_text(self, *, system: str, user: str, facts: dict, kind: str, language: str,
                      images: list[bytes] | None = None) -> str:
        content: str | list[dict] = user
        if images:
            content = [{"type": "text", "text": user}] + [
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{base64.b64encode(i).decode()}"}}
                for i in images
            ]
        resp = self.client.chat.completions.create(
            model=self.model_short if kind in self.SHORT_TEXT_KINDS else self.model_text,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": content}],
        )
        log.info("openai text tokens=%s", getattr(resp.usage, "total_tokens", None))
        return (resp.choices[0].message.content or "").strip()

    def generate_design(self, *, system: str, user: str) -> str | None:
        resp = self.client.chat.completions.create(
            model=self.model_design,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            response_format={"type": "json_object"},
        )
        log.info("openai design tokens=%s", getattr(resp.usage, "total_tokens", None))
        return (resp.choices[0].message.content or "").strip()

    def _parse(self, system: str, user: str, model_cls):
        resp = self.client.chat.completions.parse(
            model=self.model_text,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            response_format=model_cls,
        )
        log.info("openai deck tokens=%s", getattr(resp.usage, "total_tokens", None))
        parsed = resp.choices[0].message.parsed
        if parsed is None:
            raise ValueError("model returned no parsable output")
        return parsed

    def generate_deck(self, *, system: str, user: str) -> DeckData:
        return self._parse(system, user, DeckData)

    def extract_deck(self, *, system: str, user: str) -> DeckData:
        return self._parse(system, user, DeckData)

    def draft_slide(self, *, system: str, user: str, slide_type: str) -> Slide:
        return self._parse(system, user, Slide)


class FakeAiClient(AiClient):
    """Deterministic stand-in used when OPENAI_API_KEY is empty."""

    def extract(self, *, system: str, text: str, images: list[bytes] | None = None) -> ExtractedData:
        return ExtractedData(
            title="Sample apartment with balcony",
            property_type="apartment",
            marketing_type="sale",
            price=450000,
            area_living=92.5,
            rooms=3.5,
            bedrooms=2,
            bathrooms=1,
            floor=3,
            year_built=1998,
            condition="well kept",
            heating="gas central heating",
            features=["balcony", "cellar", "lift"],
            address=ExtractedAddress(street="Sample Street", number="12", zip="10115", city="Berlin", country="DE"),
            energy=ExtractedEnergy(certificate_type="consumption", value=112.0, carrier="gas", energy_class="C"),
            commission="3.57% incl. VAT paid by buyer",
            service_charge=310.0,
            extra=[ExtraItem(label="Parking", value="underground space")],
            inferred_fields=["condition"],
        )

    def generate_text(self, *, system: str, user: str, facts: dict, kind: str, language: str,
                      images: list[bytes] | None = None) -> str:
        self.last_images = list(images or [])  # lets tests see what would have been sent
        return _fake_text(kind, language, facts)

    def generate_deck(self, *, system: str, user: str) -> DeckData:
        return _fake_deck()

    def extract_deck(self, *, system: str, user: str) -> DeckData:
        return _fake_deck()

    def draft_slide(self, *, system: str, user: str, slide_type: str) -> Slide:
        return _fake_slide(slide_type)


_L = {
    "de": {
        "obj": "Diese Immobilie ({ptype}) bietet {area} und {rooms} Zimmer. ",
        "year": "Baujahr {y}. ",
        "city": "Sie befindet sich in {c}. ",
        "feat": "Ausstattung: {f}. ",
        "loc": "Im Umfeld des Objekts finden sich: ",
        "cat": {"shopping": "Einkaufen", "transit": "ÖPNV", "sport": "Sport", "education": "Bildung",
                "health": "Gesundheit", "food": "Gastronomie", "nature": "Natur"},
        "none": "Zur Lage liegen keine Daten vor.",
        "away": "{n} ({d} m)",
        "contact": "Gern beantworte ich Ihre Fragen und vereinbare einen Besichtigungstermin.",
        "contact_named": "Ich bin {n} und freue mich auf Ihre Anfrage; gern vereinbare ich einen Besichtigungstermin mit Ihnen.",
    },
    "en": {
        "obj": "This property ({ptype}) offers {area} and {rooms} rooms. ",
        "year": "Built in {y}. ",
        "city": "It is located in {c}. ",
        "feat": "Features: {f}. ",
        "loc": "Nearby you will find: ",
        "cat": {"shopping": "Shopping", "transit": "Transit", "sport": "Sports", "education": "Education",
                "health": "Health", "food": "Dining", "nature": "Nature"},
        "none": "No location data is available.",
        "away": "{n} ({d} m)",
        "contact": "I am happy to answer your questions and arrange a viewing.",
        "contact_named": "I am {n} and look forward to your enquiry; I will gladly arrange a viewing with you.",
    },
    "es": {
        "obj": "Esta propiedad ({ptype}) ofrece {area} y {rooms} habitaciones. ",
        "year": "Construida en {y}. ",
        "city": "Se encuentra en {c}. ",
        "feat": "Características: {f}. ",
        "loc": "En los alrededores encontrará: ",
        "cat": {"shopping": "Compras", "transit": "Transporte", "sport": "Deporte", "education": "Educación",
                "health": "Salud", "food": "Gastronomía", "nature": "Naturaleza"},
        "none": "No hay datos de ubicación disponibles.",
        "away": "{n} ({d} m)",
        "contact": "Estaré encantado de resolver sus dudas y concertar una visita.",
        "contact_named": "Soy {n} y espero su consulta; con gusto concertaré una visita con usted.",
    },
}


def _fake_text(kind: str, language: str, facts: dict) -> str:
    t = _L.get(language, _L["en"])
    if kind == "object":
        d = facts.get("data", {})
        out = t["obj"].format(
            ptype=d.get("property_type", "-"), area=d.get("area_living", "-"), rooms=d.get("rooms", "-")
        )
        if d.get("year_built"):
            out += t["year"].format(y=d["year_built"])
        city = (d.get("address") or {}).get("city")
        if city:
            out += t["city"].format(c=city)
        if d.get("features"):
            out += t["feat"].format(f=", ".join(d["features"]))
        return out.strip()
    if kind == "contact":
        name = (facts.get("broker") or {}).get("name")
        return t["contact_named"].format(n=name) if name else t["contact"]
    cats = facts.get("location", {}).get("categories", [])
    if not cats:
        return t["none"]
    parts = []
    for c in cats:
        if c["items"]:
            items = "; ".join(t["away"].format(n=i["name"], d=i["distance_m"]) for i in c["items"])
            parts.append(f"{t['cat'].get(c['key'], c['key'])}: {items}")
    return (t["loc"] + " | ".join(parts) + ".").strip()


# --- fake pitch deck (used when no AI key is set) ------------------------------------------------------------
_FAKE_SLIDES = {
    "cover": {"headline": "Northwind", "subhead": "Invoicing on autopilot for small businesses"},
    "problem": {"headline": "Small businesses lose 10 hours a week to manual invoicing",
                "bullets": ["Spreadsheets and email, no single source of truth", "Late payments from missed follow-ups"],
                "metrics": [{"label": "Hours lost / week", "value": "10"}]},
    "solution": {"headline": "One click turns work into a paid invoice",
                 "subhead": "Connect your tools, we handle the rest",
                 "bullets": ["Auto-drafted invoices", "Automatic reminders", "Reconciled payments"]},
    "product": {"headline": "How it works",
                "bullets": ["Connect your bank and tools", "We draft and send invoices", "Payments reconcile themselves"]},
    "market": {"headline": "33M small businesses in the US and EU",
               "metrics": [{"label": "TAM", "value": "$12B"}, {"label": "SAM", "value": "$3B"}]},
    "business_model": {"headline": "Simple per-seat SaaS", "metrics": [{"label": "Price", "value": "$29/user/mo"}]},
    "traction": {"headline": "Growing 20% month over month",
                 "metrics": [{"label": "ARR", "value": "$480K"}, {"label": "Customers", "value": "320"}]},
    "competition": {"headline": "Built for the tools small teams already use",
                    "bullets": ["Faster setup than incumbents", "Native automations others bolt on"]},
    "gtm": {"headline": "Land through integrations, expand by word of mouth",
            "bullets": ["Marketplace listings", "Referral loop", "Content for operators"]},
    "team": {"headline": "Operators who lived the problem",
             "bullets": ["Jane Doe, CEO - ex-Stripe", "John Roe, CTO - ex-Xero"]},
    "financials": {"headline": "Path to $5M ARR in three years",
                   "metrics": [{"label": "Y1", "value": "$0.5M"}, {"label": "Y2", "value": "$2M"}, {"label": "Y3", "value": "$5M"}]},
    "ask": {"headline": "Raising $2M to reach $5M ARR",
            "bullets": ["Engineering and product", "Go-to-market"], "metrics": [{"label": "Raising", "value": "$2M"}]},
}


def _fake_slide(slide_type: str) -> Slide:
    return Slide(type=slide_type, **_FAKE_SLIDES.get(slide_type, {"headline": slide_type.replace("_", " ").title()}))


def _fake_deck() -> DeckData:
    from app.deck import SLIDE_TYPES
    return DeckData(company="Northwind", tagline="Invoicing on autopilot for small businesses",
                    industry="B2B SaaS / Fintech", stage="seed", raising="$2M",
                    contact_name="Jane Doe", contact_email="jane@northwind.example",
                    slides=[_fake_slide(t) for t in SLIDE_TYPES])
