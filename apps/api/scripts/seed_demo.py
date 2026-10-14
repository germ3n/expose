"""Local demo data: demo user with an active Pro plan and demo plan values. Idempotent. Never run in production."""
import sys
from datetime import timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import select  # noqa: E402

from app.db import get_sessionmaker  # noqa: E402
from app.models import Plan, Subscription, User, utcnow  # noqa: E402
from app.security import hash_password  # noqa: E402

EMAIL, PASSWORD = "demo@expose-ai.app", "demo1234"
DEMO_PLANS = {"starter": (5, 1900), "pro": (20, 4900), "ultra": (60, 9900)}  # net prices as decided (14.10.2026); quotas are demo values

with get_sessionmaker()() as db:
    for name, (quota, price) in DEMO_PLANS.items():
        plan = db.scalar(select(Plan).where(Plan.name == name))
        if plan:
            plan.monthly_quota, plan.price_month_cents = quota, price
    user = db.scalar(select(User).where(User.email == EMAIL))
    if not user:
        user = User(email=EMAIL, password_hash=hash_password(PASSWORD), locale="de", region="DE", email_verified_at=utcnow())
        db.add(user)
        db.flush()
    pro = db.scalar(select(Plan).where(Plan.name == "pro"))
    if not db.scalar(select(Subscription).where(Subscription.user_id == user.id)):
        now = utcnow()
        db.add(Subscription(user_id=user.id, stripe_subscription_id="sub_demo_local", plan_id=pro.id, interval="month",
                            status="active", current_period_start=now, current_period_end=now + timedelta(days=30),
                            quota_window_start=now))
    db.commit()
print(f"demo user: {EMAIL} / {PASSWORD} (Pro plan)")
