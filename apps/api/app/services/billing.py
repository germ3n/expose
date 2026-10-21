"""Stripe checkout, subscriptions, quota (expires per period), webhook handling."""
import logging
import uuid
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.integrations.stripe_client import BillingUnavailable, PaymentFailed
from app.models import BrokerProfile, Expose, Invoice, Order, Plan, Subscription, User, WebhookEvent
from app.repositories import billing as repo
from app.repositories import users as users_repo
from app.schemas import CheckoutOut, InvoiceOut, Money, PendingPlan, PlanOut, PlanPrices, PlanState
from app.services import affiliate, consents, notify
from app.services.invoice_pdf import render_invoice

log = logging.getLogger("billing")
LIVE_STATUSES = ("active", "trialing", "past_due", "unpaid")
# Complimentary subscriptions (invite links) carry this prefix instead of a Stripe subscription id.
COMP_PREFIX = "comp_"


# ---- time helpers ------------------------------------------------------------------------
def add_months(dt: datetime, months: int) -> datetime:
    y, m = divmod(dt.month - 1 + months, 12)
    year, month = dt.year + y, m + 1
    for day in (dt.day, 30, 29, 28):
        try:
            return dt.replace(year=year, month=month, day=day)
        except ValueError:
            continue
    raise AssertionError


def months_between(start: datetime, now: datetime) -> int:
    n = (now.year - start.year) * 12 + now.month - start.month
    if add_months(start, n) > now:
        n -= 1
    return max(n, 0)


# ---- quota -----------------------------------------------------------------------------------
def quota_window_start(sub: Subscription, now: datetime) -> datetime:
    """Quota is monthly even for yearly plans; unused quota expires when the window rolls over."""
    start = sub.current_period_start or sub.quota_window_start or now
    return add_months(start, months_between(start, now))


def sync_quota(sub: Subscription, now: datetime) -> None:
    ws = quota_window_start(sub, now)
    if sub.quota_window_start != ws:
        sub.quota_window_start = ws
        sub.quota_used = 0


def quota_total(sub: Subscription) -> int | None:
    return sub.plan.monthly_quota if sub.plan else None


def quota_available(db: Session, user_id: str, now: datetime | None = None) -> bool:
    sub = repo.active_subscription(db, user_id)
    if not sub:
        return False
    total = quota_total(sub)
    if total is None:
        return False
    ws = quota_window_start(sub, now or utcnow())
    used = sub.quota_used if sub.quota_window_start == ws else 0
    return used < total


def consume_quota(db: Session, user_id: str, now: datetime | None = None) -> bool:
    now = now or utcnow()
    sub = repo.active_subscription(db, user_id)
    if not sub:
        return False
    db.refresh(sub, with_for_update=True)
    sync_quota(sub, now)
    total = quota_total(sub)
    if total is None or sub.quota_used >= total:
        return False
    sub.quota_used += 1
    return True


def free_allowance(user: User) -> int:
    """Free exposés this account may ever use: the standard allowance plus what referrals earned it."""
    return get_settings().free_exposes_per_user + (user.free_exposes_bonus or 0)


def free_remaining(db: Session, user_id: str) -> int:
    """Lifetime free exposés left (not tied to a plan)."""
    user = db.get(User, user_id)
    if user is None:
        return 0
    return max(free_allowance(user) - (user.free_exposes_used or 0), 0)


def consume_free(db: Session, user_id: str) -> bool:
    user = db.get(User, user_id, with_for_update=True)
    if user is None or (user.free_exposes_used or 0) >= free_allowance(user):
        return False
    user.free_exposes_used = (user.free_exposes_used or 0) + 1
    return True


def can_pay_without_checkout(db: Session, user_id: str, now: datetime | None = None) -> bool:
    """Plan quota first (it expires monthly), then the lifetime free exposé."""
    return quota_available(db, user_id, now) or free_remaining(db, user_id) > 0


