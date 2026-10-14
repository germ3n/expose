"""Service-to-service endpoints, mounted only when SERVICE_ROLE is `worker` (or `all` for dev).

No app-level auth: in production the worker Cloud Run service requires IAM invocation, so only the API
service account (PDF rendering) can reach these routes."""
from fastapi import APIRouter, Response
from pydantic import BaseModel

from app.errors import ApiError
from app.integrations.registry import get_integrations

router = APIRouter(prefix="/internal", include_in_schema=False)


class RenderIn(BaseModel):
    expose_id: str
    token: str
    payload: dict


@router.post("/render")
def render(body: RenderIn) -> Response:
    pdf = get_integrations().pdf.render(expose_id=body.expose_id, token=body.token, payload=body.payload)
    if not pdf.startswith(b"%PDF"):
        raise ApiError(500, "render_failed")
    return Response(content=pdf, media_type="application/pdf")
