"""Chooses real vs fake integrations from config. Tests may replace them with `set_integrations`."""
from dataclasses import dataclass
from functools import lru_cache

from app.config import Settings, get_settings
from app.integrations.anthropic_client import AnthropicAiClient
from app.integrations.geoapify_maps import GeoapifyMapsClient
from app.integrations.google_maps import FakeMapsClient, GoogleMapsClient, MapsClient
from app.integrations.osm_maps import OsmMapsClient
from app.integrations.mailer import LogMailer, Mailer, SmtpMailer
from app.integrations.notifier import LogNotifier, Notifier, TelegramNotifier
from app.integrations.openai_client import AiClient, FakeAiClient, OpenAiClient
from app.integrations.pdf_render import FakePdfRenderer, PdfRenderer, PlaywrightPdfRenderer, RemotePdfRenderer
from app.integrations.storage import GcsStorage, LocalStorage, Storage
from app.integrations.stripe_client import FakeStripeGateway, RealStripeGateway, StripeGateway
from app.integrations.taskqueue import (
    CloudTasksQueue,
    InlineTaskQueue,
    LazyTaskQueue,
    TaskQueue,
    ThreadTaskQueue,
)
from app.services.outbox import OutboxMailer


@dataclass
class Integrations:
    ai: AiClient
    maps: MapsClient
    stripe: StripeGateway
    storage: Storage
    mailer: Mailer
    pdf: PdfRenderer
    queue: TaskQueue
    notifier: Notifier


def build_pdf_renderer(s: Settings) -> PdfRenderer:
    if s.pdf_renderer == "playwright":
        return PlaywrightPdfRenderer(s)
    if s.pdf_renderer == "remote":
        return RemotePdfRenderer(s)
    return FakePdfRenderer()


def build_maps(s: Settings) -> MapsClient:
    # "google", "osm", "geoapify", or empty = whichever fits (Google when its key is set, else the fake).
    provider = s.maps_provider.lower() or ("google" if s.google_maps_api_key else "")
    if provider == "osm":
        return OsmMapsClient(s.osm_contact, s.osm_nominatim_url, s.osm_overpass_url)
    if provider == "geoapify" and s.geoapify_api_key:
        return GeoapifyMapsClient(s.geoapify_api_key)
    if provider == "google" and s.google_maps_api_key:
        return GoogleMapsClient(s.google_maps_api_key)
    return FakeMapsClient()


def build_ai(s: Settings) -> AiClient:
    provider = s.ai_provider.lower() or ("openai" if s.openai_api_key else "anthropic")
    if provider == "openai" and s.openai_api_key:
        return OpenAiClient(
            s.openai_api_key, s.openai_model_extract, s.openai_model_text, s.design_model or None, s.short_text_model or None
        )
    if provider == "anthropic" and s.anthropic_api_key:
        return AnthropicAiClient(
            s.anthropic_api_key, s.anthropic_model_extract, s.anthropic_model_text, s.design_model or None,
            s.short_text_model or None,
        )
    return FakeAiClient()


def build_integrations(s: Settings) -> Integrations:
    from app.services.jobs import run_job  # late import: services depend on integrations

    storage: Storage = GcsStorage(s.gcs_bucket) if s.storage_backend == "gcs" else LocalStorage(s.storage_local_dir)
    mailer: Mailer = OutboxMailer(  # a mail that fails is queued and retried (app/services/outbox.py)
        SmtpMailer(s.smtp_host, s.smtp_port, s.smtp_user, s.smtp_password, s.sender)
        if s.mail_backend == "smtp" and s.smtp_host
        else LogMailer()
    )
    if s.task_queue == "inline":
        queue: TaskQueue = InlineTaskQueue(run_job)
    elif s.task_queue == "cloud_tasks":
        queue = LazyTaskQueue(lambda: CloudTasksQueue(s))
    else:
        queue = ThreadTaskQueue(run_job)
    return Integrations(
        ai=build_ai(s),
        maps=build_maps(s),
        stripe=RealStripeGateway(s) if s.stripe_secret_key else FakeStripeGateway(s),
        storage=storage,
        mailer=mailer,
        pdf=build_pdf_renderer(s),
        queue=queue,
        notifier=(
            TelegramNotifier(s.telegram_bot_token, s.telegram_chat_id)
            if s.telegram_bot_token and s.telegram_chat_id
            else LogNotifier()
        ),
    )


_override: Integrations | None = None


@lru_cache
def _default() -> Integrations:
    return build_integrations(get_settings())


def get_integrations() -> Integrations:
    return _override or _default()


def set_integrations(i: Integrations | None) -> None:
    global _override
    _override = i
    _default.cache_clear()