def plan_state(db: Session, user_id: str) -> PlanState | None:
    sub = repo.latest_subscription(db, user_id)
    if not sub or sub.status not in LIVE_STATUSES or not sub.plan:
        return None
    now = utcnow()
    ws = quota_window_start(sub, now)
    used = sub.quota_used if sub.quota_window_start == ws else 0
    return PlanState(
        name=sub.plan.name, interval=sub.interval, status=sub.status,  # type: ignore[arg-type]
        current_period_end=sub.current_period_end, quota_total=quota_total(sub), quota_used=used,
        pending=PendingPlan(name=sub.pending_plan.name, interval=sub.pending_interval or sub.interval)  # type: ignore[arg-type]
        if sub.pending_plan else None,
        cancel_at_period_end=bool(sub.cancel_at_period_end),
        complimentary=is_comp(sub),
    )


# ---- complimentary plans (invite links) -------------------------------------------------------------
def is_comp(sub: Subscription | None) -> bool:
    return sub is not None and sub.stripe_subscription_id.startswith(COMP_PREFIX)


def has_paid_subscription(db: Session, user_id: str) -> bool:
    """An active subscription that Stripe bills (complimentary ones do not count)."""
    return db.scalar(select(Subscription.id).where(
        Subscription.user_id == user_id, Subscription.status.in_(repo.ACTIVE),
        Subscription.stripe_subscription_id.notlike(f"{COMP_PREFIX}%")).limit(1)) is not None


def grant_comp_plan(db: Session, user: User, plan: Plan, days: int, now: datetime | None = None) -> Subscription:
    """`days` of `plan` for free: a subscription row without a Stripe subscription behind it. Quota and plan work as
    for a paid plan; nothing renews it (cancel_at_period_end), and expire_comp_subscriptions ends it. A paid
    subscription replaces it (_on_subscription). The caller commits."""
    now = now or utcnow()
    sub = Subscription(
        user_id=user.id, stripe_subscription_id=f"{COMP_PREFIX}{uuid.uuid4().hex}", plan_id=plan.id, interval="month",
        status="active", current_period_start=now, current_period_end=now + timedelta(days=days),
        cancel_at_period_end=True, quota_used=0, quota_window_start=now,
    )
    db.add(sub)
    db.flush()
    return sub


def expire_comp_subscriptions(db: Session, now: datetime | None = None) -> int:
    """Ends complimentary subscriptions whose free period is over (no Stripe event will). An account that never had
    a paid subscription gets its row removed: it is a free account again, under the inactivity rule, not a former
    subscriber whose data the retention job deletes after the grace period. A former paying customer keeps the row as
    canceled, so their grace period starts again from the end of the free period. The caller commits."""
    now = now or utcnow()
    rows = list(db.scalars(select(Subscription).where(
        Subscription.stripe_subscription_id.like(f"{COMP_PREFIX}%"), Subscription.status.in_(LIVE_STATUSES),
        Subscription.current_period_end <= now)))
    for sub in rows:
        paid_before = db.scalar(select(Subscription.id).where(
            Subscription.user_id == sub.user_id, Subscription.stripe_subscription_id.notlike(f"{COMP_PREFIX}%"))
            .limit(1)) is not None
        if paid_before:
            sub.status, sub.ended_at = "canceled", sub.current_period_end
        else:
            db.delete(sub)
    return len(rows)


# ---- plans ----------------------------------------------------------------------------------------
def list_plans(db: Session) -> list[PlanOut]:
    out = []
    for p in repo.list_plans(db):
        m = p.price_month_cents
        out.append(PlanOut(
            name=p.name,  # type: ignore[arg-type]
            prices=PlanPrices(month=Money(amount=m), year=Money(amount=None if m is None else m * 10)),
            monthly_quota=p.monthly_quota,
        ))
    return out


# ---- redirect URLs ---------------------------------------------------------------------------------
def _url(path: str, **kw) -> str:
    return get_settings().app_base_url.rstrip("/") + path.format(**kw)


def _customer(db: Session, user: User) -> str:
    cid = get_integrations().stripe.ensure_customer(existing_id=user.stripe_customer_id, email=user.email, user_id=user.id)
    if user.stripe_customer_id != cid:
        user.stripe_customer_id = cid
        db.commit()
    return cid


