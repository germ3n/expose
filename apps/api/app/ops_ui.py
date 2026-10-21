"""Server-rendered HTML of the ops dashboard (routers/ops.py). No JavaScript; every dynamic value goes through `e`.
Charts are inline SVG: hovering a bar shows its value (SVG <title>), and each chart has a table view. Colors follow
the dataviz reference palette: one blue for single-series bars; the reserved status colors for up/down, which never
carry meaning alone (bar height, a hatch texture, icons and labels say the same)."""
from datetime import date, datetime
from html import escape

from app.config import get_settings
from app.services.ops_stats import Snapshot
from app.services.uptime import Bucket, Uptime

CSS = """
:root{--plane:#f9f9f7;--surface:#fcfcfb;--ink:#0b0b0b;--ink-2:#52514e;--muted:#898781;--grid:#e1e0d9;--axis:#c3c2b7;
--series:#2a78d6;--good:#0ca30c;--warning:#fab219;--critical:#d03b3b}
@media (prefers-color-scheme:dark){:root{--plane:#0d0d0d;--surface:#1a1a19;--ink:#f0efec;--ink-2:#c3c2b7;
--grid:#2c2c2a;--axis:#383835;--series:#3987e5}}
*{box-sizing:border-box}
body{margin:0;background:var(--plane);color:var(--ink);font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 20px;border-bottom:1px solid var(--grid)}
header h1{font-size:16px;margin:0}
main{max-width:1120px;margin:0 auto;padding:20px}
section{background:var(--surface);border:1px solid var(--grid);border-radius:10px;padding:16px 18px;margin-bottom:16px}
h2{font-size:15px;margin:0 0 12px}
h3{font-size:12px;margin:16px 0 6px;color:var(--ink-2);font-weight:600;text-transform:uppercase;letter-spacing:.04em}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.tile{border:1px solid var(--grid);border-radius:8px;padding:10px 12px}
.tile b{display:block;font-size:20px;font-variant-numeric:tabular-nums}
.tile span{color:var(--ink-2);font-size:12px}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--grid)}
th{color:var(--ink-2);font-weight:600}
.num{text-align:right;font-variant-numeric:tabular-nums}
.muted{color:var(--ink-2)}
.status{display:flex;align-items:center;gap:10px;font-weight:600;font-size:16px}
.alert{display:flex;gap:10px;align-items:baseline;padding:7px 0;border-bottom:1px solid var(--grid)}
.alert:last-child{border-bottom:0}
.tag{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;text-transform:uppercase;min-width:84px}
svg{display:block;overflow:visible}
svg text{fill:var(--muted);font-size:11px;font-family:inherit}
.bar{fill:var(--series)}.up{fill:var(--good)}.nodata{fill:var(--muted);opacity:.55}
.grid{stroke:var(--grid);stroke-width:1}.axis{stroke:var(--axis);stroke-width:1}
.hit{fill:transparent}.hit:hover{fill:var(--grid)}
.i-good{fill:var(--good)}.i-warning{fill:var(--warning)}.i-critical{fill:var(--critical)}.i-info{fill:var(--muted)}
details summary{cursor:pointer;color:var(--ink-2);font-size:12px;margin-top:8px}
.legend{display:flex;gap:18px;flex-wrap:wrap;font-size:12px;color:var(--ink-2);margin-top:8px;align-items:center}
.legend span{display:inline-flex;align-items:center;gap:6px}
button{font:inherit;padding:6px 10px;border:1px solid var(--grid);border-radius:6px;background:var(--surface);color:var(--ink);cursor:pointer}
a.btn{display:inline-block;padding:8px 14px;border-radius:6px;background:var(--ink);color:var(--plane);text-decoration:none}
footer{max-width:1120px;margin:0 auto;padding:0 20px 28px;color:var(--ink-2);font-size:12px}
"""

UP_FROM = 0.98  # an hour counts as up from this share of passed checks (all regions)

# status icons: a different shape per level, so the level never rests on color alone
_ICON = {
    "good": '<svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="5" class="i-good"/></svg>',
    "warning": '<svg width="12" height="12" aria-hidden="true"><path d="M6 1 11 11H1Z" class="i-warning"/></svg>',
    "critical": '<svg width="12" height="12" aria-hidden="true"><path d="M6 0 12 6 6 12 0 6Z" class="i-critical"/></svg>',
    "info": '<svg width="12" height="12" aria-hidden="true"><rect x="1" y="1" width="10" height="10" rx="2" class="i-info"/></svg>',
}
_HATCH = ('<pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
          '<rect width="4" height="4" class="i-critical"/><line x1="0" y1="0" x2="0" y2="4" '
          'style="stroke:var(--surface);stroke-width:1.6"/></pattern>')


