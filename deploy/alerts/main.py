"""Relays Cloud Monitoring incidents and budget notifications from the Pub/Sub topic `expose-alerts` to Telegram.

Runs as its own Cloud Run function so an alert about the API still arrives while the API is down. Budget
notifications are published several times a day; each threshold is sent once per budget period (marker objects in
STATE_BUCKET, created with a does-not-exist precondition).
"""
import base64
import json
import logging
import os
import urllib.error
import urllib.parse
import urllib.request

import functions_framework
from google.api_core.exceptions import PreconditionFailed
from google.cloud import storage

log = logging.getLogger("alerts")


def send(text: str) -> None:
    token, chat = os.environ["TELEGRAM_BOT_TOKEN"], os.environ["TELEGRAM_CHAT_ID"]
    body = urllib.parse.urlencode({"chat_id": chat, "text": text[:4000], "disable_web_page_preview": "true"}).encode()
    try:
        urllib.request.urlopen(f"https://api.telegram.org/bot{token}/sendMessage", body, timeout=10).read()
    except urllib.error.HTTPError as exc:
        if exc.code < 500:  # wrong token or chat: retrying will not help, so drop the message
            log.error("telegram refused the message: %s %s", exc.code, exc.read()[:200])
            return
        raise RuntimeError(f"telegram answered {exc.code}") from None  # Pub/Sub retries


def incident_text(incident: dict) -> str:
    name = incident.get("policy_name") or "Alarm"
    if incident.get("state") == "closed":
        return f"✅ Behoben: {name}"
    lines = [f"🔴 {name}", incident.get("summary", ""), incident.get("url", "")]
    return "\n".join(line for line in lines if line)


def first_time(marker: str) -> bool:
    blob = storage.Client().bucket(os.environ["STATE_BUCKET"]).blob(marker)
    try:
        blob.upload_from_string(b"", if_generation_match=0)
    except PreconditionFailed:
        return False
    return True


def budget_text(data: dict, budget_id: str) -> str | None:
    actual, forecast = data.get("alertThresholdExceeded"), data.get("forecastThresholdExceeded")
    if actual is None and forecast is None:
        return None
    kind, threshold = ("actual", actual) if actual is not None else ("forecast", forecast)
    if not first_time(f"budget/{budget_id}/{data.get('costIntervalStart', '')}/{kind}-{threshold}"):
        return None
    cur = data.get("currencyCode", "")
    cost, budget = data.get("costAmount", 0), data.get("budgetAmount", 0)
    head = f"{threshold:.0%} des Budgets erreicht" if kind == "actual" else f"Prognose: {threshold:.0%} des Budgets"
    return f"💶 {head} ({data.get('budgetDisplayName', '')})\nBisher {cost:.2f} {cur} von {budget:.2f} {cur} diesen Monat"


@functions_framework.cloud_event
def relay(event) -> None:
    message = event.data["message"]
    data = json.loads(base64.b64decode(message.get("data", "")) or b"{}")
    if "incident" in data:
        text = incident_text(data["incident"])
    elif "budgetDisplayName" in data:
        text = budget_text(data, message.get("attributes", {}).get("budgetId", "budget"))
    else:
        text = f"ℹ️ {json.dumps(data)[:500]}"  # e.g. the test message of a notification channel
    if text:
        send(text)
