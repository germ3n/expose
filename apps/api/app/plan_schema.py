"""What the AI model fills when it plans a trip (services/plan.py): plain required strings and lists, which every
structured-output API accepts. `to_values` turns the answer into the stored plan (app/schemas.py ExposeData)."""
from datetime import date, timedelta

from pydantic import BaseModel, ConfigDict


class _Draft(BaseModel):
    model_config = ConfigDict(extra="forbid")


class DayDraft(_Draft):
    title: str
    plan: str  # one stop per line
    tip: str


class PlaceDraft(_Draft):
    name: str
    day: int
    note: str


class PhraseDraft(_Draft):
    phrase: str
    translation: str
    pronunciation: str


class PackDraft(_Draft):
    item: str
    category: str


class BudgetDraft(_Draft):
    category: str
    percent: float
    note: str


class PlanDraft(_Draft):
    days: list[DayDraft]
    places: list[PlaceDraft]
    phrases: list[PhraseDraft]
    safety: list[str]
    packing: list[PackDraft]
    budget_split: list[BudgetDraft]

    def to_values(self, start: str | None, day_count: int | None) -> dict:
        """The plan as data values, cut to the storage limits. Days get their dates from the start date; budget
        shares are scaled to add up to 100 %."""
        def t(v: str, n: int) -> str:
            return v.strip()[:n]

        try:
            first = date.fromisoformat(start) if start else None
        except ValueError:
            first = None
        days = [d for d in self.days if d.plan.strip()][: day_count or 60]
        lines = [b for b in self.budget_split if b.category.strip() and b.percent > 0][:16]
        total = sum(b.percent for b in lines) or 1
        return {
            "day_plans": [{"title": t(d.title, 120), "plan": t(d.plan, 2000), "tip": t(d.tip, 400) or None,
                           "date": (first + timedelta(days=i)).isoformat() if first else ""}
                          for i, d in enumerate(days)],
            "places": [{"name": t(p.name, 120), "day": p.day if 1 <= p.day <= len(days) else None,
                        "note": t(p.note, 300) or None} for p in self.places if p.name.strip()][:80],
            "phrases": [{"phrase": t(p.phrase, 200), "translation": t(p.translation, 200),
                         "pronunciation": t(p.pronunciation, 200) or None}
                        for p in self.phrases if p.phrase.strip()][:40],
            "safety": [t(s, 300) for s in self.safety if s.strip()][:20],
            "packing": [{"item": t(p.item, 120), "category": t(p.category, 40), "packed": False}
                        for p in self.packing if p.item.strip()][:80],
            "budget_split": [{"category": t(b.category, 80), "percent": round(b.percent * 100 / total, 1),
                              "note": t(b.note, 300) or None} for b in lines],
        }
