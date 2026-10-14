"""Reading a public web page a user points us at (the company or job page of an application kit).

A plain, honest HTTP client: it identifies itself, sends no cookies and does not try to get around bot protection.
The URL comes from a user, so every hop is checked against private and internal addresses, and the connection is
pinned to the address that was checked (no DNS rebinding between the check and the request)."""
import ipaddress
import logging
import re
import socket
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

import httpx

from app.config import get_settings
from app.errors import ApiError

log = logging.getLogger("web_fetch")

MAX_HTML_BYTES = 3 * 1024 * 1024
MAX_REDIRECTS = 5
MAX_TEXT_CHARS = 15_000  # what reaches the model; a company page says what matters in far less
TIMEOUT = httpx.Timeout(15.0, connect=8.0)
_BLOCKED_STATUS = {401, 403, 407, 429, 503}


def user_agent() -> str:
    s = get_settings()
    return f"{s.app_domain.split('.')[0]}-reader/1.0 (+https://{s.app_domain}; page requested by a user)"


def check_url(url: str) -> str:
    """Syntax check for a user-supplied URL. Returns the normalised URL or raises 422."""
    url = url.strip()
    if url and "://" not in url:
        url = "https://" + url
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https") or not parts.hostname or parts.username or parts.password:
        raise ApiError(422, "url_invalid", fields={"company_url": "invalid"})
    try:
        port = parts.port
    except ValueError as exc:
        raise ApiError(422, "url_invalid", fields={"company_url": "invalid"}) from exc
    if port not in (None, 80, 443):
        raise ApiError(422, "url_invalid", fields={"company_url": "invalid"})
    return url


def public_ip(host: str) -> str:
    """Resolves `host` and returns one address, refusing anything that is not on the public internet."""
    try:
        infos = socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)
    except OSError as exc:
        raise ApiError(422, "url_unreachable") from exc
    ips = sorted({i[4][0] for i in infos}, key=lambda a: ":" in a)  # IPv4 first
    if not ips:
        raise ApiError(422, "url_unreachable")
    for ip in ips:
        addr = ipaddress.ip_address(ip.split("%")[0])
        mapped = getattr(addr, "ipv4_mapped", None)
        if not addr.is_global or (mapped is not None and not mapped.is_global):
            raise ApiError(422, "url_invalid", fields={"company_url": "invalid"})
    return ips[0]


def fetch(url: str, *, max_bytes: int = MAX_HTML_BYTES) -> tuple[str, str, bytes]:
    """GET with manual, re-validated redirects. Returns (final url, content type, body)."""
    headers = {"User-Agent": user_agent(), "Accept": "text/html,application/xhtml+xml",
               "Accept-Language": "en,de;q=0.8,es;q=0.6"}
    with httpx.Client(timeout=TIMEOUT, follow_redirects=False, trust_env=False) as client:
        for _ in range(MAX_REDIRECTS + 1):
            url = check_url(url)
            u = httpx.URL(url)
            ip = public_ip(u.host)
            pinned = u.copy_with(host=ip)
            try:
                with client.stream("GET", pinned, headers={**headers, "Host": u.netloc.decode("ascii")},
                                   extensions={"sni_hostname": u.host}) as resp:
                    if resp.status_code in (301, 302, 303, 307, 308) and resp.headers.get("location"):
                        url = urljoin(url, resp.headers["location"])
                        continue
                    if resp.status_code in _BLOCKED_STATUS:
                        raise ApiError(422, "url_blocked")
                    if resp.status_code >= 400:
                        raise ApiError(422, "url_unreachable")
                    body = bytearray()
                    for chunk in resp.iter_bytes():
                        body += chunk
                        if len(body) > max_bytes:
                            raise ApiError(422, "url_unreachable")
                    return url, resp.headers.get("content-type", "").split(";")[0].strip().lower(), bytes(body)
            except httpx.HTTPError as exc:
                raise ApiError(422, "url_unreachable") from exc
    raise ApiError(422, "url_unreachable")


class _Text(HTMLParser):
    SKIP = {"script", "style", "noscript", "svg", "template", "nav", "footer", "iframe", "select", "button", "form"}
    BLOCK = {"p", "div", "li", "tr", "br", "h1", "h2", "h3", "h4", "h5", "h6", "section", "article", "dt", "dd",
             "table", "ul", "ol", "td", "th"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.meta: dict[str, str] = {}
        self.text: list[str] = []
        self._skip = 0
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag == "meta":
            key = (a.get("property") or a.get("name") or "").lower()
            if key and a.get("content"):
                self.meta.setdefault(key, a["content"].strip())
        elif tag == "title":
            self._in_title = True
        if tag in self.SKIP:
            self._skip += 1
        elif tag in self.BLOCK:
            self.text.append("\n")

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag in self.SKIP and self._skip:
            self._skip -= 1
        elif tag in self.BLOCK:
            self.text.append("\n")

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        elif not self._skip and data.strip():
            self.text.append(data.strip() + " ")


def page_text(html: str) -> str:
    """The readable text of an HTML page: title, description and visible text, without navigation and scripts."""
    page = _Text()
    try:
        page.feed(html)
    except Exception:  # noqa: BLE001  broken markup: use what was parsed so far
        log.info("html only partly parsed")
    body = re.sub(r"\n\s*\n+", "\n", re.sub(r"[ \t]+", " ", "".join(page.text))).strip()
    parts = [f"Title: {page.title.strip()}"] if page.title.strip() else []
    for key in ("og:title", "description", "og:description"):
        if page.meta.get(key):
            parts.append(f"{key}: {page.meta[key]}")
    parts.append(body)
    return "\n\n".join(parts)[:MAX_TEXT_CHARS]


def read(url: str) -> str:
    """Text of the page at `url` (422 when it cannot be read or holds no text)."""
    _, ctype, body = fetch(url)
    if ctype and "html" not in ctype and not ctype.startswith("text/"):
        raise ApiError(422, "url_empty")
    text = page_text(body.decode("utf-8", errors="replace")) if "html" in ctype or not ctype else body.decode(
        "utf-8", errors="replace")[:MAX_TEXT_CHARS]
    if len(text.strip()) < 80:
        raise ApiError(422, "url_empty")
    return text