# ---- expose checkout ----------------------------------------------------------------------------------
def checkout_expose(db: Session, user: User, expose: Expose, missing: list[str], waiver: bool = False) -> CheckoutOut:
    s = get_settings()
    if expose.status in ("purchased", "downloaded"):
        raise ApiError(409, "already_purchased")
    if missing:
        raise ApiError(422, "missing_required_fields", fields={k: "required" for k in missing})
    if consume_quota(db, user.id):
        expose.status = "purchased"
        expose.paid_with_plan = True
        expose.purchased_at = utcnow()
        db.commit()
        return CheckoutOut(url=None, paid_with_plan=True)
    if consume_free(db, user.id):
        expose.status = "purchased"
        expose.purchased_at = utcnow()
        db.commit()
        return CheckoutOut(url=None, paid_with_plan=False, free=True)
    consents.require_waiver(waiver)  # a purchase: consumers must agree that the right of withdrawal expires
    cid = _customer(db, user)
    ret = _url(s.checkout_expose_return_path, locale=user.locale, expose_id=expose.id)
    sess = get_integrations().stripe.create_payment_checkout(
        customer_id=cid, expose_id=expose.id, user_id=user.id,
        success_url=ret + ("&" if "?" in ret else "?") + "checkout=success",
        cancel_url=ret + ("&" if "?" in ret else "?") + "checkout=cancel", locale=user.locale,
    )
    db.add(Order(user_id=user.id, expose_id=expose.id, stripe_session_id=sess.id, amount=s.expose_price_cents,
                 currency="EUR", status="pending"))
    consents.record_waiver(db, user, "expose", f"expose:{expose.id}")
    db.commit()
    return CheckoutOut(url=sess.url, paid_with_plan=False)


# ---- subscriptions --------------------------------------------------------------------------------------
def subscribe(db: Session, user: User, plan_name: str, interval: str, waiver: bool = False) -> str:
    gw = get_integrations().stripe
    plan = repo.get_plan_by_name(db, plan_name)
    if plan is None:
        raise ApiError(404, "plan_not_found")
    if has_paid_subscription(db, user.id):  # a complimentary plan does not block buying one; the paid one replaces it
        raise ApiError(409, "already_subscribed")
    consents.require_waiver(waiver)
    price_id = plan.stripe_price_id_month if interval == "month" else plan.stripe_price_id_year
    if not price_id and not gw.is_fake:
        raise ApiError(409, "plan_unavailable", "price for this plan is not configured yet (TBD)")
    cid = _customer(db, user)
    ret = _url(get_settings().checkout_billing_return_path, locale=user.locale)
    sess = gw.create_subscription_checkout(
        customer_id=cid, user_id=user.id, price_id=price_id, plan=plan_name, interval=interval,
        success_url=ret + "?checkout=success", cancel_url=ret + "?checkout=cancel", locale=user.locale,
    )
    consents.record_waiver(db, user, "plan", f"plan:{plan_name}/{interval}")
    db.commit()
    return sess.url


@contextmanager
def _stripe_errors(user: User | None = None, what: str = "Plan change"):
    try:
        yield
    except PaymentFailed as exc:
        notify.payment_failed(user, what, None, None, reason=str(exc))
        raise ApiError(402, "payment_failed") from exc
    except BillingUnavailable as exc:
        log.error("plan change failed: %s", exc)
        raise ApiError(502, "billing_unavailable") from exc


