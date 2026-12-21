from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.crypto import decrypt_text
from app.core.deps import current_profile_id
from app.db.session import get_db
from app.models.profile import Profile
from app.schemas.profile import ConsentIn, ConsentOut, ProfileIn, ProfileOut
from app.services import profile_service as svc

router = APIRouter(prefix="/profile", tags=["profile"])


def to_out(profile: Profile, consents: dict[str, bool]) -> ProfileOut:
    notes = None
    if consents.get("health_profile") and profile.health_notes_encrypted:
        notes = decrypt_text(profile.health_notes_encrypted)
    return ProfileOut(
        id=profile.id,
        name=profile.name,
        age_group=profile.age_group,
        city=profile.city,
        language=profile.language,
        health_notes=notes,
        updated_at=profile.updated_at,
    )


@router.get("", response_model=ProfileOut)
def get_profile(
    profile_id: str = Depends(current_profile_id),
    db: Session = Depends(get_db),
) -> ProfileOut:
    profile = svc.get_or_create_profile(db, profile_id)
    return to_out(profile, svc.latest_consents(db, profile_id))


@router.put("", response_model=ProfileOut)
def put_profile(
    body: ProfileIn,
    profile_id: str = Depends(current_profile_id),
    db: Session = Depends(get_db),
) -> ProfileOut:
    profile = svc.get_or_create_profile(db, profile_id)
    try:
        profile = svc.update_profile(db, profile, body)
    except svc.ConsentRequired:
        raise HTTPException(status_code=403, detail="CONSENT_REQUIRED")
    return to_out(profile, svc.latest_consents(db, profile_id))


@router.get("/consent", response_model=list[ConsentOut])
def list_consent(
    profile_id: str = Depends(current_profile_id),
    db: Session = Depends(get_db),
) -> list[ConsentOut]:
    svc.get_or_create_profile(db, profile_id)
    state = svc.latest_consents(db, profile_id)
    return [ConsentOut(purpose=p, granted=g) for p, g in state.items()]


@router.post("/consent", response_model=ConsentOut, status_code=201)
def add_consent(
    body: ConsentIn,
    profile_id: str = Depends(current_profile_id),
    db: Session = Depends(get_db),
) -> ConsentOut:
    svc.get_or_create_profile(db, profile_id)
    row = svc.record_consent(db, profile_id, body.purpose, body.granted)
    return ConsentOut(purpose=row.purpose, granted=row.granted, recorded_at=row.recorded_at)