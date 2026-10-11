"""Provider selection and the Anthropic client (SDK stubbed, no network)."""
from types import SimpleNamespace

from app.config import Settings
from app.extraction_schema import ExtractedData
from app.integrations.anthropic_client import AnthropicAiClient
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


class _Messages:
    def __init__(self):
        self.calls = []

    def parse(self, **kw):
        self.calls.append(kw)
        return SimpleNamespace(usage=SimpleNamespace(input_tokens=1, output_tokens=2), stop_reason="end_turn",
                               parsed_output=ExtractedData(title="Loft"))

    def create(self, **kw):
        self.calls.append(kw)
        return SimpleNamespace(usage=SimpleNamespace(input_tokens=1, output_tokens=2), stop_reason="end_turn",
                               content=[SimpleNamespace(type="thinking", thinking=""),
                                        SimpleNamespace(type="text", text="  Hello  ")])


def test_anthropic_client_request_shape():
    c = AnthropicAiClient("sk-ant-x", "m-extract", "m-text")
    c.client = SimpleNamespace(messages=_Messages())
    out = c.extract(system="sys", text="doc", images=[b"\x89PNG"])
    assert out.title == "Loft"
    call = c.client.messages.calls[0]
    assert call["model"] == "m-extract" and call["system"] == "sys" and call["output_format"] is ExtractedData
    blocks = call["messages"][0]["content"]
    assert blocks[0]["type"] == "image" and blocks[0]["source"]["media_type"] == "image/png"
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