def e(value) -> str:
    return escape("" if value is None else str(value), quote=True)


def _when(dt: datetime | None) -> str:
    return "–" if dt is None else dt.strftime("%Y-%m-%d %H:%M UTC")


def _money(cents: int) -> str:
    return f"{cents / 100:,.2f} €"


def _pct(value: float | None) -> str:
    return "–" if value is None else f"{value * 100:.2f} %"


def page(title: str, body: str, *, csrf: str = "", signed_in: bool = False) -> str:
    nav = ""
    if signed_in:
        nav = (f'<form method="post" action="/api/ops/logout"><input type="hidden" name="csrf" value="{e(csrf)}">'
               '<button>Sign out</button></form>')
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8">'
            f'<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">'
            f'<title>{e(title)}</title><style>{CSS}</style></head><body><header><h1>{e(title)}</h1>{nav}</header>'
            f'<main>{body}</main></body></html>')


def _tiles(items: list[tuple[str, str]]) -> str:
    return '<div class="tiles">' + "".join(
        f'<div class="tile"><b>{e(v)}</b><span>{e(k)}</span></div>' for k, v in items) + "</div>"


def _table(headers: list[str], rows: list[list[str]], num_cols: tuple[int, ...] = ()) -> str:
    """`rows` hold already escaped cells; columns in `num_cols` are right-aligned figures."""
    head = "".join(f'<th{" class=num" if i in num_cols else ""}>{e(h)}</th>' for i, h in enumerate(headers))
    body = "".join("<tr>" + "".join(f'<td{" class=num" if i in num_cols else ""}>{c}</td>' for i, c in enumerate(r))
                   + "</tr>" for r in rows)
    return f"<table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>"


def _nice(top: float) -> float:
    """A round axis maximum at or above `top` (1, 2, 5 x 10^n)."""
    if top <= 0:
        return 1
    step = 10 ** (len(str(int(top))) - 1)
    for m in (1, 2, 5, 10):
        if m * step >= top:
            return m * step
    return 10 * step


def _bar_path(x: float, y: float, w: float, h: float, r: float = 4) -> str:
    """A bar standing on the baseline with a rounded top (the data end) and a square foot."""
    r = max(0.0, min(r, w / 2, h))
    return (f"M{x:.1f},{y + h:.1f}V{y + r:.1f}Q{x:.1f},{y:.1f} {x + r:.1f},{y:.1f}H{x + w - r:.1f}"
            f"Q{x + w:.1f},{y:.1f} {x + w:.1f},{y + r:.1f}V{y + h:.1f}Z")


