"""Versioned prompt templates in apps/api/prompts/<name>.<version>.md (string.Template placeholders)."""
from functools import lru_cache
from string import Template

from app.config import get_settings

PROMPT_VERSIONS = {"system": "v1", "object": "v1", "location": "v1", "extract": "v1"}
LANGUAGE_NAMES = {"de": "German", "en": "English", "es": "Spanish"}
TONES = {
    "minimal": "clear, sober and concise",
    "elegant": "refined and elegant",
    "luxury": "exclusive, upscale and polished",
    "modern": "fresh, modern and direct",
}


@lru_cache
def _load(name: str, version: str) -> Template:
    path = get_settings().prompts_dir / f"{name}.{version}.md"
    return Template(path.read_text(encoding="utf-8"))


def render(name: str, **values: str) -> str:
    return _load(name, PROMPT_VERSIONS[name]).safe_substitute(**values)
