"""Anthropic (Claude) integration: structured extraction + text generation, same interface as the OpenAI client."""
import base64
import logging
import types
from functools import lru_cache
from typing import Any, Union, get_args, get_origin

import anthropic
from pydantic import BaseModel, Field, create_model

from app.deck import DeckData, Slide
from app.extraction_schema import ExtractedData
from app.integrations.openai_client import AiClient

log = logging.getLogger("anthropic")

# Claude's structured outputs refuse a schema with more than 16 nullable ("X | None") parameters, and the extraction
# schema has about 30. So Claude gets the same fields in a schema without any: every value is a required string
# ("" = not stated), objects and lists are always present. `_from_wire` turns the answer back into ExtractedData.
_WIRE_NOTE = (
    "Fill every field. Use an empty string for anything the document does not state, and an empty list where "
    "nothing applies. Write numbers with digits only and a dot as decimal separator: no units, no currency, "
    "no thousands separators."
)


def _unwrap(annotation: Any) -> Any:
    """`X | None` -> X."""
    if get_origin(annotation) in (Union, types.UnionType):
        return next(a for a in get_args(annotation) if a is not type(None))
    return annotation


def _is_model(tp: Any) -> bool:
    return isinstance(tp, type) and issubclass(tp, BaseModel)


@lru_cache
def _wire_model(model: type[BaseModel]) -> type[BaseModel]:
    fields: dict[str, Any] = {}
    for name, info in model.model_fields.items():
        tp = _unwrap(info.annotation)
        if _is_model(tp):
            wire: Any = _wire_model(tp)
        elif get_origin(tp) is list:
            (item,) = get_args(tp)
            wire = list[_wire_model(item) if _is_model(item) else str]
        else:
            wire = str
        fields[name] = (wire, Field(..., description=info.description))
    return create_model(f"{model.__name__}Wire", **fields)


def _scalar(tp: Any, raw: str) -> Any:
    raw = raw.strip()
    if not raw:
        return None
    if tp in (int, float):
        try:
            number = float(raw)
        except ValueError:
            return None
        if tp is float:
            return number
        return int(number) if number.is_integer() else None
    return raw


def _from_wire(model: type[BaseModel], wire: BaseModel) -> BaseModel | None:
    """None when nothing in it was stated (matches what a nullable schema returns for a missing object)."""
    values: dict[str, Any] = {}
    for name, info in model.model_fields.items():
        tp, raw = _unwrap(info.annotation), getattr(wire, name)
        if _is_model(tp):
            values[name] = _from_wire(tp, raw)
        elif get_origin(tp) is list:
            (item,) = get_args(tp)
            items = [_from_wire(item, r) if _is_model(item) else _scalar(item, r) for r in raw]
            items = [i for i in items if i is not None]
            values[name] = items if items or info.is_required() or info.default is not None else None
        else:
            values[name] = _scalar(tp, raw)
    if all(v is None or v == [] for v in values.values()):
        return None
    return model.model_validate(values)


class AnthropicAiClient(AiClient):
    def __init__(self, api_key: str, model_extract: str, model_text: str, model_design: str | None = None,
                 model_short: str | None = None):
        # Claude reasons before it answers, so allow more time than a plain completion.
        self.client = anthropic.Anthropic(api_key=api_key, max_retries=3, timeout=180)
        self.model_extract = model_extract
        self.model_text = model_text
        self.model_design = model_design or model_text
        self.model_short = model_short or model_text

    def extract(self, *, system: str, text: str, images: list[bytes] | None = None) -> ExtractedData:
        content: list[dict] = [
            {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": base64.b64encode(img).decode()}}
            for img in images or []
        ]
        content.append({"type": "text", "text": f"<document>\n{text}\n</document>"})
        resp = self.client.messages.parse(
            model=self.model_extract,
            max_tokens=16000,
            system=f"{system}\n\n{_WIRE_NOTE}",
            messages=[{"role": "user", "content": content}],
            output_format=_wire_model(ExtractedData),
        )
        log.info("anthropic extract tokens in=%s out=%s", resp.usage.input_tokens, resp.usage.output_tokens)
        if resp.stop_reason == "refusal":
            raise ValueError("model refused the request")
        if resp.parsed_output is None:
            raise ValueError("model returned no parsable output")
        return _from_wire(ExtractedData, resp.parsed_output) or ExtractedData()

    def generate_text(self, *, system: str, user: str, facts: dict, kind: str, language: str,
                      images: list[bytes] | None = None) -> str:
        content: str | list[dict] = user
        if images:  # photos first, then the instructions that refer to them
            content = [
                {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(i).decode()}}
                for i in images
            ] + [{"type": "text", "text": user}]
        resp = self.client.messages.create(
            model=self.model_short if kind in self.SHORT_TEXT_KINDS else self.model_text,
            max_tokens=16000,
            system=system,
            messages=[{"role": "user", "content": content}],
        )
        log.info("anthropic text tokens in=%s out=%s", resp.usage.input_tokens, resp.usage.output_tokens)
        if resp.stop_reason == "refusal":
            raise ValueError("model refused the request")
        return "".join(b.text for b in resp.content if b.type == "text").strip()

    def _parse(self, system: str, user: str, model_cls):
        resp = self.client.messages.parse(
            model=self.model_text, max_tokens=16000, system=system,
            messages=[{"role": "user", "content": user}], output_format=model_cls,
        )
        log.info("anthropic deck tokens in=%s out=%s", resp.usage.input_tokens, resp.usage.output_tokens)
        if resp.stop_reason == "refusal":
            raise ValueError("model refused the request")
        if resp.parsed_output is None:
            raise ValueError("model returned no parsable output")
        return resp.parsed_output

    def generate_deck(self, *, system: str, user: str) -> DeckData:
        return self._parse(system, user, DeckData)

    def extract_deck(self, *, system: str, user: str) -> DeckData:
        return self._parse(system, user, DeckData)

    def draft_slide(self, *, system: str, user: str, slide_type: str) -> Slide:
        return self._parse(system, user, Slide)

    def generate_design(self, *, system: str, user: str) -> str | None:
        resp = self.client.messages.create(
            model=self.model_design,
            max_tokens=4000,
            system=system,
            messages=[{"role": "user", "content": user}],
        )
        log.info("anthropic design tokens in=%s out=%s", resp.usage.input_tokens, resp.usage.output_tokens)
        if resp.stop_reason == "refusal":
            return None
        return "".join(b.text for b in resp.content if b.type == "text").strip()
