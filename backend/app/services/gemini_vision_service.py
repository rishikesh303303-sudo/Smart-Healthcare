import asyncio
import base64
import json
import logging
import re

import httpx

from app.core.config import settings
from app.services.image_prep import prepare_image

log = logging.getLogger("gemini")

API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

PROMPT = """You read a medical lab report image. Extract only what is clearly readable.

Return ONLY a JSON object with this shape:
{"tests":[{"name":"","value":"","unit":"","referenceRange":"","flag":"high|low|normal|unknown"}],
 "summary":["short sentence", "..."],
 "unclear":["anything you could not read clearly"]}

Rules:
- Copy values exactly as printed. Never guess. If a value is not clearly readable, set value to "unclear" and add it to "unclear".
- Use the H or L mark on the report for flag when present.
- Do not include patient name, account number, or ID numbers.
- Do not diagnose and do not prescribe medicines.
- summary: at most 4 short plain-language sentences, and say a doctor should review the results.
- Write summary and unclear in {LANG}.
"""


def _parse_json(text: str) -> dict:
    cleaned = re.sub(r"```(?:json)?", "", text).strip()
    match = re.search(r"\{[\s\S]*\}", cleaned)
    if not match:
        raise ValueError("BAD_JSON")
    return json.loads(match.group(0))


async def analyze_report(raw: bytes, language: str = "en") -> dict:
    if not settings.gemini_api_key:
        raise RuntimeError("NO_KEY")

    jpeg = prepare_image(raw)  # kisi bhi size ko chhota karta hai
    image_b64 = base64.b64encode(jpeg).decode()
    prompt = PROMPT.replace("{LANG}", "Hindi" if language == "hi" else "English")

    body = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {"inline_data": {"mime_type": "image/jpeg", "data": image_b64}},
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.1,
            "maxOutputTokens": 3000,
            "responseMimeType": "application/json",
        },
    }

    url = API_URL.format(model=settings.gemini_model)
    async with httpx.AsyncClient(timeout=120) as client:
        response = await client.post(url, params={"key": settings.gemini_api_key}, json=body)
        if response.status_code in (429, 503):
            await asyncio.sleep(3)  # ek baar retry
            response = await client.post(url, params={"key": settings.gemini_api_key}, json=body)

    if response.status_code >= 400:
        log.error("gemini error %s: %s", response.status_code, response.text[:500])
        raise RuntimeError(f"GEMINI_{response.status_code}")

    text = ""
    for candidate in response.json().get("candidates", []):
        for part in candidate.get("content", {}).get("parts", []):
            text += part.get("text", "")

    if not text.strip():
        raise ValueError("EMPTY_OUTPUT")

    return _parse_json(text)