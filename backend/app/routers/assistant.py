import logging
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services import assistant_service as svc
from app.services import hospital_service as hospitals

log = logging.getLogger("assistant")
router = APIRouter(prefix="/assistant", tags=["assistant"])

SPECIALTIES = [
    "Cardiology", "Neurology", "Orthopedics", "Oncology", "Pediatrics",
    "Gynecology", "General Medicine", "Surgery", "Dermatology", "Nephrology",
]

MAX_HISTORY = 4
MAX_HISTORY_CHARS = 400
MAX_TOKENS = 800


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    language: Literal["en", "hi"] = "en"
    history: list[Turn] = Field(default_factory=list)


class ChatOut(BaseModel):
    reply: str
    specialties: list[str]
    red_flag: bool


@router.post("/chat", response_model=ChatOut)
async def chat(body: ChatIn) -> ChatOut:
    if svc.has_red_flag(body.message):
        return ChatOut(
            reply=svc.emergency_reply(body.language),
            specialties=[],
            red_flag=True,
        )

    context = hospitals.compact_context(body.message)
    system = svc.build_system_prompt(body.language, SPECIALTIES, context)

    # Sirf chhota history: pehla assistant message hata do, aur text kaat do
    history = [
        {"role": t.role, "content": t.content[:MAX_HISTORY_CHARS]}
        for t in body.history[-MAX_HISTORY:]
    ]
    while history and history[0]["role"] == "assistant":
        history.pop(0)
    messages = history + [{"role": "user", "content": body.message}]

    try:
        raw = await svc.ask_llm(system, messages, max_tokens=MAX_TOKENS)
    except RuntimeError as exc:
        if str(exc) == "NO_KEY":
            raise HTTPException(status_code=503, detail="NO_KEY")
        log.error("assistant llm error: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc))
    except Exception:
        log.exception("assistant unexpected error")
        raise HTTPException(status_code=502, detail="UPSTREAM_ERROR")

    out = svc.parse_model_output(raw, SPECIALTIES)
    return ChatOut(reply=out["reply"], specialties=out["specialties"], red_flag=False)