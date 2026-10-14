"""Anthropic (Claude) implementation of the AI client."""
import logging

import anthropic
from pydantic import BaseModel

from app.cv import CvDraft
from app.integrations.openai_client import AiClient
from app.kit import KitDraft

log = logging.getLogger("anthropic")


class AnthropicAiClient(AiClient):
    def __init__(self, api_key: str, model: str):
        # Claude reasons before it answers, so allow more time than a plain completion.
        self.client = anthropic.Anthropic(api_key=api_key, max_retries=3, timeout=180)
        self.model = model

    def _parse(self, system: str, user: str, schema: type[BaseModel] = CvDraft):
        resp = self.client.messages.parse(
            model=self.model, max_tokens=16000, system=system,
            messages=[{"role": "user", "content": user}], output_format=schema,
        )
        log.info("anthropic %s tokens in=%s out=%s", schema.__name__, resp.usage.input_tokens,
                 resp.usage.output_tokens)
        if resp.stop_reason == "refusal":
            raise ValueError("model refused the request")
        if resp.parsed_output is None:
            raise ValueError("model returned no parsable output")
        return resp.parsed_output

    def generate_cv(self, *, system: str, user: str) -> CvDraft:
        return self._parse(system, user)

    def extract_cv(self, *, system: str, user: str) -> CvDraft:
        return self._parse(system, user)

    def draft_cv_section(self, *, system: str, user: str, section: str) -> CvDraft:
        return self._parse(system, user)

    def generate_kit(self, *, system: str, user: str) -> KitDraft:
        return self._parse(system, user, KitDraft)
