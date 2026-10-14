"""Schema handed to the model for extraction from a house manual / listing (all fields nullable, strict-friendly)."""
from pydantic import BaseModel, Field


class ExtractedAddress(BaseModel):
    street: str | None = None
    number: str | None = None
    zip: str | None = None
    city: str | None = None
    country: str | None = None


class ExtraItem(BaseModel):
    label: str
    value: str


class ExtractedFavourite(BaseModel):
    name: str
    category: str | None = Field(None, description="One of: food, cafe, bar, shop, sight, nature, activity, other")
    note: str | None = Field(None, description="The host's tip about the place, as written")


class ExtractedData(BaseModel):
    title: str | None = Field(None, description="Name of the rental, e.g. 'Sea-view loft in Alfama'")
    property_type: str | None = Field(None, description="One of: apartment, house, villa, cabin, room, other")
    address: ExtractedAddress | None = None
    guests: int | None = Field(None, description="Maximum number of guests")
    bedrooms: int | None = None
    bathrooms: int | None = None
    checkin_from: str | None = Field(None, description="Earliest check-in time as HH:MM (24 h)")
    checkin_until: str | None = Field(None, description="Latest check-in time as HH:MM (24 h)")
    checkout_by: str | None = Field(None, description="Check-out time as HH:MM (24 h)")
    wifi_name: str | None = None
    wifi_password: str | None = None
    parking: str | None = None
    emergency: str | None = Field(None, description="Emergency phone numbers stated in the document")
    checkin_notes: str | None = Field(None, description="How guests get in: keys, key box, door codes, directions")
    checkout_notes: str | None = Field(None, description="What guests should do before leaving")
    rules: list[str] | None = Field(None, description="House rules, one short rule per item")
    extra: list[ExtraItem] | None = Field(None, description="Other practical information (heating, rubbish, laundry...)")
    favourites: list[ExtractedFavourite] | None = Field(None, description="Places the host recommends")
    inferred_fields: list[str] = Field(
        default_factory=list,
        description="Dotted names of fields that are NOT literally stated in the document but inferred.",
    )
