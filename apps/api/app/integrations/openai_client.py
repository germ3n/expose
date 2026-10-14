"""The AI client interface, its OpenAI implementation, and a deterministic fake (used without an API key)."""
import logging
from abc import ABC, abstractmethod

from pydantic import BaseModel

from app.cv import CvDraft
from app.kit import KitDraft

log = logging.getLogger("openai")


class AiClient(ABC):
    """CV calls return a CvDraft (app/cv.py), the kit call a KitDraft (app/kit.py): plain strings and lists, as the
    model fills them."""

    @abstractmethod
    def generate_cv(self, *, system: str, user: str) -> CvDraft:
        """A full CV from the person's notes."""

    @abstractmethod
    def extract_cv(self, *, system: str, user: str) -> CvDraft:
        """A CV pulled from an uploaded document's text."""

    @abstractmethod
    def draft_cv_section(self, *, system: str, user: str, section: str) -> CvDraft:
        """One section drafted from the person's notes; only that section of the answer is used."""

    @abstractmethod
    def generate_kit(self, *, system: str, user: str) -> KitDraft:
        """Cover letter, 30-60-90 day plan and LinkedIn messages for one job."""


class OpenAiClient(AiClient):
    def __init__(self, api_key: str, model: str):
        from openai import OpenAI

        self.client = OpenAI(api_key=api_key, max_retries=3, timeout=90)
        self.model = model

    def _parse(self, system: str, user: str, schema: type[BaseModel] = CvDraft):
        resp = self.client.chat.completions.parse(
            model=self.model,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            response_format=schema,
        )
        log.info("openai %s tokens=%s", schema.__name__, getattr(resp.usage, "total_tokens", None))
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

    def generate_kit(self, *, system: str, user: str) -> KitDraft:
        return self._parse(system, user, KitDraft)


class FakeAiClient(AiClient):
    """Always answers with the same sample CV, so the whole flow works locally and in tests."""

    def generate_cv(self, *, system: str, user: str) -> CvDraft:
        return _fake_cv()

    def extract_cv(self, *, system: str, user: str) -> CvDraft:
        return _fake_cv()

    def draft_cv_section(self, *, system: str, user: str, section: str) -> CvDraft:
        return _fake_cv()

    def generate_kit(self, *, system: str, user: str) -> KitDraft:
        self.last_kit_prompt = user  # lets tests see what would have been sent
        return _fake_kit()


def _fake_kit() -> KitDraft:
    return KitDraft.model_validate({
        "letter_subject": "Application for the Senior Product Designer role",
        "letter_greeting": "Dear Ms Weber,",
        "letter_paragraphs": [
            "Your posting for a Senior Product Designer caught my attention because it asks for exactly what I have "
            "done for the last eight years: taking B2B products from research to launch.",
            "At Northwind I redesigned the invoicing onboarding and raised activation from 41% to 63%, and I built "
            "the design system six product teams use today. I would bring the same focus on measurable outcomes.",
            "I would welcome the chance to talk about how I can help your team ship faster with fewer surprises.",
        ],
        "letter_closing": "Kind regards",
        "plan_focus": "Learn the product and the people first, then deliver one visible improvement by day 90.",
        "days30": ["Meet every product team and its engineers", "Review research and analytics of the core flows"],
        "days60": ["Agree on the design priorities with product management", "Ship the first small UX fixes"],
        "days90": ["Present a design-system roadmap", "Measure the first improvement against its baseline"],
        "connection_note": "Hi Anna, I just applied for the Senior Product Designer role at Fabrikam. I have built "
                           "design systems for B2B products and would love to connect.",
        "hiring_manager_message": "Hi Anna, I applied for the Senior Product Designer role today. At Northwind I "
                                  "raised onboarding activation from 41% to 63%. Could we talk for 15 minutes?",
        "referral_message": "Hi, I saw you work at Fabrikam. I am applying for the Senior Product Designer role and "
                            "would value your view of the team. Would you be open to referring me?",
        "follow_up_message": "Hi Anna, a short follow-up on my application for the Senior Product Designer role. "
                             "I am still very interested and happy to share more work samples.",
    })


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
