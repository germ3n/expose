"""OpenAI integration (structured extraction + text generation) and a deterministic fake."""
import base64
import logging
from abc import ABC, abstractmethod

from app.extraction_schema import ExtractedAddress, ExtractedData, ExtractedFavourite, ExtraItem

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
        """Raw JSON text of a book design, or None when no model is available (fake client)."""
        return None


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


class FakeAiClient(AiClient):
    """Deterministic stand-in used when no AI key is set."""

    def extract(self, *, system: str, text: str, images: list[bytes] | None = None) -> ExtractedData:
        return ExtractedData(
            title="Sunny loft by the old harbour",
            property_type="apartment",
            address=ExtractedAddress(street="Harbour Street", number="12", zip="10115", city="Berlin", country="DE"),
            guests=4,
            bedrooms=2,
            bathrooms=1,
            checkin_from="15:00",
            checkin_until="22:00",
            checkout_by="11:00",
            wifi_name="Loft-Guest",
            wifi_password="harbour2024",
            parking="Free street parking in front of the house",
            checkin_notes="The key box is to the right of the front door. Code: 4711.",
            checkout_notes="Please load the dishwasher, take out the rubbish and leave the key in the key box.",
            rules=["No smoking inside", "Quiet hours from 22:00 to 07:00", "No parties or events"],
            extra=[ExtraItem(label="Rubbish", value="Bins are in the courtyard")],
            favourites=[ExtractedFavourite(name="Café Mira", category="cafe", note="Best breakfast in the street")],
            inferred_fields=["property_type"],
        )

    def generate_text(self, *, system: str, user: str, facts: dict, kind: str, language: str,
                      images: list[bytes] | None = None) -> str:
        self.last_images = list(images or [])  # lets tests see what would have been sent
        return _fake_text(kind, language, facts)


_L = {
    "de": {
        "hello": "Herzlich willkommen in {t}! ",
        "city": "Wir freuen uns, dass Sie Ihren Aufenthalt in {c} bei uns verbringen. ",
        "rest": "In diesem Heft finden Sie alles für Ihre Ankunft, das WLAN, die Hausregeln und unsere Tipps für die Umgebung. Wir wünschen Ihnen eine schöne Zeit.",
        "loc": "In der Nähe finden Sie: ",
        "fav": "Unsere Tipps: ",
        "cat": {"groceries": "Einkaufen", "food": "Essen", "transit": "Nahverkehr", "health": "Gesundheit",
                "sights": "Sehenswertes", "nature": "Natur", "nightlife": "Ausgehen"},
        "none": "Zur Umgebung liegen keine Daten vor.",
        "contact": "Bei Fragen während Ihres Aufenthalts sind wir jederzeit für Sie da. Danke, dass Sie bei uns wohnen.",
        "contact_named": "Ich bin {n} und bei Fragen jederzeit für Sie da. Danke, dass Sie bei uns wohnen.",
    },
    "en": {
        "hello": "Welcome to {t}! ",
        "city": "We are glad you are spending your stay in {c} with us. ",
        "rest": "This book has everything for your arrival, the Wi-Fi, the house rules and our tips for the area. We hope you have a wonderful stay.",
        "loc": "Nearby you will find: ",
        "fav": "Our tips: ",
        "cat": {"groceries": "Groceries", "food": "Food", "transit": "Transit", "health": "Health",
                "sights": "Sights", "nature": "Nature", "nightlife": "Nightlife"},
        "none": "No neighbourhood data is available.",
        "contact": "If you need anything during your stay, just get in touch. Thank you for staying with us.",
        "contact_named": "I am {n}, and I am happy to help with anything during your stay. Thank you for staying with us.",
    },
    "es": {
        "hello": "¡Bienvenido a {t}! ",
        "city": "Nos alegra que pase su estancia en {c} con nosotros. ",
        "rest": "En esta guía encontrará todo para su llegada, el wifi, las normas de la casa y nuestras recomendaciones de la zona. Le deseamos una estancia estupenda.",
        "loc": "Cerca encontrará: ",
        "fav": "Nuestras recomendaciones: ",
        "cat": {"groceries": "Compras", "food": "Comer", "transit": "Transporte", "health": "Salud",
                "sights": "Lugares de interés", "nature": "Naturaleza", "nightlife": "Ocio nocturno"},
        "none": "No hay datos de la zona disponibles.",
        "contact": "Si necesita algo durante su estancia, no dude en contactarnos. Gracias por alojarse con nosotros.",
        "contact_named": "Soy {n} y estaré encantado de ayudarle durante su estancia. Gracias por alojarse con nosotros.",
    },
}


def _fake_text(kind: str, language: str, facts: dict) -> str:
    t = _L.get(language, _L["en"])
    host = (facts.get("host") or {}).get("name")
    if kind == "welcome":
        d = facts.get("data", {})
        out = t["hello"].format(t=d.get("title") or "-")
        city = (d.get("address") or {}).get("city")
        if city:
            out += t["city"].format(c=city)
        return (out + t["rest"]).strip()
    if kind == "contact":
        return t["contact_named"].format(n=host) if host else t["contact"]
    cats = (facts.get("nearby") or {}).get("categories", [])
    favs = facts.get("favourites") or []
    if not cats and not favs:
        return t["none"]
    parts = []
    for c in cats:
        if c["items"]:
            items = "; ".join(f"{i['name']} ({i['distance_m']} m)" for i in c["items"])
            parts.append(f"{t['cat'].get(c['key'], c['key'])}: {items}")
    out = (t["loc"] + " | ".join(parts) + ".") if parts else ""
    if favs:
        out += ("\n\n" if out else "") + t["fav"] + ", ".join(f["name"] for f in favs) + "."
    return out.strip()
