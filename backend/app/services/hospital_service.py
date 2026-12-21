import json
import math
import re
from functools import lru_cache
from pathlib import Path

DATA_PATH = Path(__file__).resolve().parents[2] / "data" / "bhopal-hospitals.json"
USER_LOCATION = (23.2599, 77.4126)

IMAGES = [
    "https://images.pexels.com/photos/32941663/pexels-photo-32941663.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
    "https://images.pexels.com/photos/37186801/pexels-photo-37186801.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
    "https://images.pexels.com/photos/13300192/pexels-photo-13300192.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
    "https://images.pexels.com/photos/18587786/pexels-photo-18587786.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
]

SPECIALTY_POOL = [
    "Cardiology", "Neurology", "Orthopedics", "Oncology", "Pediatrics",
    "Gynecology", "General Medicine", "Surgery", "Dermatology", "Nephrology",
]
SERVICE_POOL = ["ICU", "Dialysis", "Maternity", "Surgery", "Diagnostics", "Pharmacy"]

GOVT_PATTERN = re.compile(
    r"govt|government|medical college|aiims|hamidia|district|civil", re.IGNORECASE
)

DESCRIPTION = (
    "Name and location are from OpenStreetMap. "
    "Cost, specialties, services and PM-JAY status are synthetic demo values."
)

# Assistant ke liye: symptom keywords se specialty ka andaza
TOPIC_HINTS = {
    "Cardiology": ["heart", "cardiac", "palpit", "दिल", "धड़कन"],
    "Neurology": ["headache", "head", "brain", "numb", "dizz", "सिर", "चक्कर"],
    "Orthopedics": ["back", "joint", "bone", "knee", "fracture", "कमर", "हड्डी", "घुटन"],
    "Pediatrics": ["child", "baby", "kid", "बच्चा", "बच्चे"],
    "Gynecology": ["pregnan", "period", "गर्भ"],
    "Nephrology": ["kidney", "urine", "किडनी", "पेशाब"],
    "Oncology": ["cancer", "tumor", "कैंसर"],
    "Dermatology": ["skin", "rash", "itch", "त्वचा", "खुजली"],
    "General Medicine": ["fever", "cough", "cold", "stomach", "बुखार", "खांसी", "पेट"],
}


def rand(seed: float, salt: float) -> float:
    # Frontend ke rand() jaisa hi: same seed par same value
    x = math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453
    return x - math.floor(x)


def js_round(x: float) -> int:
    # JavaScript Math.round jaisa (.5 hamesha upar)
    return math.floor(x + 0.5)


def distance_km(a: tuple[float, float], b: tuple[float, float]) -> float:
    def to_rad(deg: float) -> float:
        return deg * math.pi / 180

    r = 6371
    d_lat = to_rad(b[0] - a[0])
    d_lng = to_rad(b[1] - a[1])
    h = (
        math.sin(d_lat / 2) ** 2
        + math.cos(to_rad(a[0])) * math.cos(to_rad(b[0])) * math.sin(d_lng / 2) ** 2
    )
    return round(r * 2 * math.atan2(math.sqrt(h), math.sqrt(1 - h)), 1)


def build(index: int, item: dict) -> dict:
    seed = (item["osmId"] % 100000) + index
    coords = (item["lat"], item["lng"])

    is_govt = (
        "government" in (item.get("operatorType") or "").lower()
        or bool(GOVT_PATTERN.search(item["name"]))
    )
    if item.get("kind") == "clinic":
        facility_type = "Clinic"
    elif is_govt:
        facility_type = "Government Hospital"
    else:
        facility_type = "Private Hospital"

    spec_start = math.floor(rand(seed, 1) * len(SPECIALTY_POOL))
    svc_start = math.floor(rand(seed, 2) * len(SERVICE_POOL))

    return {
        "id": index + 1,
        "name": item["name"],
        "type": facility_type,
        "city": "Bhopal",
        "distance": distance_km(USER_LOCATION, coords),
        "specialties": [SPECIALTY_POOL[(spec_start + k) % len(SPECIALTY_POOL)] for k in range(3)],
        "more": 1 + math.floor(rand(seed, 4) * 5),
        "cost": 4000 + js_round((rand(seed, 3) * 14000) / 50) * 50,
        "pm_jay": rand(seed, 5) > 0.4,
        "services": [SERVICE_POOL[(svc_start + k) % len(SERVICE_POOL)] for k in range(3)],
        "image": IMAGES[index % len(IMAGES)],
        "coords": [coords[0], coords[1]],
        "description": DESCRIPTION,
    }


@lru_cache(maxsize=1)
def all_hospitals() -> list[dict]:
    raw = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    return [build(i, h) for i, h in enumerate(raw["hospitals"])]


def get_hospital(hospital_id: int) -> dict | None:
    return next((h for h in all_hospitals() if h["id"] == hospital_id), None)


def query(
    *,
    specialty: str | None = None,
    facility: str | None = None,
    max_distance: float | None = None,
    max_cost: int | None = None,
    services: list[str] | None = None,
    pmjay_only: bool = False,
    sort: str = "distance",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = []
    for h in all_hospitals():
        if specialty and specialty not in h["specialties"]:
            continue
        if facility and h["type"] != facility:
            continue
        if max_distance is not None and h["distance"] > max_distance:
            continue
        if max_cost is not None and h["cost"] > max_cost:
            continue
        if pmjay_only and not h["pm_jay"]:
            continue
        if services and not all(s in h["services"] for s in services):
            continue
        items.append(h)

    sort_keys = {
        "distance": lambda h: h["distance"],
        "cost": lambda h: h["cost"],
        "name": lambda h: h["name"],
    }
    items.sort(key=sort_keys[sort])

    start = (page - 1) * page_size
    return {
        "items": items[start : start + page_size],
        "total": len(items),
        "page": page,
        "page_size": page_size,
    }


def hospital_lines() -> str:
    return "\n".join(
        f"{h['id']} | {h['name']} | {h['type']} | {h['distance']} km | "
        f"PM-JAY {'yes' if h['pm_jay'] else 'no'} | {', '.join(h['specialties'])}"
        for h in all_hospitals()
    )


def compact_context(query: str, limit: int = 12) -> str:
    """Assistant ke liye chhota hospital context. Poori list nahi bhejte (token limit)."""
    q = query.lower()
    everything = all_hospitals()

    wanted = [
        spec
        for spec, hints in TOPIC_HINTS.items()
        if spec.lower() in q or any(h in q for h in hints)
    ]

    pool = everything
    if wanted:
        matched = [h for h in everything if any(s in h["specialties"] for s in wanted)]
        pool = matched or everything

    nearest = sorted(pool, key=lambda h: h["distance"])[:limit]
    header = (
        f"Dataset mein total {len(everything)} hospitals hain. "
        f"Neeche {len(nearest)} nearest relevant hain. Poori list ke liye Discover page."
    )
    lines = [
        f"{h['id']}|{h['name']}|{h['type']}|{h['distance']}km|"
        f"PMJAY {'yes' if h['pm_jay'] else 'no'}|{','.join(h['specialties'])}"
        for h in nearest
    ]
    return header + "\n" + "\n".join(lines)