from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.crypto import encrypt_text
from app.models.consent import ConsentLog
from app.models.profile import Profile
from app.schemas.profile import ProfileIn


class ConsentRequired(Exception):
    """health_notes sirf health_profile consent hone par save hote hain."""


def get_or_create_profile(db: Session, profile_id: str) -> Profile:
    profile = db.get(Profile, profile_id)
    if profile is None:
        profile = Profile(
            id=profile_id, name="", age_group="18-40", city="Bhopal", language="en"
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def latest_consents(db: Session, profile_id: str) -> dict[str, bool]:
    rows = db.scalars(
        select(ConsentLog)
        .where(ConsentLog.profile_id == profile_id)
        .order_by(ConsentLog.id)
    ).all()
    state: dict[str, bool] = {}
    for row in rows: 
        state[row.purpose] = row.granted
    return state


def record_consent(db: Session, profile_id: str, purpose: str, granted: bool) -> ConsentLog:
    row = ConsentLog(
        profile_id=profile_id,
        purpose=purpose,
        granted=granted,
        recorded_at=datetime.now(timezone.utc),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def update_profile(db: Session, profile: Profile, data: ProfileIn) -> Profile:
    profile.name = data.name.strip()
    profile.age_group = data.age_group
    profile.city = data.city.strip() or "Bhopal"
    profile.language = data.language

    if data.health_notes is not None:
        text = data.health_notes.strip()
        if text:
            if not latest_consents(db, profile.id).get("health_profile"):
                raise ConsentRequired()
            profile.health_notes_encrypted = encrypt_text(text)
        else:
            profile.health_notes_encrypted = None

    db.commit()
    db.refresh(profile)
    return profile