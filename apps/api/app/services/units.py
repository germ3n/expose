"""Country, currency and area unit of an exposé (mirrors apps/web/lib/expose/units.ts)."""

COUNTRY_ALIAS = {
    "de": "DE", "germany": "DE", "deutschland": "DE", "alemania": "DE",
    "es": "ES", "spain": "ES", "spanien": "ES", "españa": "ES", "espana": "ES",
    "ch": "CH", "switzerland": "CH", "schweiz": "CH", "suiza": "CH", "suisse": "CH", "svizzera": "CH",
    "us": "US", "usa": "US", "united states": "US", "united states of america": "US", "vereinigte staaten": "US",
    "estados unidos": "US", "america": "US",
    "gb": "GB", "uk": "GB", "united kingdom": "GB", "vereinigtes königreich": "GB", "reino unido": "GB",
    "great britain": "GB", "england": "GB",
}
COUNTRY_CURRENCY = {"DE": "EUR", "ES": "EUR", "GB": "GBP", "CH": "CHF", "US": "USD"}
CURRENCIES = {"EUR", "GBP", "USD", "CHF"}


def country_code(country: str | None) -> str | None:
    c = (country or "").strip()
    return COUNTRY_ALIAS.get(c.lower(), c.upper()) if c else None


def currency_of(data: dict) -> str:
    """The chosen currency, else the country's, else euro (never the account's region)."""
    c = data.get("currency")
    if c in CURRENCIES:
        return c
    return COUNTRY_CURRENCY.get(country_code((data.get("address") or {}).get("country")) or "", "EUR")


def area_unit_of(data: dict) -> str:
    return "sqft" if data.get("area_unit") == "sqft" else "sqm"


def english_variant(data: dict, account_region: str | None = None) -> str:
    """"US" or "GB" (British): the property's country decides, then the account's region, else British."""
    code = country_code((data.get("address") or {}).get("country"))
    if code == "US":
        return "US"
    if code in {"GB", "CH", "DE", "ES"}:
        return "GB"
    return "US" if account_region == "US" else "GB"
