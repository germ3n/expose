"""Versioned prompt templates in apps/api/prompts/<name>.<version>.md (string.Template placeholders)."""
from functools import lru_cache
from string import Template

from app.config import get_settings

PROMPT_VERSIONS = {"cv_system": "v1", "cv_generate": "v1", "cv_extract": "v1", "cv_section": "v1",
                   "kit_system": "v1", "kit_generate": "v1"}
LANGUAGE_NAMES = {"de": "German", "en": "English", "es": "Spanish"}


def language_name(lang: str) -> str:
    return LANGUAGE_NAMES[lang]


@lru_cache
def _load(name: str, version: str) -> Template:
    path = get_settings().prompts_dir / f"{name}.{version}.md"
    return Template(path.read_text(encoding="utf-8"))


def render(name: str, **values: str) -> str:
    return _load(name, PROMPT_VERSIONS[name]).safe_substitute(**values)
