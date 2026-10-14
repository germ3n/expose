"""Country of a rental and the English variant it is written in (mirrors apps/web/lib/expose/units.ts)."""

COUNTRY_ALIAS = {
    "de": "DE", "germany": "DE", "deutschland": "DE", "alemania": "DE",
    "es": "ES", "spain": "ES", "spanien": "ES", "españa": "ES", "espana": "ES",
    "ch": "CH", "switzerland": "CH", "schweiz": "CH", "suiza": "CH", "suisse": "CH", "svizzera": "CH",
    "us": "US", "usa": "US", "united states": "US", "united states of america": "US", "vereinigte staaten": "US",
    "estados unidos": "US", "america": "US",
    "gb": "GB", "uk": "GB", "united kingdom": "GB", "vereinigtes königreich": "GB", "reino unido": "GB",
    "great britain": "GB", "england": "GB",
}


def country_code(country: str | None) -> str | None:
    c = (country or "").strip()
    return COUNTRY_ALIAS.get(c.lower(), c.upper()) if c else None


def english_variant(data: dict, account_region: str | None = None) -> str:
    """"US" or "GB" (British): the rental's country decides, then the account's region, else British."""
    code = country_code((data.get("address") or {}).get("country"))
    if code == "US":
        return "US"
    if code in {"GB", "CH", "DE", "ES"}:
        return "GB"
    return "US" if account_region == "US" else "GB"
