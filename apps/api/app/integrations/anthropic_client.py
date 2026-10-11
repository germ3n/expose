"""Anthropic (Claude) integration: structured extraction + text generation, same interface as the OpenAI client."""
import base64
import logging

import anthropic

from app.extraction_schema import ExtractedData
from app.integrations.openai_client import AiClient

log = logging.getLogger("anthropic")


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
            system=system,
            messages=[{"role": "user", "content": content}],
            output_format=ExtractedData,
        )
        log.info("anthropic extract tokens in=%s out=%s", resp.usage.input_tokens, resp.usage.output_tokens)
        if resp.stop_reason == "refusal":
            raise ValueError("model refused the request")
        if resp.parsed_output is None:
            raise ValueError("model returned no parsable output")
        return resp.parsed_output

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
