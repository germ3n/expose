"""Provider selection and the Anthropic client (SDK stubbed, no network)."""
from types import SimpleNamespace

from app.config import Settings
from app.extraction_schema import ExtractedData
from app.integrations.anthropic_client import AnthropicAiClient, _wire_model
from app.integrations.openai_client import FakeAiClient, OpenAiClient
from app.integrations.registry import build_ai


def _settings(**kw) -> Settings:
    base = dict(openai_api_key="", anthropic_api_key="", ai_provider="", _env_file=None)
    return Settings(**{**base, **kw})


def test_provider_selection():
    assert isinstance(build_ai(_settings()), FakeAiClient)
    assert isinstance(build_ai(_settings(openai_api_key="sk-x")), OpenAiClient)
    assert isinstance(build_ai(_settings(anthropic_api_key="sk-ant-x")), AnthropicAiClient)
    # both keys: OpenAI unless AI_PROVIDER says otherwise
    both = dict(openai_api_key="sk-x", anthropic_api_key="sk-ant-x")
    assert isinstance(build_ai(_settings(**both)), OpenAiClient)
    assert isinstance(build_ai(_settings(**both, ai_provider="anthropic")), AnthropicAiClient)
    # an explicitly chosen provider without its key falls back to the fake
    assert isinstance(build_ai(_settings(openai_api_key="sk-x", ai_provider="anthropic")), FakeAiClient)


def _blank(model) -> dict:
    """An answer in the wire schema with nothing stated."""
    out = {}
    for name, info in model.model_fields.items():
        tp = info.annotation
        out[name] = "" if tp is str else [] if getattr(tp, "__origin__", None) is list else _blank(tp)
    return out


_WIRE = _wire_model(ExtractedData)
_WIRE_ANSWER = {
    **_blank(_WIRE), "title": "Loft", "price": "450000", "rooms": "3.5", "bedrooms": "2.0", "floor": "third",
    "features": ["Balkon", " "], "extra": [{"label": "Stellplatz", "value": "1"}], "inferred_fields": ["rooms"],
    "address": {**_blank(_WIRE.model_fields["address"].annotation), "city": "Berlin"},
}


def test_anthropic_schema_has_no_nullable_or_optional_fields():
    """Claude rejects schemas with more than 16 nullable parameters (and limits optional ones)."""
    import json

    schema = _WIRE.model_json_schema()
    assert "anyOf" not in json.dumps(schema) and '"null"' not in json.dumps(schema)
    for obj in [schema, *schema["$defs"].values()]:
        assert sorted(obj["required"]) == sorted(obj["properties"])
    assert set(schema["properties"]) == set(ExtractedData.model_fields)


class _Messages:
    def __init__(self):
        self.calls = []

    def parse(self, **kw):
        self.calls.append(kw)
        wire = kw["output_format"].model_validate(_WIRE_ANSWER)
        return SimpleNamespace(usage=SimpleNamespace(input_tokens=1, output_tokens=2), stop_reason="end_turn",
                               parsed_output=wire)

    def create(self, **kw):
        self.calls.append(kw)
        return SimpleNamespace(usage=SimpleNamespace(input_tokens=1, output_tokens=2), stop_reason="end_turn",
                               content=[SimpleNamespace(type="thinking", thinking=""),
                                        SimpleNamespace(type="text", text="  Hello  ")])


def test_anthropic_client_request_shape():
    c = AnthropicAiClient("sk-ant-x", "m-extract", "m-text")
    c.client = SimpleNamespace(messages=_Messages())
    out = c.extract(system="sys", text="doc", images=[b"\x89PNG"])
    assert out.title == "Loft" and out.price == 450000.0 and out.rooms == 3.5 and out.bedrooms == 2
    assert out.floor is None  # not a number: dropped instead of failing the whole extraction
    assert out.heating is None and out.energy is None and out.address.city == "Berlin" and out.address.street is None
    assert out.features == ["Balkon"] and out.extra[0].label == "Stellplatz" and out.inferred_fields == ["rooms"]
    call = c.client.messages.calls[0]
    assert call["model"] == "m-extract" and call["system"].startswith("sys\n\n") and call["output_format"] is _WIRE
    blocks = call["messages"][0]["content"]
    assert blocks[0]["type"] == "image" and blocks[0]["source"]["media_type"] == "image/jpeg"
    assert blocks[-1] == {"type": "text", "text": "<document>\ndoc\n</document>"}
    assert c.generate_text(system="s", user="u", facts={}, kind="object", language="en") == "Hello"
    assert c.client.messages.calls[1]["model"] == "m-text"


def test_design_model_is_separate_and_falls_back_to_the_text_model():
    from app.integrations.anthropic_client import AnthropicAiClient
    from app.integrations.openai_client import OpenAiClient

    assert AnthropicAiClient("sk-ant-x", "m-extract", "m-text").model_design == "m-text"
    assert AnthropicAiClient("sk-ant-x", "m-extract", "m-text", "m-design").model_design == "m-design"
    assert OpenAiClient("sk-x", "m-extract", "m-text", "m-design").model_design == "m-design"
    assert OpenAiClient("sk-x", "m-extract", "m-text").model_design == "m-text"


def test_short_texts_use_their_own_model_and_fall_back_to_the_text_model():
    c = AnthropicAiClient("sk-ant-x", "m-extract", "m-text", None, "m-short")
    c.client = SimpleNamespace(messages=_Messages())
    for kind in ("contact", "location", "object"):
        c.generate_text(system="s", user="u", facts={}, kind=kind, language="en")
    models = [call["model"] for call in c.client.messages.calls]
    assert models == ["m-short", "m-short", "m-text"]  # the description keeps the text model
    plain = AnthropicAiClient("sk-ant-x", "m-extract", "m-text")
    plain.client = SimpleNamespace(messages=_Messages())
    plain.generate_text(system="s", user="u", facts={}, kind="contact", language="en")
    assert plain.client.messages.calls[0]["model"] == "m-text"

    from app.integrations.openai_client import OpenAiClient

    assert OpenAiClient("sk-x", "e", "t", None, "s").model_short == "s"
    assert OpenAiClient("sk-x", "e", "t").model_short == "t"


def test_invalid_extracted_values_are_dropped_one_by_one():
    """A too long `extra` label (common on listing pages) used to crash the whole import."""
    from app.extraction_schema import ExtraItem
    from app.services.extraction import extracted_to_flat

    x = ExtractedData(
        title="Loft", year_built=99999, features=["ok", "x" * 200, "also ok", "y" * 200],
        extra=[ExtraItem(label="L" * 80, value="too long a label"), ExtraItem(label="Stellplatz", value="1")],
    )
    flat, _ = extracted_to_flat(x, "DE")
    assert flat["title"] == "Loft" and "year_built" not in flat
    assert flat["features"] == ["ok", "also ok"]
    assert flat["extra"] == {"Stellplatz": "1"}
