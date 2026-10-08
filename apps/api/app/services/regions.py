"""Region configuration (regions/<code>.json). All country-specific rules live there, not in code."""
import json
from functools import lru_cache

from app.config import get_settings
from app.errors import ApiError
from app.schemas import RegionOut


@lru_cache
def load_all() -> dict[str, RegionOut]:
    out = {}
    for f in sorted(get_settings().regions_dir.glob("*.json")):
        cfg = RegionOut.model_validate(json.loads(f.read_text(encoding="utf-8")))
        out[cfg.code] = cfg
    return out


def get_region(code: str) -> RegionOut:
    cfg = load_all().get(code.upper())
    if cfg is None:
        raise ApiError(404, "region_not_found")
    return cfg


def leaf(data: dict, key: str):
    cur = data
    for part in key.split("."):
        if not isinstance(cur, dict):
            return None
        cur = cur.get(part)
    return cur


def is_empty(v) -> bool:
    return v is None or v == "" or v == [] or v == {}


def missing_required(data: dict, region_code: str) -> list[str]:
    cfg = get_region(region_code)
    return [k for k in cfg.required_fields if is_empty(leaf(data, k))]
