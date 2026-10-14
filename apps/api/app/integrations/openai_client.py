"""OpenAI integration (structured extraction + text generation) and a deterministic fake."""
import base64
import logging
from abc import ABC, abstractmethod

from app.extraction_schema import ExtractedAddress, ExtractedData, ExtractedKeyDate, ExtractedVendor
from app.plan_schema import PlanDraft

log = logging.getLogger("openai")


class AiClient(ABC):
    @abstractmethod
    def extract(self, *, system: str, text: str, images: list[bytes] | None = None) -> ExtractedData: ...

    @abstractmethod
    def generate_text(self, *, system: str, user: str, facts: dict, kind: str, language: str,
                      images: list[bytes] | None = None) -> str:
        """`images` are JPEG photos of the rental the model may look at (welcome message only)."""

    #: text kinds written by the (cheaper) short-text model
    SHORT_TEXT_KINDS = frozenset({"location", "contact"})

    def generate_design(self, *, system: str, user: str) -> str | None:
        """Raw JSON text of a packet design, or None when no model is available (fake client)."""
        return None

    @abstractmethod
    def generate_plan(self, *, system: str, user: str) -> PlanDraft:
        """Planning timeline, run-of-show, budget split and vendor inquiries for one event."""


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

    def generate_plan(self, *, system: str, user: str) -> PlanDraft:
        resp = self.client.chat.completions.parse(
            model=self.model_text,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            response_format=PlanDraft,
        )
        log.info("openai plan tokens=%s", getattr(resp.usage, "total_tokens", None))
        parsed = resp.choices[0].message.parsed
        if parsed is None:
            raise ValueError("model returned no parsable output")
        return parsed

    def generate_design(self, *, system: str, user: str) -> str | None:
        resp = self.client.chat.completions.create(
            model=self.model_design,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            response_format={"type": "json_object"},
        )
        log.info("openai design tokens=%s", getattr(resp.usage, "total_tokens", None))
        return (resp.choices[0].message.content or "").strip()


class FakeAiClient(AiClient):
    """Deterministic stand-in used when no AI key is set."""

    def extract(self, *, system: str, text: str, images: list[bytes] | None = None) -> ExtractedData:
        return ExtractedData(
            title="Anna & Ben's wedding",
            event_type="wedding",
            hosts="Anna & Ben",
            date="2027-06-12",
            start_time="14:00",
            end_time="01:00",
            guests=80,
            budget=25000,
            currency="EUR",
            vibe="Relaxed garden party, sage green and cream, lots of candles",
            venue_name="Gut Lindenhof",
            address=ExtractedAddress(street="Lindenweg", number="3", zip="14469", city="Potsdam", country="DE"),
            key_dates=[ExtractedKeyDate(date="2027-03-01", label="RSVP deadline")],
            vendors=[ExtractedVendor(category="photo", name=None, note="Documentary style, no posed group shots")],
            inferred_fields=["event_type"],
        )

    def generate_text(self, *, system: str, user: str, facts: dict, kind: str, language: str,
                      images: list[bytes] | None = None) -> str:
        self.last_images = list(images or [])  # lets tests see what would have been sent
        return _fake_text(kind, language, facts)

    def generate_plan(self, *, system: str, user: str) -> PlanDraft:
        self.last_plan_prompt = user  # lets tests see what would have been sent
        return PlanDraft.model_validate({
            "timeline": [
                {"when": "12 months before", "task": "Set the budget and the guest list"},
                {"when": "10 months before", "task": "Book the venue and the caterer"},
                {"when": "8 months before", "task": "Book photographer and music"},
                {"when": "6 months before", "task": "Send save-the-dates"},
                {"when": "3 months before", "task": "Send invitations"},
                {"when": "6 weeks before", "task": "Final numbers to the caterer"},
                {"when": "1 week before", "task": "Confirm all vendors and the run-of-show"},
            ],
            "schedule": [
                {"time": "14:00", "item": "Guests arrive, welcome drinks", "who": "Venue"},
                {"time": "14:30", "item": "Ceremony", "who": "Officiant"},
                {"time": "15:30", "item": "Group photos", "who": "Photographer"},
                {"time": "18:00", "item": "Dinner", "who": "Caterer"},
                {"time": "21:00", "item": "First dance, party", "who": "DJ"},
                {"time": "01:00", "item": "End", "who": "Venue"},
            ],
            "budget_split": [
                {"category": "Venue & catering", "percent": 45, "note": "Food, drinks, service"},
                {"category": "Photo & video", "percent": 12, "note": ""},
                {"category": "Music", "percent": 8, "note": ""},
                {"category": "Flowers & decor", "percent": 10, "note": ""},
                {"category": "Attire & beauty", "percent": 10, "note": ""},
                {"category": "Stationery & other", "percent": 5, "note": ""},
                {"category": "Buffer", "percent": 10, "note": "For the unexpected"},
            ],
            "inquiries": [
                {"category": "photo", "subject": "Wedding photography on 12 June 2027",
                 "body": "Hello,\n\nwe are getting married on 12 June 2027 near Potsdam, with about 80 guests, and "
                         "are looking for a documentary-style photographer from the ceremony at 14:30 until the "
                         "first dance. Are you available on that date, and what would it cost?\n\nKind regards"},
                {"category": "catering", "subject": "Catering for 80 guests on 12 June 2027",
                 "body": "Hello,\n\nwe are planning a relaxed garden wedding for about 80 guests on 12 June 2027 "
                         "and would like an offer for welcome drinks and dinner.\n\nKind regards"},
            ],
        })


_L = {
    "de": {"intro": "Willkommen zur Planung von {t}. ", "date": "Der große Tag ist der {d}. ",
           "rest": "In dieser Mappe finden Sie den Zeitplan, das Budget, den Ablauf des Tages, Anfragen an Dienstleister und den Sitzplan.",
           "loc": "Rund um die Location: ", "none": "Zur Umgebung liegen keine Daten vor.",
           "contact": "Bei Fragen zur Planung sind wir jederzeit für Sie da."},
    "en": {"intro": "Welcome to the planning of {t}. ", "date": "The big day is {d}. ",
           "rest": "This packet has the planning timeline, the budget, the run-of-show, vendor inquiries and the seating chart.",
           "loc": "Around the venue: ", "none": "No data about the surroundings is available.",
           "contact": "If you have any question about the plans, just get in touch."},
    "es": {"intro": "Bienvenido a la planificación de {t}. ", "date": "El gran día es el {d}. ",
           "rest": "Este dosier contiene el calendario, el presupuesto, el programa del día, las consultas a proveedores y el plano de mesas.",
           "loc": "Alrededor del lugar: ", "none": "No hay datos del entorno disponibles.",
           "contact": "Si tiene cualquier pregunta sobre la planificación, contáctenos."},
}


def _fake_text(kind: str, language: str, facts: dict) -> str:
    t = _L.get(language, _L["en"])
    if kind == "welcome":
        d = facts.get("data", {})
        out = t["intro"].format(t=d.get("title") or "-")
        if d.get("date"):
            out += t["date"].format(d=d["date"])
        return (out + t["rest"]).strip()
    if kind == "contact":
        return t["contact"]
    cats = (facts.get("nearby") or {}).get("categories", [])
    if not cats:
        return t["none"]
    parts = [f"{c['key']}: " + "; ".join(f"{i['name']} ({i['distance_m']} m)" for i in c["items"]) for c in cats if c["items"]]
    return (t["loc"] + " | ".join(parts) + ".").strip()