def change_plan(db: Session, user: User, plan_name: str, interval: str) -> PlanState:
    """Move the active subscription to another plan / interval.

    Upgrade (higher tier): applies now as a fresh start: the full price of the new plan is charged immediately, a new
    billing period begins today and the allowance starts from zero (what was used on the old plan is forgotten).
    Anything else (lower tier, or the same tier on another interval) is a scheduled change:
    the current plan and its allowance stay until the period ends, then the new plan takes over, no credit.
    Choosing the current plan again cancels a scheduled change."""
    gw = get_integrations().stripe
    plan = repo.get_plan_by_name(db, plan_name)
    if plan is None:
        raise ApiError(404, "plan_not_found")
    sub = repo.active_subscription(db, user.id)
    if sub is None:
        raise ApiError(409, "no_active_subscription")
    if is_comp(sub):  # nothing at Stripe to change: subscribe to a paid plan instead, which replaces it
        raise ApiError(409, "complimentary_plan", "a complimentary plan cannot be changed; subscribe to a paid plan")
    if sub.plan_id == plan.id and sub.interval == interval:
        if sub.pending_plan_id is None:
            raise ApiError(409, "already_on_plan")
        with _stripe_errors(user):
            gw.clear_scheduled_change(subscription_id=sub.stripe_subscription_id)
        sub.pending_plan_id = sub.pending_interval = None
        db.commit()
        return _state_or_fail(db, user)
    price_id = plan.stripe_price_id_month if interval == "month" else plan.stripe_price_id_year
    if not price_id and not gw.is_fake:
        raise ApiError(409, "plan_unavailable", "price for this plan is not configured yet (TBD)")
    if sub.cancel_at_period_end:  # choosing a plan means the customer wants to stay
        with _stripe_errors(user):
            gw.set_cancel_at_period_end(subscription_id=sub.stripe_subscription_id, cancel=False)
        sub.cancel_at_period_end = False
    args = dict(subscription_id=sub.stripe_subscription_id, user_id=user.id, price_id=price_id, plan=plan_name,
                interval=interval)
    upgraded = sub.plan is None or plan.sort_order > sub.plan.sort_order
    if upgraded:
        with _stripe_errors(user):
            obj = gw.change_subscription(**args)
        sub.pending_plan_id = sub.pending_interval = None
        # Apply right away; the customer.subscription.updated webhook that follows carries the same data.
        if gw.is_fake:
            now = utcnow()
            obj.update(customer=user.stripe_customer_id, status=sub.status, items={"data": []},
                       current_period_start=int(now.timestamp()),
                       current_period_end=int((now + timedelta(days=365 if interval == "year" else 30)).timestamp()))
        _on_subscription(db, obj, deleted=False)
        sub.quota_used = 0  # the new plan starts with its full allowance
        sub.quota_window_start = sub.current_period_start or utcnow()
    else:
        with _stripe_errors(user):
            gw.schedule_subscription_change(**args)
        sub.pending_plan_id, sub.pending_interval = plan.id, interval
    db.commit()
    if upgraded and gw.is_fake:  # real Stripe sends invoice.paid for the upgrade charge by itself
        _fake_invoice(db, user.stripe_customer_id, _plan_price(plan, interval))
    return _state_or_fail(db, user)


def set_cancellation(db: Session, user: User, cancel: bool) -> PlanState:
    """Cancel at the end of the paid period (the plan stays fully usable until then), or take the cancellation back."""
    sub = repo.active_subscription(db, user.id)
    if sub is None:
        raise ApiError(409, "no_active_subscription")
    if is_comp(sub):  # it ends at current_period_end anyway and has no Stripe subscription to update
        raise ApiError(409, "complimentary_plan", "a complimentary plan ends by itself")
    if bool(sub.cancel_at_period_end) != cancel:
        with _stripe_errors(user):
            get_integrations().stripe.set_cancel_at_period_end(subscription_id=sub.stripe_subscription_id, cancel=cancel)
        sub.cancel_at_period_end = cancel
        if cancel:
            sub.pending_plan_id = sub.pending_interval = None  # a scheduled downgrade is moot
        db.commit()
    return _state_or_fail(db, user)


def _state_or_fail(db: Session, user: User) -> PlanState:
    state = plan_state(db, user.id)
    if state is None:
        raise ApiError(409, "no_active_subscription")
    return state


def portal(db: Session, user: User) -> str:
    cid = _customer(db, user)
    return get_integrations().stripe.create_portal(
        customer_id=cid, return_url=_url(get_settings().checkout_billing_return_path, locale=user.locale),
        locale=user.locale,
    )


def _fetch_pdf_url(inv: Invoice) -> str | None:
    """Ask Stripe for the hosted PDF link (it can be missing when the invoice.paid event is sent). Never raises."""
    try:
        return get_integrations().stripe.invoice_pdf_url(inv.stripe_invoice_id) or None
    except Exception:  # noqa: BLE001 - network / Stripe errors must not break the webhook or the invoice list
        log.warning("could not fetch the PDF link of invoice %s", inv.stripe_invoice_id, exc_info=True)
        return None


