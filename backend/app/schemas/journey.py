from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class JourneyIn(CamelModel):
    condition: str = Field(min_length=3, max_length=500)
    city: str = Field(default="Bhopal", max_length=80)
    budget_max: int | None = Field(default=None, ge=0, le=100_000_000)
    language: Literal["en", "hi"] = "en"


class JourneyStage(CamelModel):
    key: str
    title: str
    timing: str = ""
    tests: list[str] = Field(default_factory=list)
    specialty: str
    cost_min: int = 0
    cost_max: int = 0
    note: str = ""


class JourneyOut(CamelModel):
    stages: list[JourneyStage]
    disclaimer: str
    red_flag: bool = False
    message: str | None = None