"""The application kit: everything for applying to one job, built from a CV and the job ad.

A kit is its own document (one `exposes` row, data.kind == "kit"), separate from the CV it was made from: one CV,
many applications. It holds a snapshot of that CV (so later edits to the CV do not change a letter that was already
sent), the job (role, company, ad text, company page, contact person, tone), and what the AI wrote: a cover letter,
a 30-60-90 day plan, and messages for LinkedIn. The letter and the plan are printed in the CV's design; the messages
are copied from the editor and also printed on a last page.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from typing_extensions import Annotated

from app.cv import CvData

Tone = Literal["confident", "concise", "technical"]
TONES: tuple[str, ...] = ("confident", "concise", "technical")

Str = Annotated[str, StringConstraints(max_length=200)]
Line = Annotated[str, StringConstraints(max_length=400)]
Para = Annotated[str, StringConstraints(max_length=1500)]

CONNECTION_NOTE_MAX = 300  # LinkedIn's limit for a note with a connection request


class Letter(BaseModel):
    model_config = ConfigDict(extra="forbid")
    recipient: str | None = Field(None, max_length=400)  # address block: contact person, company, address lines
    date: Str | None = None                               # free text, as it should be printed
    subject: Line | None = None                          # "Application for Senior Product Designer"
    greeting: Str | None = None
    paragraphs: list[Para] = Field(default_factory=list, max_length=8)
    closing: Str | None = None                           # "Kind regards"


class Plan(BaseModel):
    """What the person would do in their first three months in the role."""
    model_config = ConfigDict(extra="forbid")
    focus: Line | None = None                            # one sentence above the three columns
    days30: list[Line] = Field(default_factory=list, max_length=6)
    days60: list[Line] = Field(default_factory=list, max_length=6)
    days90: list[Line] = Field(default_factory=list, max_length=6)


class Outreach(BaseModel):
    model_config = ConfigDict(extra="forbid")
    connection_note: str | None = Field(None, max_length=CONNECTION_NOTE_MAX)  # with a connection request
    hiring_manager: str | None = Field(None, max_length=2000)  # message to the hiring manager or recruiter
    referral: str | None = Field(None, max_length=2000)        # to someone who works there, asking for a referral
    follow_up: str | None = Field(None, max_length=1500)       # a week after applying


class KitData(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: Literal["kit"] = "kit"
    #: snapshot of the CV the kit is made from (also its design: theme, accent, font); set by the server
    cv: CvData | None = None
    source_cv_id: str | None = Field(None, max_length=64)  # the CV document it was taken from, if any
    role: Str | None = None
    company: Str | None = None
    hiring_manager: Str | None = None                      # contact person named in the ad, if any
    job_text: str | None = Field(None, max_length=15000)   # the pasted job ad
    company_url: str | None = Field(None, max_length=500)  # job or company page, read when the kit is written
    tone: Tone = "confident"
    letter: Letter = Field(default_factory=Letter)
    plan: Plan = Field(default_factory=Plan)
    outreach: Outreach = Field(default_factory=Outreach)


class KitIn(BaseModel):
    """What the editor saves: the job and the texts. The CV snapshot is set by the server, never by the client."""
    model_config = ConfigDict(extra="forbid")
    role: Str | None = None
    company: Str | None = None
    hiring_manager: Str | None = None
    job_text: str | None = Field(None, max_length=15000)
    company_url: str | None = Field(None, max_length=500)
    tone: Tone = "confident"
    letter: Letter = Field(default_factory=Letter)
    plan: Plan = Field(default_factory=Plan)
    outreach: Outreach = Field(default_factory=Outreach)


# ---- what the AI model fills (plain required strings and lists, as in app/cv.py) -------------------------
class KitDraft(BaseModel):
    model_config = ConfigDict(extra="forbid")
    letter_subject: str
    letter_greeting: str
    letter_paragraphs: list[str]
    letter_closing: str
    plan_focus: str
    days30: list[str]
    days60: list[str]
    days90: list[str]
    connection_note: str
    hiring_manager_message: str
    referral_message: str
    follow_up_message: str

    def apply_to(self, kit: KitData) -> KitData:
        """Writes the texts into `kit`, cut to the storage limits. The job and the CV snapshot stay as they are."""
        def t(v: str, n: int) -> str | None:
            return v.strip()[:n] or None

        def many(values: list[str], n: int, count: int) -> list[str]:
            return [x for x in (v.strip()[:n] for v in values) if x][:count]

        note = self.connection_note.strip()
        if len(note) > CONNECTION_NOTE_MAX:  # cut at a word, never mid-word
            note = note[: CONNECTION_NOTE_MAX - 1].rsplit(" ", 1)[0].rstrip(",;:") + "…"
        kit.letter = Letter(recipient=kit.letter.recipient, date=kit.letter.date,
                            subject=t(self.letter_subject, 400), greeting=t(self.letter_greeting, 200),
                            paragraphs=many(self.letter_paragraphs, 1500, 8), closing=t(self.letter_closing, 200))
        kit.plan = Plan(focus=t(self.plan_focus, 400), days30=many(self.days30, 400, 6),
                        days60=many(self.days60, 400, 6), days90=many(self.days90, 400, 6))
        kit.outreach = Outreach(connection_note=note or None, hiring_manager=t(self.hiring_manager_message, 2000),
                                referral=t(self.referral_message, 2000), follow_up=t(self.follow_up_message, 1500))
        return kit


def is_kit(data: dict | None) -> bool:
    return (data or {}).get("kind") == "kit"
