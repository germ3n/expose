"""Versioned prompt templates in apps/api/prompts/<name>.<version>.md (string.Template placeholders)."""
from functools import lru_cache
from string import Template

from app.config import get_settings

# welcome book: the welcome message gets the rental's photos (welcome_photos explains how to use them)
PROMPT_VERSIONS = {"system": "v1", "welcome": "v1", "welcome_photos": "v1", "location": "v2", "contact": "v2",
                   "extract": "v1", "extract_web": "v1", "design": "v1"}
LANGUAGE_NAMES = {"de": "German", "en": "English", "es": "Spanish"}
_ENGLISH = {
    "GB": "British English (UK spelling and vocabulary: colour, flat, lift, rubbish, metres, holiday)",
    "US": "American English (US spelling and vocabulary: color, apartment, elevator, trash, feet and miles, vacation)",
}


def language_name(lang: str, variant: str | None = None) -> str:
    """Language name for the prompts; English is British or American depending on the rental's country."""
    if lang == "en":
        return _ENGLISH.get(variant or "GB", _ENGLISH["GB"])
    return LANGUAGE_NAMES[lang]
TONES = {
    "minimal": "clear, calm and concise",
    "elegant": "warm and refined",
    "luxury": "gracious and polished",
    "modern": "friendly, fresh and direct",
}


@lru_cache
def _load(name: str, version: str) -> Template:
    path = get_settings().prompts_dir / f"{name}.{version}.md"
    return Template(path.read_text(encoding="utf-8"))


def render(name: str, **values: str) -> str:
    return _load(name, PROMPT_VERSIONS[name]).safe_substitute(**values)


@lru_cache
def design_language() -> str:
    """The design language document (prompts/brochure.md) that drives generated designs."""
    from app.services.design import directions_markdown, font_catalog_markdown

    text = (get_settings().prompts_dir / "brochure.md").read_text(encoding="utf-8")
    return text.replace("{{FONT_CATALOG}}", font_catalog_markdown()).replace("{{DIRECTIONS}}", directions_markdown())