def invoices(db: Session, user: User) -> list[InvoiceOut]:
    rows = repo.list_invoices(db, user.id)
    # Invoices stored without a PDF link: look it up at Stripe again (a few per request) and keep what we find.
    missing = [i for i in rows if not i.pdf_url and not i.stripe_invoice_id.startswith("in_fake_")][:5]
    for i in missing:
        i.pdf_url = _fetch_pdf_url(i)
    if any(i.pdf_url for i in missing):
        db.commit()
    # Stripe's hosted PDF when there is one, otherwise the copy this API generates.
    return [
        InvoiceOut(id=i.id, number=i.number, amount_net=i.amount_net, tax=i.tax, amount_gross=i.amount_gross,
                   currency=i.currency, issued_at=i.issued_at, pdf_url=i.pdf_url or f"/api/billing/invoices/{i.id}/pdf")
        for i in rows
    ]


def invoice_pdf(db: Session, user: User, invoice_id: str) -> tuple[bytes, str]:
    inv = db.get(Invoice, invoice_id)
    if inv is None or inv.user_id != user.id:
        raise ApiError(404, "invoice_not_found")
    pdf = render_invoice(inv, user, db.get(BrokerProfile, user.id))
    return pdf, f"invoice-{(inv.number or inv.id[:8]).replace('/', '-')}.pdf"


# ---- webhooks -------------------------------------------------------------------------------------------
def _ts(v) -> datetime | None:
    return datetime.fromtimestamp(v, UTC) if v else None


def handle_webhook(db: Session, payload: bytes, sig_header: str | None) -> bool:
    """Returns False for a duplicate event. Raises InvalidSignature for bad signatures."""
    event = get_integrations().stripe.verify_webhook(payload, sig_header)
    return apply_event(db, event)


def apply_event(db: Session, event: dict) -> bool:
    """Idempotent: the event id is inserted first (unique); processing and the marker commit together."""
    try:
        db.add(WebhookEvent(stripe_event_id=event["id"], type=event["type"]))
        db.flush()
    except IntegrityError:
        db.rollback()
        return False
    try:
        _dispatch(db, event["type"], event["data"]["object"])
        db.commit()
    except Exception:
        db.rollback()
        notify.discard(db)
        raise
    notify.flush(db)
    return True


def _dispatch(db: Session, etype: str, obj: dict) -> None:
    if etype in ("checkout.session.completed", "checkout.session.async_payment_succeeded"):
        _on_checkout(db, obj)
    elif etype in ("customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"):
        _on_subscription(db, obj, deleted=etype.endswith("deleted"))
    elif etype == "invoice.paid":
        _on_invoice_paid(db, obj)
    elif etype == "invoice.payment_failed":
        log.warning("invoice payment failed: %s", obj.get("id"))
        notify.payment_failed(_user_for(db, obj), "Subscription invoice", obj.get("amount_due"), obj.get("currency"),
                              db=db)
    elif etype == "checkout.session.async_payment_failed":
        notify.payment_failed(_user_for(db, obj), "Checkout (delayed payment method)", obj.get("amount_total"),
                              obj.get("currency"), db=db)
    elif etype == "payment_intent.payment_failed" and (obj.get("metadata") or {}).get("expose_id"):
        # only the single-exposé checkout tags its payment intent; subscription charges report via their invoice
        notify.payment_failed(_user_for(db, obj), "Single exposé", obj.get("amount"), obj.get("currency"),
                              reason=(obj.get("last_payment_error") or {}).get("message"), db=db)
    # everything else: recorded in webhook_events and ignored


def _user_for(db: Session, obj: dict) -> User | None:
    cid = obj.get("customer")
    user = users_repo.get_by_stripe_customer(db, cid) if cid else None
    if user is None:
        uid = (obj.get("metadata") or {}).get("user_id")
        user = users_repo.get(db, uid) if uid else None
        if user and cid and not user.stripe_customer_id:
            user.stripe_customer_id = cid
    return user


