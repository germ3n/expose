"""The pitch-deck domain: the slide set of an investor deck and the content model stored per deck.

This replaces the real-estate property model as the core of the product. A deck is a company plus an ordered list
of slides; each slide has a type (one of the classic investor-deck sections) and a small, uniform content shape
(headline, subhead, bullets, metrics, note) that the AI fills, the wizard edits and the slide renderer draws.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from typing_extensions import Annotated

# The twelve sections of a standard investor pitch deck, in their default order.
SLIDE_TYPES = (
    "cover",          # company name, tagline, the one-line what-we-do
    "problem",        # the pain, who feels it, why it matters now
    "solution",       # the product's answer to the problem
    "product",        # how it works, the experience, a screenshot/demo
    "market",         # size and shape of the opportunity (TAM/SAM/SOM)
    "business_model", # how the company makes money
    "traction",       # proof: revenue, users, growth, milestones
    "competition",    # the landscape and the unfair advantage
    "gtm",            # go-to-market: how customers are reached and kept
    "team",           # the founders and why they win
    "financials",     # projections and key assumptions
    "ask",            # how much is raised, use of funds, contact
)
SlideType = Literal[
    "cover", "problem", "solution", "product", "market", "business_model",
    "traction", "competition", "gtm", "team", "financials", "ask",
]

Str = Annotated[str, StringConstraints(max_length=600)]
Long = Annotated[str, StringConstraints(max_length=4000)]


class Metric(BaseModel):
    """A single number on a slide (traction/market/financials), e.g. label "ARR", value "€1.2M"."""
    model_config = ConfigDict(extra="forbid")
    label: str = Field(max_length=80)
    value: str = Field(max_length=80)


class Slide(BaseModel):
    """One slide. Not every field is used by every type; the renderer and prompts know which fit each type."""
    model_config = ConfigDict(extra="forbid")
    type: SlideType
    headline: Str | None = None                 # the slide's main line
    subhead: Str | None = None                  # a supporting line under the headline
    body: Long | None = None                    # a short paragraph
    bullets: list[Str] | None = Field(None, max_length=8)   # key points
    metrics: list[Metric] | None = Field(None, max_length=6)  # numbers to highlight
    note: Long | None = None                    # speaker note (not shown on the slide)


class DeckData(BaseModel):
    """Everything that belongs to a deck: the company facts and the ordered slides."""
    model_config = ConfigDict(extra="forbid")
    company: str | None = Field(None, max_length=160)
    tagline: str | None = Field(None, max_length=200)       # the one-liner under the company name
    industry: str | None = Field(None, max_length=120)
    stage: Literal["idea", "pre_seed", "seed", "series_a", "series_b", "growth"] | None = None
    website: str | None = Field(None, max_length=200)
    raising: str | None = Field(None, max_length=80)        # the amount being raised, e.g. "€2M"
    contact_name: str | None = Field(None, max_length=160)
    contact_email: str | None = Field(None, max_length=200)
    theme: str | None = Field(None, max_length=32)   # presentation theme (lib/deck/themes); None = default
    slides: list[Slide] = Field(default_factory=list, max_length=30)


# Per-slide authoring metadata: the human title, the one-line brief shown in the wizard, and the short answers the
# guided form collects to seed the AI draft. Keys are stable; the display strings are translated in the web app.
SLIDE_META: dict[str, dict] = {
    "cover":          {"brief": "Company, tagline and the one sentence that says what you do.",
                       "asks": ["company", "one_liner"]},
    "problem":        {"brief": "The pain you remove, who feels it, and why it matters now.",
                       "asks": ["who", "pain", "why_now"]},
    "solution":       {"brief": "Your answer to that problem, in plain terms.",
                       "asks": ["solution", "key_benefit"]},
    "product":        {"brief": "How it works and what using it feels like.",
                       "asks": ["how_it_works", "highlights"]},
    "market":         {"brief": "How big the opportunity is and who exactly you serve.",
                       "asks": ["segment", "market_size"]},
    "business_model": {"brief": "How you make money and what a customer is worth.",
                       "asks": ["pricing", "unit_economics"]},
    "traction":       {"brief": "Proof it's working: revenue, users, growth, milestones.",
                       "asks": ["metrics", "milestones"]},
    "competition":    {"brief": "The alternatives and why you win against them.",
                       "asks": ["alternatives", "advantage"]},
    "gtm":            {"brief": "How you reach customers and keep them.",
                       "asks": ["channels", "motion"]},
    "team":           {"brief": "The founders and why this team wins.",
                       "asks": ["founders", "why_us"]},
    "financials":     {"brief": "Where the numbers go over the next few years, and the key assumptions.",
                       "asks": ["projection", "assumptions"]},
    "ask":            {"brief": "How much you're raising, what it buys, and how to reach you.",
                       "asks": ["amount", "use_of_funds"]},
}


def default_slides() -> list[Slide]:
    """An empty deck: one slide of each type in the standard order, ready for the AI or the user to fill."""
    return [Slide(type=t) for t in SLIDE_TYPES]


def new_deck(company: str | None = None) -> DeckData:
    return DeckData(company=company, slides=default_slides())
