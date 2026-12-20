from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class HospitalOut(CamelModel):
    id: int
    name: str
    type: str
    city: str
    distance: float
    specialties: list[str]
    more: int
    cost: int
    pm_jay: bool
    services: list[str]
    image: str
    coords: list[float]
    description: str


class HospitalPage(CamelModel):
    items: list[HospitalOut]
    total: int
    page: int
    page_size: int