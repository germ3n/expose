"""The AI client interface, its OpenAI implementation, and a deterministic fake (used without an API key)."""
import logging
from abc import ABC, abstractmethod

from app.cv import CvDraft

log = logging.getLogger("openai")


class AiClient(ABC):
    """Every call returns a CvDraft (app/cv.py): the CV shape with plain strings, as the model fills it."""

    @abstractmethod
    def generate_cv(self, *, system: str, user: str) -> CvDraft:
        """A full CV from the person's notes."""

    @abstractmethod
    def extract_cv(self, *, system: str, user: str) -> CvDraft:
        """A CV pulled from an uploaded document's text."""

    @abstractmethod
    def draft_cv_section(self, *, system: str, user: str, section: str) -> CvDraft:
        """One section drafted from the person's notes; only that section of the answer is used."""


class OpenAiClient(AiClient):
    def __init__(self, api_key: str, model: str):
        from openai import OpenAI

        self.client = OpenAI(api_key=api_key, max_retries=3, timeout=90)
        self.model = model

    def _parse(self, system: str, user: str) -> CvDraft:
        resp = self.client.chat.completions.parse(
            model=self.model,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            response_format=CvDraft,
        )
        log.info("openai cv tokens=%s", getattr(resp.usage, "total_tokens", None))
        parsed = resp.choices[0].message.parsed
        if parsed is None:
            raise ValueError("model returned no parsable output")
        return parsed

    def generate_cv(self, *, system: str, user: str) -> CvDraft:
        return self._parse(system, user)

    def extract_cv(self, *, system: str, user: str) -> CvDraft:
        return self._parse(system, user)

    def draft_cv_section(self, *, system: str, user: str, section: str) -> CvDraft:
        return self._parse(system, user)


class FakeAiClient(AiClient):
    """Always answers with the same sample CV, so the whole flow works locally and in tests."""

    def generate_cv(self, *, system: str, user: str) -> CvDraft:
        return _fake_cv()

    def extract_cv(self, *, system: str, user: str) -> CvDraft:
        return _fake_cv()

    def draft_cv_section(self, *, system: str, user: str, section: str) -> CvDraft:
        return _fake_cv()


def _fake_cv() -> CvDraft:
    return CvDraft.model_validate({
        "full_name": "Alex Morgan",
        "title": "Senior Product Designer",
        "email": "alex.morgan@example.com",
        "phone": "+49 30 1234567",
        "location": "Berlin, Germany",
        "website": "alexmorgan.example",
        "linkedin": "linkedin.com/in/alexmorgan",
        "summary": "Product designer with eight years of experience shipping B2B software. Leads design from "
                   "research to launch and has built two design systems used by more than forty engineers.",
        "experience": [
            {"role": "Senior Product Designer", "company": "Northwind", "location": "Berlin",
             "start": "03/2021", "end": "Present",
             "bullets": ["Redesigned invoicing onboarding, raising activation from 41% to 63%",
                         "Built the design system now used by six product teams",
                         "Mentors three designers"]},
            {"role": "Product Designer", "company": "Contoso", "location": "Hamburg",
             "start": "06/2017", "end": "02/2021",
             "bullets": ["Designed the mobile app from first prototype to 120,000 monthly users",
                         "Ran 60+ customer interviews to shape the roadmap"]},
        ],
        "education": [
            {"degree": "B.A. Communication Design", "school": "University of Applied Sciences Potsdam",
             "location": "Potsdam", "start": "2013", "end": "2017", "details": "Thesis on accessible form design"},
        ],
        "skills": [
            {"name": "Design", "items": ["Product design", "Design systems", "Prototyping", "User research"]},
            {"name": "Tools", "items": ["Figma", "Framer", "HTML & CSS"]},
        ],
        "languages": [{"name": "German", "level": "Native"}, {"name": "English", "level": "C1"}],
        "extras": [{"title": "Google UX Design Certificate", "detail": "2020"}],
    })
