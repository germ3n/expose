"""Schema handed to the model for extraction from an event brief, venue offer or notes (all fields nullable)."""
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


class ExtractedVendor(BaseModel):
    category: str = Field(description="One of: venue, catering, photo, video, music, flowers, cake, attire, beauty, "
                                      "decor, transport, stationery, rentals, officiant, lodging, other")
    name: str | None = None
    note: str | None = Field(None, description="What is wanted or agreed, as written")


class ExtractedData(BaseModel):
    title: str | None = Field(None, description="Name of the event, e.g. 'Anna & Ben's wedding'")
    event_type: str | None = Field(None, description="One of: wedding, birthday, anniversary, corporate, conference, party, other")
    hosts: str | None = Field(None, description="Who is celebrating or organising")
    date: str | None = Field(None, description="Date of the event as YYYY-MM-DD")
    start_time: str | None = Field(None, description="HH:MM (24 h)")
    end_time: str | None = Field(None, description="HH:MM (24 h)")
    guests: int | None = Field(None, description="Number of guests")
    budget: float | None = Field(None, description="Total budget, digits only")
    currency: str | None = Field(None, description="EUR, GBP, USD or CHF")
    vibe: str | None = Field(None, description="Theme, style, colours, mood")
    venue_name: str | None = None
    address: ExtractedAddress | None = None
    key_dates: list[ExtractedKeyDate] | None = None
    vendors: list[ExtractedVendor] | None = None
    inferred_fields: list[str] = Field(
        default_factory=list,
        description="Dotted names of fields that are NOT literally stated in the document but inferred.",
    )
