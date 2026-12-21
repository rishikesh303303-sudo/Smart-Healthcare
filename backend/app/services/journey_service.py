import json
import re
from pathlib import Path

from app.schemas.journey import JourneyIn
from app.services.assistant_service import ask_llm
from app.services.hospital_service import SPECIALTY_POOL

PROMPT_PATH = Path(__file__).resolve().parents[1] / "prompts" / "journey_prompt.txt"
STAGE_KEYS = ["consult", "tests", "specialist", "treatment", "recovery"]

DISCLAIMER = {
    "en": "Suggested journey only, not a diagnosis. Discuss it with a qualified doctor. Costs are indicative.",
    "hi": "यह केवल सुझाया गया रास्ता है, निदान नहीं। किसी योग्य डॉक्टर से इस पर चर्चा करें। लागत अनुमान है।",
}


def disclaimer(lang: str) -> str:
    return DISCLAIMER["hi" if lang == "hi" else "en"]


def build_prompt(lang: str, city: str, budget_max: int | None) -> str:
    template = PROMPT_PATH.read_text(encoding="utf-8")
    language = "Hindi (Devanagari script)" if lang == "hi" else "English"
    budget = f"{budget_max} rupees" if budget_max else "not given"
    return (
        template.replace("{LANGUAGE}", language)
        .replace("{CITY}", city)
        .replace("{BUDGET}", budget)
        .replace("{SPECIALTIES}", ", ".join(SPECIALTY_POOL))
    )


def _int(value, default: int = 0) -> int:
    try:
        return max(0, int(float(value)))
    except (TypeError, ValueError):
        return default


def parse_stages(raw: str) -> list[dict]:
    match = re.search(r"\{[\s\S]*\}", raw)
    if not match:
        raise ValueError("NO_JSON")

    data = json.loads(match.group(0))
    items = data.get("stages")
    if not isinstance(items, list) or not items:
        raise ValueError("NO_STAGES")

    stages: list[dict] = []
    for index, item in enumerate(items[:5]):
        if not isinstance(item, dict):
            continue

        low, high = _int(item.get("costMin")), _int(item.get("costMax"))
        if high < low:
            low, high = high, low

        specialty = item.get("specialty")
        tests = item.get("tests") or []

        stages.append(
            {
                "key": STAGE_KEYS[min(index, len(STAGE_KEYS) - 1)],
                "title": str(item.get("title", "")).strip()[:80] or f"Step {index + 1}",
                "timing": str(item.get("timing", "")).strip()[:60],
                "tests": [str(t).strip()[:80] for t in tests if str(t).strip()][:5],
                "specialty": specialty if specialty in SPECIALTY_POOL else "General Medicine",
                "cost_min": low,
                "cost_max": high,
                "note": str(item.get("note", "")).strip()[:200],
            }
        )

    if not stages:
        raise ValueError("NO_STAGES")
    return stages


async def generate_journey(body: JourneyIn) -> dict:
    system = build_prompt(body.language, body.city, body.budget_max)
    messages = [{"role": "user", "content": body.condition}]

    raw = await ask_llm(system, messages, max_tokens=2000)
    return {
        "stages": parse_stages(raw),
        "disclaimer": disclaimer(body.language),
        "red_flag": False,
    }