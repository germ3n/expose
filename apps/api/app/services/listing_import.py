"""Import from a listing URL: fetch the public page of the user's own listing, read its facts with the same AI
extraction as the PDF import, and optionally take over its photos.

Deliberately a plain, honest HTTP client: it identifies itself, sends no cookies, and does not try to get around
bot protection. Portals that block automated access (ImmoScout24 usually does) end in `import_blocked`, and the
user is pointed to the PDF import instead.

The URL comes from a user, so every hop is checked against private/internal addresses and the connection is
pinned to the address that was checked (no DNS rebinding between check and request)."""
import hashlib
import io
import ipaddress
import json
import logging
import re
import socket
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

import httpx
from PIL import Image
from sqlalchemy.orm import Session

from app.config import get_settings
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Expose, Job, User
from app.repositories import exposes as repo
from app.repositories import users as users_repo
from app.services import exposes as expose_service
from app.services import extraction, jobs, prompts, regions
from app.services import files as files_service
from app.services.redact import redact

log = logging.getLogger("listing_import")

MAX_HTML_BYTES = 4 * 1024 * 1024
MAX_REDIRECTS = 5
MAX_TEXT_CHARS = 60_000
MAX_DATA_CHARS = 24_000  # JSON-LD / embedded page data
MIN_TEXT_CHARS = 200
MIN_IMAGE_SIDE = 400  # px; smaller files are icons, logos and thumbnails
TIMEOUT = httpx.Timeout(15.0, connect=8.0)
_BLOCKED_STATUS = {401, 403, 407, 429, 503}
_BLOCK_WORDS = re.compile(r"captcha|are you a robot|ich bin kein roboter|access denied|unusual traffic|bot protection",
                          re.I)
_NOT_PHOTOS = re.compile(r"logo|icon|sprite|avatar|placeholder|badge|flag|pixel|tracking|\.svg|\.gif", re.I)


def user_agent() -> str:
    s = get_settings()
    return f"expose-ai-importer/1.0 (+https://{s.app_domain}; listing import requested by the listing's owner)"


# ---- safe fetching -------------------------------------------------------------------------------------
def check_url(url: str) -> str:
    """Syntax check for a user-supplied URL. Returns the normalised URL or raises 422."""
    url = url.strip()
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https") or not parts.hostname or parts.username or parts.password:
        raise ApiError(422, "import_url_invalid", fields={"url": "invalid"})
    try:
        port = parts.port
    except ValueError as exc:
        raise ApiError(422, "import_url_invalid", fields={"url": "invalid"}) from exc
    if port not in (None, 80, 443):
        raise ApiError(422, "import_url_invalid", fields={"url": "invalid"})
    return url


def public_ip(host: str) -> str:
    """Resolves `host` and returns one address, refusing anything that is not on the public internet."""
    try:
        infos = socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)
    except OSError as exc:
        raise ApiError(422, "import_failed") from exc
    ips = sorted({i[4][0] for i in infos}, key=lambda a: ":" in a)  # IPv4 first
    if not ips:
        raise ApiError(422, "import_failed")
    for ip in ips:
        addr = ipaddress.ip_address(ip.split("%")[0])
        mapped = getattr(addr, "ipv4_mapped", None)
        if not addr.is_global or (mapped is not None and not mapped.is_global):
            raise ApiError(422, "import_url_invalid", fields={"url": "invalid"})
    return ips[0]


def fetch(url: str, *, max_bytes: int, accept: str) -> tuple[str, str, bytes]:
    """GET with manual, re-validated redirects. Returns (final url, content type, body)."""
    headers = {"User-Agent": user_agent(), "Accept": accept, "Accept-Language": "de,en;q=0.8,es;q=0.6"}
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
                        raise ApiError(422, "import_blocked")
                    if resp.status_code >= 400:
                        raise ApiError(422, "import_failed")
                    body = bytearray()
                    for chunk in resp.iter_bytes():
                        body += chunk
                        if len(body) > max_bytes:
                            raise ApiError(422, "import_failed")
                    return url, resp.headers.get("content-type", "").split(";")[0].strip().lower(), bytes(body)
            except httpx.HTTPError as exc:
                raise ApiError(422, "import_failed") from exc
    raise ApiError(422, "import_failed")


