import json
import re
from pathlib import Path

import httpx

from app.core.config import settings

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
PROMPT_PATH = Path(__file__).resolve().parent.parent / "prompts" / "system_prompt.txt"

RED_FLAG_KEYS = [
    "chest pain", "chest", "breathing", "can't breathe", "cannot breathe",
    "unconscious", "fainted", "heavy bleeding", "stroke", "seizure", "suicide",
    "सीने में दर्द", "सांस", "बेहोश", "तेज खून", "दौरा", "लकवा",
]


def has_red_flag(text: str) -> bool:
    lower = text.lower()
    return any(key in lower for key in RED_FLAG_KEYS)


def emergency_reply(lang: str) -> str:
    if lang == "hi":
        return "यह इमरजेंसी हो सकती है। कृपया अभी 112 पर कॉल करें, या नज़दीकी इमरजेंसी विभाग जाएं। ऑनलाइन जवाब का इंतज़ार न करें।"
    return "This may be an emergency. Please call 112 now, or go to the nearest emergency department. Do not wait for an online answer."


def build_system_prompt(lang: str, specialties: list[str], hospital_lines: str) -> str:
    template = PROMPT_PATH.read_text(encoding="utf-8")
    language = "Hindi (Devanagari script)" if lang == "hi" else "English"
    return (
        template.replace("{LANGUAGE}", language)
        .replace("{SPECIALTIES}", ", ".join(specialties))
        .replace("{HOSPITALS}", hospital_lines)
    )


def parse_model_output(raw: str, allowed: list[str]) -> dict:
    match = re.search(r"\{[\s\S]*\}", raw)
    if match:
        try:
            data = json.loads(match.group(0))
            reply = str(data.get("reply", "")).strip()
            specs = [s for s in data.get("specialties", []) if s in allowed][:3]
            if reply:
                return {"reply": reply, "specialties": specs}
        except (json.JSONDecodeError, AttributeError, TypeError):
            pass
    return {"reply": raw.strip(), "specialties": []}


async def ask_llm(system: str, messages: list[dict]) -> str:
    if not settings.groq_api_key:
        raise RuntimeError("NO_KEY")

    # Groq OpenAI jaisa format leta hai: system ek message ke roop mein jaata hai
    payload_messages = [{"role": "system", "content": system}, *messages]

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            GROQ_URL,
            headers={
                "Authorization": f"Bearer {settings.groq_api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": settings.groq_model,
                "messages": payload_messages,
                "max_tokens": 700,
                "temperature": 0.3,
                "response_format": {"type": "json_object"},
            },
        )

    response.raise_for_status()
    choices = response.json().get("choices", [])
    if not choices:
        return ""
    return choices[0].get("message", {}).get("content", "") or ""