def bar_chart(points: list[tuple[date, int]], label: str, fmt=str) -> str:
    """Single-series bars over days (the section title names the series: no legend)."""
    width, height, left, right, top, bottom = 720, 170, 52, 6, 12, 24
    pw, ph = width - left - right, height - top - bottom
    slot = pw / max(len(points), 1)
    bw = max(slot - 2, 1)  # 2px gap between bars
    axis_max = _nice(max((v for _, v in points), default=0))
    base = top + ph
    parts = [f'<line class="grid" x1="{left}" x2="{width - right}" y1="{top}" y2="{top}"/>',
             f'<text x="{left - 6}" y="{top + 4}" text-anchor="end">{e(fmt(axis_max))}</text>',
             f'<text x="{left - 6}" y="{base + 4}" text-anchor="end">{e(fmt(0))}</text>']
    for i, (day, value) in enumerate(points):
        x = left + i * slot
        tip = f"{day:%d.%m.%Y}: {fmt(value)}"
        if value > 0:
            h = value / axis_max * ph
            parts.append(f'<path class="bar" d="{_bar_path(x + 1, base - h, bw, h)}"/>')
        parts.append(f'<rect class="hit" x="{x:.1f}" y="{top}" width="{slot:.1f}" height="{ph}"><title>{e(tip)}</title></rect>')
    for i in sorted({0, len(points) // 2, len(points) - 1}):
        if 0 <= i < len(points):
            x = left + i * slot + slot / 2
            parts.append(f'<text x="{x:.1f}" y="{height - 6}" text-anchor="middle">{points[i][0]:%d.%m.}</text>')
    parts.append(f'<line class="axis" x1="{left}" x2="{width - right}" y1="{base}" y2="{base}"/>')
    table = _table(["day", label], [[e(f"{d:%Y-%m-%d}"), e(fmt(v))] for d, v in reversed(points)], (1,))
    return (f'<svg viewBox="0 0 {width} {height}" width="100%" role="img" aria-label="{e(label)} per day, last '
            f'{len(points)} days">{"".join(parts)}</svg><details><summary>Show as table</summary>{table}</details>')


def uptime_timeline(buckets: list[Bucket]) -> str:
    """Hourly uptime: down = tall, hatched; up = short; no data = shortest, gray. Hover a bar for the hour."""
    slot, bw, ph, top = 6, 4, 40, 4
    width, height = slot * len(buckets), top + ph + 18
    base = top + ph
    parts = [f"<defs>{_HATCH}</defs>"]
    for i, b in enumerate(buckets):
        x = i * slot + 1
        if b.availability is None:
            h, cls, state = 8, 'class="nodata"', "no data"
        elif b.availability < UP_FROM:  # a lone failed check from one region is noise, not an outage
            down = b.availability < 0.5
            h, cls = (ph, 'fill="url(#hatch)"') if down else (ph * 0.7, 'class="i-warning"')
            state = f"{'down' if down else 'partly down'} ({b.availability * 100:.1f} % of checks passed)"
        else:
            h, cls, state = ph * 0.45, 'class="up"', f"up ({b.availability * 100:.1f} % of checks passed)"
        parts.append(f'<path {cls} d="{_bar_path(x, base - h, bw, h, 2)}"/>')
        tip = f"{b.start:%d.%m. %H:00} UTC: {state}"
        parts.append(f'<rect class="hit" x="{i * slot}" y="0" width="{slot}" height="{base}"><title>{e(tip)}</title></rect>')
        if b.start.hour == 0:
            parts.append(f'<text x="{i * slot}" y="{height - 4}">{b.start:%d.%m.}</text>')
    parts.append(f'<line class="axis" x1="0" x2="{width}" y1="{base}" y2="{base}"/>')
    legend = ('<div class="legend">'
              f'<span><svg width="10" height="14"><path class="up" d="{_bar_path(1, 8, 8, 6, 2)}"/></svg>up</span>'
              f'<span><svg width="10" height="14"><path class="i-warning" d="{_bar_path(1, 4, 8, 10, 2)}"/></svg>partly down</span>'
              f'<span><svg width="10" height="14"><defs>{_HATCH}</defs><path fill="url(#hatch)" d="{_bar_path(1, 0, 8, 14, 2)}"/></svg>down</span>'
              f'<span><svg width="10" height="14"><path class="nodata" d="{_bar_path(1, 11, 8, 3, 1)}"/></svg>no data</span>'
              "</div>")
    return (f'<svg viewBox="0 0 {width} {height}" width="100%" role="img" aria-label="Uptime per hour, last 7 days">'
            f'{"".join(parts)}</svg>{legend}')


def _summary(snap: Snapshot, up: Uptime) -> tuple[str, str]:
    """(level, text) of the overall state, worst first."""
    now = snap.generated_at
    ongoing = up.available and up.outages and (now - up.outages[0].end).total_seconds() <= 600
    day = up.availability.get("24h") if up.available else None
    if ongoing:
        return "critical", "Outage now: the health check is failing"
    if any(a.level == "critical" for a in snap.alerts) or (day is not None and day < 0.99):
        return "critical", "Problems need attention"
    if any(a.level == "warning" for a in snap.alerts) or (day is not None and day < 0.999):
        return "warning", "Degraded"
    return "good", "All systems operational"


def dashboard(snap: Snapshot, up: Uptime, *, csrf: str) -> str:
    s = get_settings()
    level, text = _summary(snap, up)
    parts = [f'<section><div class="status">{_ICON[level]}<span>{e(text)}</span></div>'
             f'<p class="muted">Snapshot {e(_when(snap.generated_at))} · environment {e(s.env)}</p></section>']

    # outages
    if up.available:
        rows = [[e(_when(o.start)), e(f"{o.minutes} min")] for o in up.outages[:20]]
        errs = [[e(svc), e(f"{bad:,}"), e(f"{total:,}"), e(f"{(bad / total * 100 if total else 0):.2f} %")]
                for svc, (bad, total) in up.requests_24h.items()]
        parts.append(
            '<section id="uptime"><h2>Uptime</h2>' + _tiles([
                ("available, 24 h", _pct(up.availability.get("24h"))),
                ("available, 7 days", _pct(up.availability.get("7d"))),
                ("available, 30 days", _pct(up.availability.get("30d"))),
                ("outages, 7 days", str(len(up.outages))),
            ]) + "<h3>Last 7 days, per hour (health check on /api/health from several regions)</h3>"
            + uptime_timeline(up.timeline)
            + "<h3>Outages, last 7 days (5-minute windows where most checks failed)</h3>"
            + (_table(["started", "lasted"], rows) if rows else '<p class="muted">None.</p>')
            + "<h3>Server errors (5xx), last 24 hours</h3>"
            + (_table(["service", "5xx", "requests", "share"], errs, (1, 2, 3)) if errs
               else '<p class="muted">No requests recorded.</p>')
            + "</section>")
    else:
        parts.append(f'<section id="uptime"><h2>Uptime</h2><p class="muted">Not available: {e(up.reason)}.</p></section>')

    # application alerts
    alerts = "".join(f'<div class="alert"><span class="tag">{_ICON[a.level]}{e(a.level)}</span><span>{e(a.text)}</span></div>'
                     for a in snap.alerts)
    parts.append('<section id="alerts"><h2>Application health</h2>'
                 + (alerts or f'<div class="alert"><span class="tag">{_ICON["good"]}ok</span>'
                               '<span>No problems found in mail, jobs, payments or configuration.</span></div>')
                 + "</section>")

    # accounts
    u = snap.users
    parts.append('<section id="accounts"><h2>Accounts</h2>' + _tiles([
        ("accounts", f"{u['total']:,}"), ("confirmed e-mail", f"{u['verified']:,}"), ("new, 24 h", str(u["new_24h"])),
        ("new, 7 days", str(u["new_7d"])), ("new, 30 days", str(u["new_30d"])), ("signed in, 7 days", str(u["active_7d"])),
    ]) + "<h3>Sign-ups per day</h3>" + bar_chart(snap.signups_per_day, "sign-ups") + "</section>")

    # revenue and plans
    r = snap.revenue
    plans = [[e(name), e(paid), e(comp)] for name, paid, comp in snap.plans]
    parts.append('<section id="revenue"><h2>Revenue and plans</h2>' + _tiles([
        ("invoiced this month (net)", _money(r["invoiced_net_month"])),
        ("invoiced, 30 days (net)", _money(r["invoiced_net_30d"])),
        ("invoices, 30 days", str(r["invoices_30d"])), ("single exposés paid, 30 days", str(r["paid_orders_30d"])),
        ("past due / unpaid", str(r["past_due"])),
    ]) + "<h3>Invoiced per day (net)</h3>" + bar_chart(snap.revenue_per_day, "net invoiced", _money)
        + "<h3>Active plans</h3>" + _table(["plan", "paid", "free (invites)"], plans, (1, 2)) + "</section>")

    # usage
    x, a, inv = snap.exposes, snap.activity, snap.invites
    parts.append('<section id="usage"><h2>Usage</h2>' + _tiles([
        ("exposés", f"{x['total']:,}"), ("created, 7 days", str(x["created_7d"])), ("purchased", str(x["purchased"])),
        ("purchased, 30 days", str(x["purchased_30d"])), ("downloaded", str(x["downloaded"])),
        ("background jobs, 24 h", str(a["jobs_24h"])), ("failed jobs, 24 h", str(a["jobs_failed_24h"])),
        ("support messages, 7 days", str(a["support_7d"])), ("cancellations, 30 days", str(a["cancellations_30d"])),
    ]) + "<h3>Invite links</h3>" + _tiles([
        ("active", str(inv["active"])), ("expired", str(inv["expired"])), ("used up", str(inv["used_up"])),
        ("redeemed, 30 days", str(inv["redemptions_30d"])), ("free plans running", str(inv["comp_active"])),
    ]) + "</section>")

    # mail and integrations
    m = snap.mail
    parts.append('<section id="mail"><h2>E-mail</h2>' + _table(["", ""], [
        [e("backend"), e(m["backend"])], [e("waiting for retry"), e(m["pending"])],
        [e("waiting over 1 h"), e(m["pending_over_1h"])], [e("given up"), e(m["failed"])],
        [e("last error (class only)"), f'<code>{e(m["last_error_class"] or "–")}</code>'],
        [e("last Stripe webhook"), e(_when(m["last_stripe_webhook"]))],
    ]) + '<p class="muted">Sent mails are not stored; only failures wait in the outbox.</p></section>')
    parts.append('<section id="integrations"><h2>Integrations</h2>' + _table(["what", "in use", ""], [
        [e(it.what), f"<code>{e(it.value)}</code>",
         f'<span class="tag">{_ICON["good" if it.ok else "warning"]}{"ok" if it.ok else "stand-in"}</span>']
        for it in snap.integrations]) + "</section>")

    body = "".join(parts) + ("<footer>Aggregates only: this page shows no personal data (no e-mail addresses, names, "
                             "account ids or invite codes).</footer>")
    return page(f"{s.app_name} · Ops", body, csrf=csrf, signed_in=True)
