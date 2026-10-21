"""CLI: `python -m app.cli cleanup` (daily retention job), `mail-retry` (the mail outbox, every 10 minutes; both run
by Cloud Scheduler), plan administration and invite links (create-invite / list-invites / delete-invite; in production
through the `expose-invite` Cloud Run job, see deploy/README.md)."""
import argparse
import json

from app.db import get_sessionmaker
from app.errors import ApiError
from app.repositories import billing as billing_repo
from app.security import rate_limiter
from app.services import invites
from app.services.cleanup import run_cleanup
from app.services.outbox import retry_pending


def _invite_out(link) -> dict:
    return {"code": link.code, "url": invites.link_url(link.code), "plan": link.plan.name if link.plan else None,
            "duration_days": link.duration_days, "used": link.redeemed_count, "max_uses": link.max_redemptions,
            "expires_at": link.expires_at.isoformat(), "status": invites.status(link), "note": link.note,
            "created_by": link.created_by}


def main() -> None:
    parser = argparse.ArgumentParser(prog="app.cli")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("cleanup", help="send retention reminders and delete expired accounts (idempotent)")
    sub.add_parser("mail-retry", help="send the mails waiting in the outbox again")
    sp = sub.add_parser("set-plan", help="set TBD values of a plan")
    sp.add_argument("name", choices=["starter", "pro", "ultra"])
    sp.add_argument("--quota", type=int)
    sp.add_argument("--price-month-cents", type=int)
    sp.add_argument("--stripe-price-month")
    sp.add_argument("--stripe-price-year")
    ci = sub.add_parser("create-invite", help="create an invite link that grants a free period of a plan")
    ci.add_argument("--plan", choices=["starter", "pro", "ultra"], required=True)
    ci.add_argument("--days", type=int, default=30, help="length of the free period it grants (default 30)")
    ci.add_argument("--expires-days", type=int, default=30,
                    help=f"days the link can be redeemed, 1-{invites.MAX_VALID_DAYS} (default 30)")
    ci.add_argument("--max-uses", type=int, default=1, help="how many accounts can redeem it, 0 = unlimited (default 1)")
    ci.add_argument("--note", help="internal label, shown by list-invites (in Telegram only with TELEGRAM_SHOW_EMAIL)")
    ci.add_argument("--code", help="a chosen code, 6-16 letters/digits, any case (default: a random one)")
    sub.add_parser("list-invites", help="list all invite links")
    di = sub.add_parser("delete-invite", help="delete an invite link (plans already granted stay until they end)")
    di.add_argument("code")
    args = parser.parse_args()
    with get_sessionmaker()() as db:
        if args.cmd == "cleanup":
            report = run_cleanup(db)
            purged = rate_limiter.purge_expired()
            # counts only: this output lands in the job log, which must not collect the addresses of deleted accounts
            print(json.dumps({"mails": len(report.mails), "deleted": len(report.deleted),
                              "comps_expired": report.comps_expired, "rate_limit_rows_purged": purged}, indent=2))
        elif args.cmd == "mail-retry":
            print(json.dumps(vars(retry_pending(db))))  # counts only, no addresses
        elif args.cmd == "create-invite":
            try:
                link = invites.create(db, plan_name=args.plan, duration_days=args.days, valid_days=args.expires_days,
                                      max_redemptions=args.max_uses or None, note=args.note, created_by="cli",
                                      code=args.code)
            except ApiError as exc:
                raise SystemExit(f"invite not created: {exc.code} {exc.fields or ''}".strip()) from None
            print(json.dumps(_invite_out(link), indent=2))
        elif args.cmd == "list-invites":
            print(json.dumps([_invite_out(link) for link in invites.list_links(db)], indent=2))
        elif args.cmd == "delete-invite":
            link = invites.find(db, args.code)
            if link is None or invites.delete_link(db, link.id) is None:
                raise SystemExit("invite not found")
            print(json.dumps({"deleted": link.code}))
        else:
            plan = billing_repo.get_plan_by_name(db, args.name)
            if plan is None:
                raise SystemExit("plan not found (run alembic upgrade head)")
            if args.quota is not None:
                plan.monthly_quota = args.quota
            if args.price_month_cents is not None:
                plan.price_month_cents = args.price_month_cents
            if args.stripe_price_month:
                plan.stripe_price_id_month = args.stripe_price_month
            if args.stripe_price_year:
                plan.stripe_price_id_year = args.stripe_price_year
            db.commit()
            print("ok")


if __name__ == "__main__":
    main()
