"""Versioned prompt templates in apps/api/prompts/<name>.<version>.md (string.Template placeholders)."""
from functools import lru_cache
from string import Template

from app.config import get_settings

# system/object v2: premium exposé voice from brochure.md section 6 (concrete, short paragraphs, claim line)
PROMPT_VERSIONS = {"system": "v2", "object": "v2", "location": "v1", "extract": "v1", "design": "v1"}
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


@lru_cache
def design_language() -> str:
    """The design language document (prompts/brochure.md) that drives generated designs."""
    from app.services.design import directions_markdown, font_catalog_markdown

    text = (get_settings().prompts_dir / "brochure.md").read_text(encoding="utf-8")
    return text.replace("{{FONT_CATALOG}}", font_catalog_markdown()).replace("{{DIRECTIONS}}", directions_markdown())