def _on_checkout(db: Session, sess: dict) -> None:
    if sess.get("mode") == "subscription":
        user = _user_for(db, sess)  # links the customer id; the subscription itself arrives via subscription events
        meta = sess.get("metadata") or {}
        if user is not None and meta.get("plan"):
            ref = f"plan:{meta['plan']}/{meta.get('interval', 'month')}"
            consents.send_confirmation(db, user, ref, f"{get_settings().app_name} {meta['plan'].title()} ({ref.split('/')[-1]})")
        return
    if sess.get("payment_status") not in ("paid", "no_payment_required"):
        return  # async payment (e.g. SEPA) still pending; async_payment_succeeded follows
    expose_id = (sess.get("metadata") or {}).get("expose_id")
    if not expose_id:
        return
    expose = db.get(Expose, expose_id)
    if expose is None:
        log.error("checkout for unknown expose %s", expose_id)
        return
    order = repo.get_order_by_session(db, sess["id"])
    if order is None:
        order = Order(user_id=expose.user_id, expose_id=expose.id, stripe_session_id=sess["id"],
                      amount=sess.get("amount_subtotal") or get_settings().expose_price_cents)
        db.add(order)
    if order.status != "paid":
        buyer = users_repo.get(db, expose.user_id)
        notify.payment_succeeded(db, buyer, "Single exposé", order.amount, sess.get("currency") or order.currency)
        if buyer is not None:
            consents.send_confirmation(db, buyer, f"expose:{expose.id}", f"Exposé „{expose.title or expose.id}“")
        if buyer is not None and sess.get("payment_status") == "paid":
            affiliate.grant_reward(db, buyer, paid=True)  # a referred account became a paying customer
    order.status = "paid"
    if expose.status == "draft":
        expose.status = "purchased"
        expose.purchased_at = utcnow()
    user = users_repo.get(db, expose.user_id)
    if user and sess.get("customer") and not user.stripe_customer_id:
        user.stripe_customer_id = sess["customer"]


def _on_subscription(db: Session, obj: dict, deleted: bool) -> None:
    user = _user_for(db, obj)
    if user is None:
        log.error("subscription event for unknown customer %s", obj.get("customer"))
        return
    item = ((obj.get("items") or {}).get("data") or [{}])[0]
    price = item.get("price") or {}
    meta = obj.get("metadata") or {}
    plan: Plan | None = None
    interval = (price.get("recurring") or {}).get("interval") or meta.get("interval") or "month"
    if price.get("id"):
        found = repo.find_plan_by_price(db, price["id"])
        if found:
            plan, interval = found
    if plan is None and meta.get("plan"):
        plan = repo.get_plan_by_name(db, meta["plan"])
    sub = repo.get_subscription_by_stripe_id(db, obj["id"])
    if sub is None:
        sub = Subscription(user_id=user.id, stripe_subscription_id=obj["id"], status=obj["status"])
        db.add(sub)
    sub.status = "canceled" if deleted else obj["status"]
    sub.plan_id = plan.id if plan else sub.plan_id
    sub.interval = interval
    if sub.pending_plan_id and (
        sub.status in ("canceled", "incomplete_expired")
        or (sub.plan_id == sub.pending_plan_id and sub.interval == sub.pending_interval)
    ):
        sub.pending_plan_id = sub.pending_interval = None  # the scheduled change has taken effect (or is moot)
    sub.current_period_start = _ts(obj.get("current_period_start") or item.get("current_period_start")) or sub.current_period_start
    sub.current_period_end = _ts(obj.get("current_period_end") or item.get("current_period_end")) or sub.current_period_end
    sub.cancel_at_period_end = bool(obj.get("cancel_at_period_end"))
    if sub.status in ("canceled", "incomplete_expired"):
        sub.ended_at = _ts(obj.get("ended_at")) or sub.ended_at or utcnow()
    else:
        sub.ended_at = None  # reactivated: cancels any pending deletion
    db.flush()
    db.refresh(sub)
    if sub.status in ("active", "trialing"):
        sync_quota(sub, utcnow())
        # a paid plan replaces a complimentary one (invite link) the account may still have
        db.execute(delete(Subscription).where(Subscription.user_id == user.id, Subscription.id != sub.id,
                                              Subscription.stripe_subscription_id.like(f"{COMP_PREFIX}%")))


