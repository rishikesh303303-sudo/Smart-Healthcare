import uuid

from fastapi import Header, HTTPException


def current_profile_id(x_profile_id: str | None = Header(default=None)) -> str:
    if not x_profile_id:
        raise HTTPException(status_code=401, detail="PROFILE_ID_MISSING")
    try:
        uuid.UUID(x_profile_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="PROFILE_ID_INVALID")
    return x_profile_id