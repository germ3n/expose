"""The CV domain: the content model stored per CV and the sections it is edited in.

This replaces the real-estate property model as the core of the product. A CV is a person's contact details, a
short profile, and lists of experience, education, skills, languages and extras; the AI fills it, the wizard edits
it section by section, and the page renderer draws it on A4.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from typing_extensions import Annotated

# The sections a CV is edited in, in the order the wizard walks them.
SECTIONS = ("contact", "summary", "experience", "education", "skills", "languages", "extras")
Section = Literal["contact", "summary", "experience", "education", "skills", "languages", "extras"]

# Which CvData fields belong to each section (a section draft may only change these).
SECTION_FIELDS: dict[str, tuple[str, ...]] = {
    "contact": ("full_name", "title", "email", "phone", "location", "website", "linkedin"),
    "summary": ("summary",),
    "experience": ("experience",),
    "education": ("education",),
    "skills": ("skills",),
    "languages": ("languages",),
    "extras": ("extras",),
}
# Sections the AI can draft from notes (contact details are facts the person types in).
DRAFTABLE = tuple(s for s in SECTIONS if s != "contact")

Str = Annotated[str, StringConstraints(max_length=200)]
Line = Annotated[str, StringConstraints(max_length=400)]
Long = Annotated[str, StringConstraints(max_length=2000)]


class Experience(BaseModel):
    """One job. Dates are free text ("03/2021", "2021", "Present") so every country's convention fits."""
    model_config = ConfigDict(extra="forbid")
    role: Str | None = None
    company: Str | None = None
    location: Str | None = None
    start: Str | None = None
    end: Str | None = None
    bullets: list[Line] | None = Field(None, max_length=8)   # achievements and responsibilities


class Education(BaseModel):
    model_config = ConfigDict(extra="forbid")
    degree: Str | None = None
    school: Str | None = None
    location: Str | None = None
    start: Str | None = None
    end: Str | None = None
    details: Line | None = None      # grade, thesis, focus


class SkillGroup(BaseModel):
    """A named group of skills, e.g. name "Languages", items ["Python", "Go"]. The name may be empty."""
    model_config = ConfigDict(extra="forbid")
    name: Str | None = None
    items: list[Str] = Field(default_factory=list, max_length=20)


class Language(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Str
    level: Str | None = None         # "Native", "C1", "Fluent"


class Extra(BaseModel):
    """Anything else worth a line: certifications, projects, awards, volunteering."""
    model_config = ConfigDict(extra="forbid")
    title: Str
    detail: Line | None = None


class CvData(BaseModel):
    """Everything that belongs to a CV."""
    model_config = ConfigDict(extra="forbid")
    kind: Literal["cv"] = "cv"                               # marks the stored document as a CV
    full_name: Str | None = None
    title: Str | None = None                                 # the headline under the name, e.g. "Product Designer"
    email: Str | None = None
    phone: str | None = Field(None, max_length=60)
    location: Str | None = None
    website: Str | None = None
    linkedin: Str | None = None
    summary: Long | None = None                              # the short profile paragraph
    experience: list[Experience] = Field(default_factory=list, max_length=20)
    education: list[Education] = Field(default_factory=list, max_length=10)
    skills: list[SkillGroup] = Field(default_factory=list, max_length=10)
    languages: list[Language] = Field(default_factory=list, max_length=10)
    extras: list[Extra] = Field(default_factory=list, max_length=15)
    theme: str | None = Field(None, max_length=32)           # page design (lib/cv/themes); None = default
    accent: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")  # own accent colour; None = the design's
    font: str | None = Field(None, max_length=32)            # own font pairing (lib/cv/themes FONTS); None = the design's
    #: id of the uploaded portrait (served at /api/files/{id}); set by the server from the stored file, never by
    #: the client or the model (services/cv_svc.py)
    photo: str | None = Field(None, max_length=64)


# ---- what the AI model fills -----------------------------------------------------------------------------
# Structured-output APIs reject or ignore parts of the storage schema above (nullable fields beyond a small number,
# length limits, defaults). So the model gets the same shape with plain required strings and lists: "" means "not
# stated", an empty list "nothing applies". `to_cv` turns the answer into a CvData, cut to the storage limits.
class _Draft(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ExperienceDraft(_Draft):
    role: str
    company: str
    location: str
    start: str
    end: str
    bullets: list[str]


class EducationDraft(_Draft):
    degree: str
    school: str
    location: str
    start: str
    end: str
    details: str


class SkillGroupDraft(_Draft):
    name: str
    items: list[str]


class LanguageDraft(_Draft):
    name: str
    level: str


class ExtraDraft(_Draft):
    title: str
    detail: str


class CvDraft(_Draft):
    full_name: str
    title: str
    email: str
    phone: str
    location: str
    website: str
    linkedin: str
    summary: str
    experience: list[ExperienceDraft]
    education: list[EducationDraft]
    skills: list[SkillGroupDraft]
    languages: list[LanguageDraft]
    extras: list[ExtraDraft]

    def to_cv(self) -> "CvData":
        def t(v: str, n: int = 200) -> str | None:
            return v.strip()[:n] or None

        def many(values: list[str], n: int, count: int) -> list[str]:
            return [x for x in (v.strip()[:n] for v in values) if x][:count]

        return normalise(CvData(
            full_name=t(self.full_name), title=t(self.title), email=t(self.email), phone=t(self.phone, 60),
            location=t(self.location), website=t(self.website), linkedin=t(self.linkedin),
            summary=t(self.summary, 2000),
            experience=[Experience(role=t(e.role), company=t(e.company), location=t(e.location), start=t(e.start),
                                   end=t(e.end), bullets=many(e.bullets, 400, 8) or None)
                        for e in self.experience[:20]],
            education=[Education(degree=t(e.degree), school=t(e.school), location=t(e.location), start=t(e.start),
                                 end=t(e.end), details=t(e.details, 400)) for e in self.education[:10]],
            skills=[SkillGroup(name=t(g.name), items=many(g.items, 200, 20)) for g in self.skills[:10]],
            languages=[Language(name=x.name.strip()[:200], level=t(x.level)) for x in self.languages[:10]],
            extras=[Extra(title=x.title.strip()[:200], detail=t(x.detail, 400)) for x in self.extras[:15]],
        ))


def new_cv(full_name: str | None = None) -> CvData:
    return CvData(full_name=full_name)


def normalise(cv: CvData) -> CvData:
    """Drop the empty rows a form or a model leaves behind, so the page never draws a blank entry."""
    cv.experience = [e for e in cv.experience if e.role or e.company or e.bullets]
    for e in cv.experience:
        e.bullets = [b for b in (e.bullets or []) if b.strip()] or None
    cv.education = [e for e in cv.education if e.degree or e.school]
    for g in cv.skills:
        g.items = [i for i in g.items if i.strip()]
    cv.skills = [g for g in cv.skills if g.items]
    cv.languages = [lang for lang in cv.languages if lang.name.strip()]
    cv.extras = [x for x in cv.extras if x.title.strip()]
    return cv
