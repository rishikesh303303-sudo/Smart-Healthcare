from typing import Literal

from fastapi import APIRouter, HTTPException, Query

from app.schemas.hospital import HospitalOut, HospitalPage
from app.services import hospital_service as svc

router = APIRouter(prefix="/hospitals", tags=["discovery"])


@router.get("", response_model=HospitalPage)
async def list_hospitals(
    specialty: str | None = None,
    facility: str | None = None,
    max_distance: float | None = Query(None, ge=0),
    max_cost: int | None = Query(None, ge=0),
    services: list[str] = Query(default=[]),
    pmjay_only: bool = False,
    sort: Literal["distance", "cost", "name"] = "distance",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    return svc.query(
        specialty=specialty,
        facility=facility,
        max_distance=max_distance,
        max_cost=max_cost,
        services=services,
        pmjay_only=pmjay_only,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/{hospital_id}", response_model=HospitalOut)
async def get_hospital(hospital_id: int):
    hospital = svc.get_hospital(hospital_id)
    if hospital is None:
        raise HTTPException(status_code=404, detail="HOSPITAL_NOT_FOUND")
    return hospital