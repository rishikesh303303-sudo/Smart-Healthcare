from fastapi import APIRouter, File, HTTPException, Query, UploadFile

from app.services import gemini_vision_service as vision

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    language: str = Query("en", pattern="^(en|hi)$"),
) -> dict:
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="EMPTY_FILE")

    try:
        return await vision.analyze_report(raw, language)
    except ValueError as exc:
        code = str(exc)
        status = 413 if code == "FILE_TOO_LARGE" else 400 if code == "NOT_AN_IMAGE" else 502
        raise HTTPException(status_code=status, detail=code)
    except RuntimeError as exc:
        code = str(exc)
        raise HTTPException(status_code=503 if code == "NO_KEY" else 502, detail=code)