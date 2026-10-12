import logging
from abc import ABC, abstractmethod

import httpx

log = logging.getLogger("notifier")


class Notifier(ABC):
    """Short operator notifications (sign-ups, payments). Plain text, one message per event."""

    @abstractmethod
    def send(self, text: str) -> None: ...


class LogNotifier(Notifier):
    """Default without a Telegram bot: logs the message and keeps it in `outbox` (used by tests)."""

    def __init__(self) -> None:
        self.outbox: list[str] = []

    def send(self, text: str) -> None:
        self.outbox.append(text)
        log.info("NOTIFY %s", text.replace("\n", " | "))


class TelegramNotifier(Notifier):
    """Sends to one chat through the Telegram Bot API (bot token from @BotFather, chat id of the receiving chat)."""

    def __init__(self, token: str, chat_id: str):
        self.token, self.chat_id = token, chat_id

    def send(self, text: str) -> None:
        try:
            r = httpx.post(
                f"https://api.telegram.org/bot{self.token}/sendMessage",
                json={"chat_id": self.chat_id, "text": text, "disable_web_page_preview": True},
                timeout=5,
            )
        except httpx.HTTPError as exc:
            # the request URL contains the bot token: never let the original exception reach a log
            raise RuntimeError(f"telegram request failed: {type(exc).__name__}") from None
        if r.status_code != 200:
            raise RuntimeError(f"telegram answered {r.status_code}: {r.text[:200]}")
