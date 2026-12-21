from fastapi import APIRouter, HTTPException

from app.ml.cost_rules import PROCEDURES, itemize
from app.schemas.cost import (
    CostEstimateIn,
    CostEstimateOut,
    CostItem,
    CostPredictIn,
    CostPredictOut,
)
from app.services import cost_predictor_service as svc

router = APIRouter(prefix="/cost", tags=["cost"])

PREDICT_DISCLAIMER = (
    "Indicative ML estimate from synthetic demo data. Actual bills can differ. "
    "Confirm with the hospital."
)
ESTIMATE_DISCLAIMER = (
    "Indicative estimate from synthetic demo rules. Not a quote or bill. "
    "Confirm the final charges with the hospital."
)
ESTIMATE_SOURCES = [
    "Demo base price table (CGHS-style, synthetic, not an official rate list)",
    "Hospital type and city tier multipliers (assumption)",
    "Room charge per night (assumption)",
]


@router.get("/procedures", response_model=list[str])
def list_procedures() -> list[str]:
    return sorted(PROCEDURES)


@router.post("/estimate", response_model=CostEstimateOut)
def estimate(body: CostEstimateIn) -> CostEstimateOut:
    if body.procedure not in PROCEDURES:
        raise HTTPException(status_code=400, detail="PROCEDURE_UNKNOWN")
    if body.hospital_type == "Clinic" and body.room == "icu":
        raise HTTPException(status_code=400, detail="ICU_NOT_AT_CLINIC")

    items = itemize(
        body.procedure,
        body.hospital_type,
        body.room,
        body.nights,
        body.city_tier,
        body.age_group,
        body.include_followups,
    )
    total = sum(amount for _, amount in items)

    # Range: total ke ±12%, 50 rupee steps mein round
    low = int(round(total * 0.88 / 50) * 50)
    high = int(round(total * 1.12 / 50) * 50)

    return CostEstimateOut(
        items=[CostItem(key=key, amount=amount) for key, amount in items],
        total=total,
        range_min=low,
        range_max=high,
        confidence="medium",
        sources=ESTIMATE_SOURCES,
        disclaimer=ESTIMATE_DISCLAIMER,
    )


@router.post("/predict", response_model=CostPredictOut)
def predict_cost(body: CostPredictIn) -> CostPredictOut:
    if body.procedure not in PROCEDURES:
        raise HTTPException(status_code=400, detail="PROCEDURE_UNKNOWN")

    try:
        result = svc.predict(
            {
                "procedure": body.procedure,
                "hospital_type": body.hospital_type,
                "room": body.room,
                "nights": body.nights,
                "city_tier": body.city_tier,
                "age_group": body.age_group,
            }
        )
    except svc.ModelNotReady:
        raise HTTPException(status_code=503, detail="MODEL_NOT_TRAINED")

    return CostPredictOut(**result, disclaimer=PREDICT_DISCLAIMER)