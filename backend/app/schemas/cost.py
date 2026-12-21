from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


# ---------- ML prediction ----------

class CostPredictIn(CamelModel):
    procedure: str = Field(max_length=80)
    hospital_type: Literal["Government Hospital", "Private Hospital", "Clinic", "Diagnostic Center"]
    room: Literal["general", "semi_private", "private", "icu"]
    nights: int = Field(ge=0, le=30)
    city_tier: Literal[1, 2, 3] = 2
    age_group: Literal["Under 18", "18-40", "41-60", "60+"] = "18-40"


class CostMetrics(CamelModel):
    rows: int
    mae_rupees: int
    mape_percent: float
    interval_coverage_percent: float


class CostPredictOut(CamelModel):
    min: int
    expected: int
    max: int
    confidence: Literal["high", "medium", "low"]
    top_factors: list[str]
    metrics: CostMetrics
    method: Literal["ml"] = "ml"
    disclaimer: str


# ---------- Rule-based itemized estimate ----------

class CostEstimateIn(CamelModel):
    procedure: str = Field(max_length=80)
    hospital_type: Literal["Government Hospital", "Private Hospital", "Clinic"]
    room: Literal["general", "semi_private", "private", "icu"]
    nights: int = Field(ge=0, le=30)
    city_tier: Literal[1, 2, 3] = 2
    age_group: Literal["Under 18", "18-40", "41-60", "60+"] = "18-40"
    include_followups: bool = False


class CostItem(CamelModel):
    key: str
    amount: int


class CostEstimateOut(CamelModel):
    items: list[CostItem]
    total: int
    range_min: int
    range_max: int
    confidence: Literal["high", "medium", "low"]
    sources: list[str]
    disclaimer: str