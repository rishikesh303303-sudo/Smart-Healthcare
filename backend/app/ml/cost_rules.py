# Demo rule base (synthetic). Real CGHS rates aane par yahin values badlo.
PROCEDURES = {
    "Appendectomy": {"base": 45000, "nights": 3},
    "Hernia repair": {"base": 40000, "nights": 2},
    "Cataract surgery": {"base": 25000, "nights": 1},
    "Normal delivery": {"base": 30000, "nights": 2},
    "C-section": {"base": 55000, "nights": 4},
    "Angioplasty": {"base": 120000, "nights": 3},
    "Knee replacement": {"base": 150000, "nights": 5},
    "Dengue treatment": {"base": 35000, "nights": 4},
}

HOSPITAL_MULT = {
    "Government Hospital": 0.7,
    "Private Hospital": 1.25,
    "Clinic": 0.45,
    "Diagnostic Center": 0.5,
}

ROOM_PER_NIGHT = {"general": 1500, "semi_private": 3000, "private": 5000, "icu": 12000}

TIER_MULT = {1: 1.15, 2: 1.0, 3: 0.85}

AGE_MULT = {"Under 18": 0.95, "18-40": 1.0, "41-60": 1.05, "60+": 1.12}

# Procedure ke andar kitna hissa kis item ka hai (total 1.0)
SHARES = {"consultation": 0.08, "diagnostics": 0.22, "procedure": 0.55, "medicines": 0.15}


def true_cost(
    procedure: str,
    hospital_type: str,
    room: str,
    nights: int,
    city_tier: int,
    age_group: str,
) -> int:
    """ML training ka target. Isko mat badalna, warna model retrain karna padega."""
    h = HOSPITAL_MULT[hospital_type]
    procedure_part = PROCEDURES[procedure]["base"] * h * TIER_MULT[city_tier] * AGE_MULT[age_group]
    stay_part = nights * ROOM_PER_NIGHT[room] * h
    return round(procedure_part + stay_part)


def itemize(
    procedure: str,
    hospital_type: str,
    room: str,
    nights: int,
    city_tier: int,
    age_group: str,
    include_followups: bool = False,
) -> list[tuple[str, int]]:
    """Rule-based breakdown. Total, true_cost ke barabar hota hai (rounding ka chhota fark)."""
    h = HOSPITAL_MULT[hospital_type]
    procedure_part = PROCEDURES[procedure]["base"] * h * TIER_MULT[city_tier] * AGE_MULT[age_group]

    items = [(key, round(procedure_part * share)) for key, share in SHARES.items()]
    items.append(("room", round(nights * ROOM_PER_NIGHT[room] * h)))

    if include_followups:
        # 2 follow-up visits, consultation jaisa chhota charge
        items.append(("followups", round(2 * 600 * h * TIER_MULT[city_tier])))
    return items