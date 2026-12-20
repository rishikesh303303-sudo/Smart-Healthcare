from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services import assistant_service as svc
from app.services import hospital_service as hospitals

router = APIRouter(prefix="/assistant", tags=["assistant"])

SPECIALTIES = [
    "Cardiology", "Neurology", "Orthopedics", "Oncology", "Pediatrics",
    "Gynecology", "General Medicine", "Surgery", "Dermatology", "Nephrology",
]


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

    system = svc.build_system_prompt(body.language, SPECIALTIES, hospitals.hospital_lines())
    messages = [{"role": t.role, "content": t.content} for t in body.history[-8:]]
    messages.append({"role": "user", "content": body.message})

    try:
        raw = await svc.ask_llm(system, messages)
    except RuntimeError:
        raise HTTPException(status_code=503, detail="NO_KEY")
    except Exception:
        raise HTTPException(status_code=502, detail="UPSTREAM_ERROR")

    out = svc.parse_model_output(raw, SPECIALTIES)
    return ChatOut(reply=out["reply"], specialties=out["specialties"], red_flag=False)