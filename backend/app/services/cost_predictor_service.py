from pathlib import Path

import joblib
import numpy as np
import pandas as pd

MODEL_PATH = Path(__file__).resolve().parents[1] / "ml" / "models" / "cost_models.joblib"

FACTOR_LABELS = {
    "procedure": "Procedure",
    "hospital_type": "Hospital type",
    "room": "Room category",
    "nights": "Length of stay",
    "city_tier": "City tier",
    "age_group": "Age group",
}

_bundle: dict | None = None


class ModelNotReady(Exception):
    pass


def _load() -> dict:
    global _bundle
    if _bundle is None:
        if not MODEL_PATH.exists():
            raise ModelNotReady()
        _bundle = joblib.load(MODEL_PATH)
    return _bundle


def _round50(value: float) -> int:
    return int(round(value / 50) * 50)


def predict(inputs: dict) -> dict:
    bundle = _load()
    X = pd.DataFrame([inputs])

    lo, mid, hi = (float(np.exp(bundle["models"][q].predict(X)[0])) for q in (0.1, 0.5, 0.9))
    low, expected, high = sorted([lo, mid, hi]) 

    ratio = high / low if low else 99
    confidence = "high" if ratio < 1.6 else "medium" if ratio < 2.2 else "low"

    return {
        "min": _round50(low),
        "expected": _round50(expected),
        "max": _round50(high),
        "confidence": confidence,
        "top_factors": [FACTOR_LABELS[f] for f, _ in bundle["importances"][:3]],
        "metrics": bundle["metrics"],
    }