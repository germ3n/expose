"""CLI: `python -m app.cli cleanup` (daily retention job), `mail-retry` (the mail outbox, every 10 minutes; both run
by Cloud Scheduler) and plan administration."""
import argparse
import json

from app.db import get_sessionmaker
from app.repositories import billing as billing_repo
from app.security import rate_limiter
from app.services.cleanup import run_cleanup
from app.services.outbox import retry_pending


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
    args = parser.parse_args()
    with get_sessionmaker()() as db:
        if args.cmd == "cleanup":
            report = run_cleanup(db)
            purged = rate_limiter.purge_expired()
            # counts only: this output lands in the job log, which must not collect the addresses of deleted accounts
            print(json.dumps({"mails": len(report.mails), "deleted": len(report.deleted),
                              "rate_limit_rows_purged": purged}, indent=2))
        elif args.cmd == "mail-retry":
            print(json.dumps(vars(retry_pending(db))))  # counts only, no addresses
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
