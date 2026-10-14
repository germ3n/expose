"""What the AI model fills when it plans an event (services/plan.py): plain required strings and lists, which every
structured-output API accepts. `apply` turns the answer into the stored plan (app/schemas.py ExposeData)."""
from pydantic import BaseModel, ConfigDict


class _Draft(BaseModel):
    model_config = ConfigDict(extra="forbid")


class TimelineDraft(_Draft):
    when: str
    task: str


class ScheduleDraft(_Draft):
    time: str
    item: str
    who: str


class BudgetDraft(_Draft):
    category: str
    percent: float
    note: str


class InquiryDraft(_Draft):
    category: str
    subject: str
    body: str


class PlanDraft(_Draft):
    timeline: list[TimelineDraft]
    schedule: list[ScheduleDraft]
    budget_split: list[BudgetDraft]
    inquiries: list[InquiryDraft]

    def to_values(self) -> dict:
        """The plan as data values, cut to the storage limits. Budget shares are scaled to add up to 100 %."""
        def t(v: str, n: int) -> str:
            return v.strip()[:n]

        lines = [b for b in self.budget_split if b.category.strip() and b.percent > 0][:16]
        total = sum(b.percent for b in lines) or 1
        budget = [{"category": t(b.category, 80), "percent": round(b.percent * 100 / total, 1),
                   "note": t(b.note, 300) or None} for b in lines]
        return {
            "timeline": [{"when": t(x.when, 60), "task": t(x.task, 300), "done": False}
                         for x in self.timeline if x.task.strip()][:60],
            "schedule": [{"time": t(x.time, 32), "item": t(x.item, 300), "who": t(x.who, 120) or None}
                         for x in self.schedule if x.item.strip()][:60],
            "budget_split": budget,
            "inquiries": [{"category": t(x.category, 40), "subject": t(x.subject, 200), "body": t(x.body, 3000)}
                          for x in self.inquiries if x.body.strip()][:12],
        }