# ---- reading the page ------------------------------------------------------------------------------------
class _Page(HTMLParser):
    SKIP = {"script", "style", "noscript", "svg", "template", "nav", "footer", "iframe", "select", "button"}
    BLOCK = {"p", "div", "li", "tr", "br", "h1", "h2", "h3", "h4", "h5", "h6", "section", "article", "dt", "dd",
             "table", "ul", "ol", "td", "th"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.meta: dict[str, str] = {}
        self.data_blocks: list[tuple[str, str]] = []  # (kind, raw json)
        self.images: list[str] = []
        self.text: list[str] = []
        self._skip = 0
        self._script: str | None = None
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag == "meta":
            key = (a.get("property") or a.get("name") or "").lower()
            if key and a.get("content"):
                self.meta.setdefault(key, a["content"].strip())
        elif tag == "img":
            src = a.get("src") or a.get("data-src") or (a.get("srcset") or a.get("data-srcset") or "").split(" ")[0]
            if src and not src.startswith("data:"):
                self.images.append(src)
        elif tag == "title":
            self._in_title = True
        if tag == "script":
            kind = a.get("type", "").lower()
            self._script = kind if kind in ("application/ld+json", "application/json") else None
        if tag in self.SKIP:
            self._skip += 1
        elif tag in self.BLOCK:
            self.text.append("\n")

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag == "script":
            self._script = None
        if tag in self.SKIP and self._skip:
            self._skip -= 1
        elif tag in self.BLOCK:
            self.text.append("\n")

    def handle_data(self, data):
        if self._script:
            self.data_blocks.append((self._script, data))
        elif self._in_title:
            self.title += data
        elif not self._skip and data.strip():
            self.text.append(data.strip() + " ")


def _ld_images(node, out: list[str]) -> None:
    """Collects `image` values (string, list or {url}) anywhere in a JSON-LD document."""
    if isinstance(node, list):
        for n in node:
            _ld_images(n, out)
    elif isinstance(node, dict):
        for k, v in node.items():
            if k in ("image", "photo", "images"):
                for item in v if isinstance(v, list) else [v]:
                    if isinstance(item, str):
                        out.append(item)
                    elif isinstance(item, dict) and isinstance(item.get("url") or item.get("contentUrl"), str):
                        out.append(item.get("url") or item["contentUrl"])
            else:
                _ld_images(v, out)


def read_page(html: str, base_url: str) -> tuple[str, list[str]]:
    """Returns (text for the extraction model, candidate photo URLs in order of confidence)."""
    page = _Page()
    try:
        page.feed(html)
    except Exception:  # noqa: BLE001  broken markup: use what was parsed so far
        log.info("html of %s only partly parsed", base_url)
    body = re.sub(r"\n\s*\n+", "\n", re.sub(r"[ \t]+", " ", "".join(page.text))).strip()
    ld = [raw.strip() for kind, raw in page.data_blocks if kind == "application/ld+json" and raw.strip()]
    embedded = [raw.strip() for kind, raw in page.data_blocks if kind == "application/json" and raw.strip()]
    if len(body) < MIN_TEXT_CHARS and not ld and not embedded:
        raise ApiError(422, "import_blocked" if _BLOCK_WORDS.search(html[:20_000]) else "import_empty")
    if len(body) < 2000 and not ld and _BLOCK_WORDS.search(body):
        raise ApiError(422, "import_blocked")

    parts = [f"Title: {page.title.strip()}"]
    for key in ("og:title", "description", "og:description"):
        if page.meta.get(key):
            parts.append(f"{key}: {page.meta[key]}")
    data = "\n".join(ld + embedded)[:MAX_DATA_CHARS]
    if data:
        parts.append(f"Structured data of the page:\n{data}")
    parts.append(f"Visible text of the page:\n{body}")
    text = "\n\n".join(parts)[:MAX_TEXT_CHARS]

    images: list[str] = []
    for raw in ld:
        try:
            _ld_images(json.loads(raw), images)
        except ValueError:
            continue
    for key in ("og:image", "og:image:secure_url", "twitter:image"):
        if page.meta.get(key):
            images.append(page.meta[key])
    images += page.images
    seen: set[str] = set()
    out = []
    for src in images:
        full = urljoin(base_url, src.strip())
        if full in seen or not full.startswith(("http://", "https://")) or _NOT_PHOTOS.search(full):
            continue
        seen.add(full)
        out.append(full)
    return text, out


# ---- job --------------------------------------------------------------------------------------------------
def request_import(db: Session, user: User, e: Expose, url: str, images: bool) -> str:
    expose_service.ensure_editable(e)
    url = check_url(url)
    if repo.count_jobs(db, e.id, "import_url") >= get_settings().url_imports_max_per_expose:
        raise ApiError(429, "import_limit_reached")
    jobs.check_ai_budget(db, user.id)
    return jobs.create_and_enqueue(db, user_id=user.id, expose_id=e.id, kind="import_url",
                                   payload={"url": url, "images": images}).id


def import_images(db: Session, user: User, e: Expose, urls: list[str]) -> int:
    s = get_settings()
    known = set()
    added = 0
    for url in urls[: s.url_import_max_images * 3]:  # some candidates turn out to be icons or duplicates
        if added >= s.url_import_max_images:
            break
        try:
            _, _, data = fetch(url, max_bytes=s.max_image_mb * 1024 * 1024, accept="image/*")
            digest = hashlib.sha256(data).hexdigest()
            if digest in known:
                continue
            known.add(digest)
            with Image.open(io.BytesIO(data)) as img:
                if min(img.size) < MIN_IMAGE_SIDE:
                    continue
            files_service.add_expose_image(db, user, e, "photo", data, url.rsplit("/", 1)[-1][:200])
            added += 1
        except ApiError as exc:
            if exc.code == "too_many_files":
                break
        except Exception:  # noqa: BLE001  not an image, unreadable, ...: skip it
            continue
    return added


def run(db: Session, job: Job) -> None:
    e = repo.get(db, job.expose_id or "")
    if e is None:
        raise ApiError(404, "expose_not_found")
    if expose_service.is_locked(e):
        raise ApiError(409, "expose_locked")
    payload = job.payload or {}
    final_url, ctype, body = fetch(payload.get("url", ""), max_bytes=MAX_HTML_BYTES,
                                   accept="text/html,application/xhtml+xml")
    if ctype and "html" not in ctype:
        raise ApiError(422, "import_empty")
    text, image_urls = read_page(body.decode("utf-8", errors="replace"), final_url)
    cfg = regions.get_region(e.region)
    system = prompts.render("extract_web", currency=cfg.currency, area_unit=cfg.area_unit)
    result = get_integrations().ai.extract(system=system, text=redact(text))
    flat, inferred = extraction.extracted_to_flat(result, e.region)
    if not flat:
        raise ApiError(422, "import_empty")
    for key, val in flat.items():  # manual values are never overwritten
        expose_service.apply_values(e, {key: val}, "ai" if key in inferred else "web", respect_manual=True)
    db.commit()
    added = 0
    user = users_repo.get(db, job.user_id)
    if payload.get("images", True) and user is not None:
        added = import_images(db, user, e, image_urls)
    log.info("imported %d fields and %d photos for expose %s", len(flat), added, e.id)
