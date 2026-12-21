from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ProfileIn(CamelModel):
    name: str = Field(min_length=2, max_length=120)
    age_group: str = Field(max_length=20)
    city: str = Field(default="Bhopal", max_length=80)
    language: Literal["en", "hi"] = "en"
    
    health_notes: str | None = Field(default=None, max_length=2000)


class ProfileOut(CamelModel):
    id: str
    name: str
    age_group: str
    city: str
    language: str
    health_notes: str | None = None
    updated_at: datetime


class ConsentIn(CamelModel):
    purpose: Literal["health_profile", "email_reminders", "analytics"]
    granted: bool


class ConsentOut(CamelModel):
    purpose: str
    granted: bool
    recorded_at: datetime | None = None