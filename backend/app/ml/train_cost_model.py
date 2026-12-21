import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from app.ml.cost_rules import AGE_MULT, HOSPITAL_MULT, PROCEDURES, ROOM_PER_NIGHT, true_cost

BACKEND_DIR = Path(__file__).resolve().parents[2]
MODEL_PATH = BACKEND_DIR / "app" / "ml" / "models" / "cost_models.joblib"
DATA_PATH = BACKEND_DIR / "data" / "synthetic" / "cost_training.csv"

FEATURES = ["procedure", "hospital_type", "room", "nights", "city_tier", "age_group"]
CAT = ["procedure", "hospital_type", "room", "age_group"]
NUM = ["nights", "city_tier"]
QUANTILES = (0.1, 0.5, 0.9)


def generate(n: int = 6000, seed: int = 42) -> pd.DataFrame:
    """Synthetic rows: rule formula + lognormal noise (asli hospital bill jaisa scatter)."""
    rng = np.random.default_rng(seed)
    procedures, hospitals = list(PROCEDURES), list(HOSPITAL_MULT)
    rooms, ages = list(ROOM_PER_NIGHT), list(AGE_MULT)

    rows = []
    for _ in range(n):
        proc = str(rng.choice(procedures))
        hosp = str(rng.choice(hospitals))
        room = str(rng.choice(rooms))
        if hosp == "Clinic" and room == "icu":
            room = "general"
        tier = int(rng.choice([1, 2, 3], p=[0.2, 0.5, 0.3]))
        age = str(rng.choice(ages))
        nights = max(0, int(round(rng.normal(PROCEDURES[proc]["nights"], 1.0))))
        cost = true_cost(proc, hosp, room, nights, tier, age) * rng.lognormal(0, 0.12)
        rows.append(
            {
                "procedure": proc,
                "hospital_type": hosp,
                "room": room,
                "nights": nights,
                "city_tier": tier,
                "age_group": age,
                "cost": round(float(cost)),
            }
        )
    return pd.DataFrame(rows)


def make_pipeline(alpha: float) -> Pipeline:
    pre = ColumnTransformer(
        [
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CAT),
            ("num", "passthrough", NUM),
        ]
    )
    model = GradientBoostingRegressor(
        loss="quantile",
        alpha=alpha,
        n_estimators=300,
        max_depth=3,
        learning_rate=0.05,
        subsample=0.8,
        random_state=42,
    )
    return Pipeline([("pre", pre), ("gbr", model)])


def _base_feature(name: str) -> str | None:
    for feat in CAT:
        if name.startswith(f"cat__{feat}_"):
            return feat
    for feat in NUM:
        if name == f"num__{feat}":
            return feat
    return None


def feature_importances(pipe: Pipeline) -> list[tuple[str, float]]:
    names = pipe.named_steps["pre"].get_feature_names_out()
    values = pipe.named_steps["gbr"].feature_importances_
    agg: dict[str, float] = {}
    for name, value in zip(names, values):
        feat = _base_feature(name)
        if feat:
            agg[feat] = agg.get(feat, 0.0) + float(value)
    return sorted(agg.items(), key=lambda kv: kv[1], reverse=True)


def main() -> None:
    df = generate()
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(DATA_PATH, index=False)

    X = df[FEATURES]
    y = np.log(df["cost"])  
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)

    models = {}
    for q in QUANTILES:
        pipe = make_pipeline(q)
        pipe.fit(X_tr, y_tr)
        models[q] = pipe

    actual = np.exp(y_te.values)
    mid = np.exp(models[0.5].predict(X_te))
    lo = np.exp(models[0.1].predict(X_te))
    hi = np.exp(models[0.9].predict(X_te))

    metrics = {
        "rows": int(len(df)),
        "maeRupees": round(float(mean_absolute_error(actual, mid))),
        "mapePercent": round(float(np.mean(np.abs(mid - actual) / actual) * 100), 1),
       
        "intervalCoveragePercent": round(float(np.mean((actual >= lo) & (actual <= hi)) * 100), 1),
    }

    importances = feature_importances(models[0.5])
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"models": models, "metrics": metrics, "importances": importances}, MODEL_PATH)

    print(json.dumps(metrics, indent=2))
    print("Top factors:", importances)
    print("Saved:", MODEL_PATH)


if __name__ == "__main__":
    main()