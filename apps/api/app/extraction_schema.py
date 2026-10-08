"""Schema handed to OpenAI Structured Outputs for PDF extraction (all fields nullable, strict-friendly)."""
from pydantic import BaseModel, Field


class ExtractedAddress(BaseModel):
    street: str | None = None
    number: str | None = None
    zip: str | None = None
    city: str | None = None
    country: str | None = None


class ExtractedEnergy(BaseModel):
    certificate_type: str | None = None
    value: float | None = None
    carrier: str | None = None
    energy_class: str | None = Field(None, description="Energy efficiency class, e.g. A+, B, G")


class ExtraItem(BaseModel):
    label: str
    value: str


class ExtractedData(BaseModel):
    title: str | None = None
    property_type: str | None = None
    marketing_type: str | None = Field(None, description="'sale' or 'rent'")
    price: float | None = None
    area_living: float | None = None
    area_plot: float | None = None
    rooms: float | None = None
    bedrooms: int | None = None
    bathrooms: int | None = None
    floor: int | None = None
    year_built: int | None = None
    condition: str | None = None
    heating: str | None = None
    features: list[str] | None = None
    address: ExtractedAddress | None = None
    energy: ExtractedEnergy | None = None
    commission: str | None = None
    additional_costs: float | None = None
    service_charge: float | None = None
    available_from: str | None = None
    extra: list[ExtraItem] | None = None
    inferred_fields: list[str] = Field(
        default_factory=list,
        description="Dotted names of fields that are NOT literally stated in the document but inferred.",
    )
