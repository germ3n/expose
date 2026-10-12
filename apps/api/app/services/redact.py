"""Data minimisation before text leaves for the AI provider: contact and bank details are irrelevant for a property's
facts, so they are blanked. Names cannot be found reliably this way; the prompts tell the model not to output them."""
import re

_EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+")
_IBAN = re.compile(r"\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b")
# International (+49 ...) or national (0...) numbers with at least 7 digits; separators: space / - ( ).
# Dots are not separators here, so prices (450.000) and German dates (01.03.2025) stay untouched.
_PHONE = re.compile(r"(?<![\w.,])(?:\+\d{1,3}|\(0\d{1,5}\)|0\d)[\d ()/\-]{5,}\d(?![\w.,]*\d)")
_DATE = re.compile(r"^\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}$")


def _phone(m: re.Match) -> str:
    text = m.group(0)
    if _DATE.match(text.strip()) or sum(c.isdigit() for c in text) < 7:
        return text
    return "[phone]"


def redact(text: str) -> str:
    text = _EMAIL.sub("[e-mail]", text)
    text = _IBAN.sub("[iban]", text)
    return _PHONE.sub(_phone, text)
