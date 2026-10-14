"""Schema handed to the model for extraction from booking confirmations, an itinerary or notes (all nullable)."""
from pydantic import BaseModel, Field


class ExtractedAddress(BaseModel):
    street: str | None = None
    number: str | None = None
    zip: str | None = None
    city: str | None = None
    country: str | None = None


class ExtractedKeyDate(BaseModel):
    date: str
    label: str


class ExtractedData(BaseModel):
    title: str | None = Field(None, description="A short name for the trip, e.g. 'Ten days in Portugal'")
    destination: str | None = Field(None, description="City or region, e.g. 'Lisbon & Sintra'")
    start_date: str | None = Field(None, description="First day of the trip as YYYY-MM-DD")
    days: int | None = Field(None, description="Number of days of the trip")
    travellers: int | None = Field(None, description="Number of travellers")
    stay_name: str | None = Field(None, description="Name of the booked accommodation")
    address: ExtractedAddress | None = None
    key_dates: list[ExtractedKeyDate] | None = None
    inferred_fields: list[str] = Field(
        default_factory=list,
        description="Dotted names of fields that are NOT literally stated in the document but inferred.",
    )
