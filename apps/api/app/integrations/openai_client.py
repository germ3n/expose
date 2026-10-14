"""OpenAI integration (structured extraction + text generation) and a deterministic fake."""
import base64
import logging
from abc import ABC, abstractmethod

from app.extraction_schema import ExtractedAddress, ExtractedData, ExtractedKeyDate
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
        """Day plans, places, phrases, safety tips, packing list and budget split for one trip."""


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
            title="Five days in Lisbon",
            destination="Lisbon",
            start_date="2027-05-10",
            days=5,
            travellers=2,
            stay_name="Casa do Rio",
            address=ExtractedAddress(street="Rua dos Remédios", number="12", zip="1100-441", city="Lisbon", country="PT"),
            key_dates=[ExtractedKeyDate(date="2027-05-10", label="Flight TP 553 to Lisbon, 10:15")],
            inferred_fields=["title"],
        )

    def generate_text(self, *, system: str, user: str, facts: dict, kind: str, language: str,
                      images: list[bytes] | None = None) -> str:
        self.last_images = list(images or [])  # lets tests see what would have been sent
        return _fake_text(kind, language, facts)

    def generate_plan(self, *, system: str, user: str) -> PlanDraft:
        self.last_plan_prompt = user  # lets tests see what would have been sent
        days = [
            {"title": "Arrival and Alfama", "plan": "Afternoon: check in\n17:00 Walk up to Miradouro de Santa Luzia\n"
             "19:00 Dinner in Alfama", "tip": "Wear shoes with grip: the old streets are steep and slippery."},
            {"title": "Belém", "plan": "09:30 Jerónimos Monastery\n11:30 Belém Tower\nLunch: pastries near the monastery\n"
             "15:00 MAAT on the river", "tip": "Buy monastery tickets online to skip the queue."},
            {"title": "Sintra", "plan": "08:30 Train from Rossio\n10:00 Pena Palace\n13:00 Lunch in the old town\n"
             "15:00 Quinta da Regaleira", "tip": "Go early: Sintra fills up by noon."},
            {"title": "Baixa and Chiado", "plan": "10:00 Praça do Comércio\n11:30 Santa Justa Lift\n"
             "14:00 Chiado cafés\nEvening: fado in Bairro Alto", "tip": "The 28 tram is busy; walking is often faster."},
            {"title": "Departure", "plan": "Morning: LX Factory\n12:00 Lunch\n15:00 Metro to the airport",
             "tip": "Allow an hour for the metro and security."},
        ]
        return PlanDraft.model_validate({
            "days": days,
            "places": [{"name": "Miradouro de Santa Luzia", "day": 1, "note": "Viewpoint over Alfama"},
                       {"name": "Jerónimos Monastery", "day": 2, "note": "Manueline masterpiece"},
                       {"name": "Pena Palace", "day": 3, "note": "Romantic palace on a hilltop"},
                       {"name": "Praça do Comércio", "day": 4, "note": "Grand square on the river"}],
            "phrases": [{"phrase": "Olá", "translation": "Hello", "pronunciation": "oh-LAH"},
                        {"phrase": "Obrigado / Obrigada", "translation": "Thank you", "pronunciation": "oh-bree-GAH-doo"},
                        {"phrase": "A conta, por favor", "translation": "The bill, please", "pronunciation": "ah KOHN-tah"}],
            "safety": ["Watch for pickpockets on tram 28 and in busy viewpoints.",
                       "Tap water is safe to drink.",
                       "The European emergency number 112 works here."],
            "packing": [{"item": "Passport or ID card", "category": "documents"},
                        {"item": "Comfortable walking shoes", "category": "clothes"},
                        {"item": "Sunscreen", "category": "toiletries"},
                        {"item": "Plug adapter (type F)", "category": "tech"}],
            "budget_split": [{"category": "Accommodation", "percent": 40, "note": ""},
                             {"category": "Food", "percent": 25, "note": "Cafés and dinners"},
                             {"category": "Transport", "percent": 10, "note": "Metro, trains, trams"},
                             {"category": "Activities", "percent": 15, "note": "Tickets, fado"},
                             {"category": "Buffer", "percent": 10, "note": "For the unexpected"}],
        })


_L = {
    "de": {"intro": "Willkommen zu {t}. ", "date": "Die Reise beginnt am {d}. ",
           "rest": "In diesem Reiseführer finden Sie einen Plan für jeden Tag, die Orte mit Kartenlinks, nützliche Sätze, Sicherheitstipps und eine Packliste.",
           "loc": "Rund um Ihre Unterkunft: ", "none": "Zur Umgebung liegen keine Daten vor.",
           "contact": "Gute Reise! Bei Fragen sind wir jederzeit für Sie da."},
    "en": {"intro": "Welcome to {t}. ", "date": "The trip starts on {d}. ",
           "rest": "This guide has a plan for every day, the places with map links, useful phrases, safety tips and a packing list.",
           "loc": "Around where you stay: ", "none": "No data about the surroundings is available.",
           "contact": "Have a wonderful trip! If you have any question, just get in touch."},
    "es": {"intro": "Bienvenido a {t}. ", "date": "El viaje empieza el {d}. ",
           "rest": "Esta guía contiene un plan para cada día, los lugares con enlaces al mapa, frases útiles, consejos de seguridad y una lista de equipaje.",
           "loc": "Alrededor de su alojamiento: ", "none": "No hay datos del entorno disponibles.",
           "contact": "¡Buen viaje! Si tiene cualquier pregunta, contáctenos."},
}


def _fake_text(kind: str, language: str, facts: dict) -> str:
    t = _L.get(language, _L["en"])
    if kind == "welcome":
        d = facts.get("data", {})
        out = t["intro"].format(t=d.get("title") or "-")
        if d.get("start_date"):
            out += t["date"].format(d=d["start_date"])
        return (out + t["rest"]).strip()
    if kind == "contact":
        return t["contact"]
    cats = (facts.get("nearby") or {}).get("categories", [])
    if not cats:
        return t["none"]
    parts = [f"{c['key']}: " + "; ".join(f"{i['name']} ({i['distance_m']} m)" for i in c["items"]) for c in cats if c["items"]]
    return (t["loc"] + " | ".join(parts) + ".").strip()
