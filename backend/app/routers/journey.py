import logging

from fastapi import APIRouter, HTTPException

from app.schemas.journey import JourneyIn, JourneyOut
from app.services import journey_service as svc
from app.services.assistant_service import emergency_reply, has_red_flag

log = logging.getLogger("journey")
router = APIRouter(prefix="/journey", tags=["journey"])


@router.post("/generate", response_model=JourneyOut)
async def generate(body: JourneyIn) -> JourneyOut:
    # Safety pehle: emergency lage to AI call nahi
    if has_red_flag(body.condition):
        return JourneyOut(
            stages=[],
            disclaimer=svc.disclaimer(body.language),
            red_flag=True,
            message=emergency_reply(body.language),
        )

    try:
        data = await svc.generate_journey(body)
    except RuntimeError as exc:
        if str(exc) == "NO_KEY":
            raise HTTPException(status_code=503, detail="NO_KEY")
        log.error("journey llm error: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc))
    except ValueError as exc:
        log.error("journey bad model output: %s", exc)
        raise HTTPException(status_code=502, detail="BAD_MODEL_OUTPUT")
    except Exception:
        log.exception("journey unexpected error")
        raise HTTPException(status_code=502, detail="UPSTREAM_ERROR")

    return JourneyOut(**data)