def _on_invoice_paid(db: Session, inv: dict) -> None:
    user = _user_for(db, inv)
    if repo.get_invoice_by_stripe_id(db, inv["id"]):
        return
    gross = inv.get("total", 0)
    net = inv.get("total_excluding_tax", inv.get("subtotal", gross))
    pdf_url = inv.get("invoice_pdf")
    row = Invoice(
        user_id=user.id if user else None, stripe_invoice_id=inv["id"], number=inv.get("number"),
        pdf_url=pdf_url, amount_net=net, tax=gross - net, amount_gross=gross,
        currency=(inv.get("currency") or "eur").upper(), issued_at=_ts(inv.get("created")) or utcnow(),
    )
    if not row.pdf_url:
        row.pdf_url = _fetch_pdf_url(row)
    db.add(row)
    # the invoice of a single exposé ("manual") was already reported by its checkout
    if gross > 0 and (inv.get("billing_reason") or "").startswith("subscription"):
        notify.payment_succeeded(db, user, "Subscription", net, row.currency)
    if gross > 0 and user is not None:
        affiliate.grant_reward(db, user, paid=True)  # a referred account became a paying customer


# ---- dev only: simulate a completed fake checkout ---------------------------------------------------------
def complete_fake_checkout(db: Session, session_id: str) -> str:
    meta = getattr(get_integrations().stripe, "sessions", {}).get(session_id)
    if meta is None:
        raise ApiError(404, "checkout_session_not_found")
    return settle_checkout(db, session_id, meta)


def settle_checkout(db: Session, session_id: str, meta: dict) -> str:
    """Treats a checkout session as paid by feeding in the events Stripe would send; returns its success URL.
    Used by the fake gateway and by the end-to-end tests against a sandbox (routers/e2e.py), never for customers."""
    now = utcnow()
    eid = lambda: f"evt_fake_{uuid.uuid4().hex[:16]}"  # noqa: E731
    cust = meta["customer"]
    if meta["mode"] == "payment":
        apply_event(db, {"id": eid(), "type": "checkout.session.completed", "data": {"object": {
            "id": session_id, "mode": "payment", "payment_status": "paid", "customer": cust,
            "metadata": {"expose_id": meta["expose_id"], "user_id": meta["user_id"]},
            "amount_subtotal": get_settings().expose_price_cents}}})
        _fake_invoice(db, cust, get_settings().expose_price_cents, billing_reason="manual")
    else:
        days = 365 if meta["interval"] == "year" else 30
        sub_id = f"sub_fake_{uuid.uuid4().hex[:12]}"
        apply_event(db, {"id": eid(), "type": "customer.subscription.created", "data": {"object": {
            "id": sub_id, "customer": cust, "status": "active",
            "current_period_start": int(now.timestamp()),
            "current_period_end": int((now + timedelta(days=days)).timestamp()),
            "metadata": {"user_id": meta["user_id"], "plan": meta["plan"], "interval": meta["interval"]},
            "items": {"data": []}}}})
        plan = repo.get_plan_by_name(db, meta["plan"])
        _fake_invoice(db, cust, _plan_price(plan, meta["interval"]))
    return meta["success_url"]


def _plan_price(plan: Plan | None, interval: str) -> int | None:
    """Net price in cents of a plan for an interval (yearly = 10 x monthly); None while the price is TBD."""
    if plan is None or plan.price_month_cents is None:
        return None
    return plan.price_month_cents * (10 if interval == "year" else 1)


def _fake_invoice(db: Session, customer: str, net: int | None, billing_reason: str = "subscription_cycle") -> None:
    """Stand-in for Stripe's invoice.paid webhook (the fake gateway never creates invoices itself)."""
    if not net:
        return
    now = utcnow()
    apply_event(db, {"id": f"evt_fake_{uuid.uuid4().hex[:16]}", "type": "invoice.paid", "data": {"object": {
        "id": f"in_fake_{uuid.uuid4().hex[:12]}", "customer": customer, "currency": "eur",
        "total_excluding_tax": net, "total": round(net * 1.19), "created": int(now.timestamp()),
        "billing_reason": billing_reason,
        "number": f"FAKE-{now:%Y%m%d%H%M%S}-{uuid.uuid4().hex[:4]}", "invoice_pdf": None}}})
