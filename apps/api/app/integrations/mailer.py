import logging
import smtplib
from abc import ABC, abstractmethod
from datetime import datetime
from email.message import EmailMessage

log = logging.getLogger("mailer")


class Mailer(ABC):
    @abstractmethod
    def send(self, to: str, subject: str, body: str, reply_to: str | None = None,
             expires_at: datetime | None = None) -> None:
        """`expires_at`: when a link in the mail stops working (the outbox does not retry it after that)."""


class LogMailer(Mailer):
    """Dev mailer: prints the mail to the log and keeps it in `outbox` (used by tests)."""

    def __init__(self) -> None:
        self.outbox: list[dict] = []

    def send(self, to: str, subject: str, body: str, reply_to: str | None = None,
             expires_at: datetime | None = None) -> None:
        self.outbox.append({"to": to, "subject": subject, "body": body, "reply_to": reply_to})
        log.warning("MAIL to=%s subject=%s\n%s", to, subject, body)


class SmtpMailer(Mailer):
    def __init__(self, host: str, port: int, user: str, password: str, sender: str):
        self.host, self.port, self.user, self.password, self.sender = host, port, user, password, sender

    def send(self, to: str, subject: str, body: str, reply_to: str | None = None,
             expires_at: datetime | None = None) -> None:
        msg = EmailMessage()
        msg["From"], msg["To"], msg["Subject"] = self.sender, to, subject
        if reply_to:
            msg["Reply-To"] = reply_to
        msg.set_content(body)
        with smtplib.SMTP(self.host, self.port, timeout=15) as s:
            s.starttls()
            if self.user:
                s.login(self.user, self.password)
            s.send_message(msg)
