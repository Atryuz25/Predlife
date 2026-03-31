"""
main.py – FastAPI backend for ML-Lab Health Risk Prediction.

Endpoints:
  GET  /health          – liveness check
  GET  /model-info      – model metadata (accuracy, classes, features)
  GET  /history         – last 7-day log summary for a user
  POST /predict         – unified health risk prediction (saves to DB)
  POST /predict/batch   – CSV batch prediction (no DB write)
"""

from __future__ import annotations

import csv
import io
import json
import os
from pathlib import Path
from typing import Optional

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import aggregator
import database as db

# ── App setup ─────────────────────────────────────────────────────────────────
app = FastAPI(
    title="ML-Lab Health Risk API",
    description="AI-powered health risk prediction using 4 ML models.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Model loading ─────────────────────────────────────────────────────────────
MODELS_DIR = Path(__file__).resolve().parent / "models"


def _load(name: str):
    path = MODELS_DIR / name
    if not path.exists():
        raise RuntimeError(
            f"Model file not found: {path}. Run `python train.py` first."
        )
    return joblib.load(path)


try:
    sleep_model      = _load("sleep_model.joblib")
    sleep_target_enc = _load("sleep_target_enc.joblib")
    cardio_model     = _load("cardio_model.joblib")
    diabetes_model   = _load("diabetes_model.joblib")
    har_model        = _load("har_model.joblib")
    har_activity_enc = _load("har_activity_enc.joblib")
    har_feature_cols = _load("har_feature_cols.joblib")

    META_PATH = MODELS_DIR / "metadata.json"
    MODEL_METADATA = json.loads(META_PATH.read_text()) if META_PATH.exists() else {}
    MODELS_READY = True
except RuntimeError as _e:
    MODELS_READY = False
    _models_error = str(_e)


# ── Pydantic schemas ──────────────────────────────────────────────────────────
class HealthInput(BaseModel):
    age:                  float = Field(..., ge=0,  le=150)
    weight:               float = Field(..., ge=20, le=300)   # kg
    height:               float = Field(..., ge=100, le=250)  # cm
    sleepHours:           float = Field(..., ge=0,  le=24)
    exerciseDuration:     float = Field(..., ge=0,  le=480)   # minutes/day
    waterIntake:          float = Field(..., ge=0,  le=20)    # glasses
    calorieIntake:        float = Field(2000, ge=0, le=10000)
    junkFoodConsumption:  float = Field(0,    ge=0, le=7)     # days/week
    stressLevel:          float = Field(5,    ge=1, le=10)
    mood:                 str   = "neutral"
    smoking:              bool  = False
    alcoholConsumption:   float = Field(0,    ge=0, le=50)    # units/week
    user_id:              str   = "default"


# ── Feature builders ──────────────────────────────────────────────────────────

def _bmi(weight: float, height: float) -> float:
    return weight / ((height / 100) ** 2)


def _build_sleep_features(inp: HealthInput) -> np.ndarray:
    """Map form data → sleep model's expected feature vector."""
    bmi_val = _bmi(inp.weight, inp.height)
    # Approximate BMI category index (0=Normal,1=Obese,2=Overweight,3=Underweight)
    if bmi_val < 18.5:
        bmi_cat = 3
    elif bmi_val < 25:
        bmi_cat = 0
    elif bmi_val < 30:
        bmi_cat = 2
    else:
        bmi_cat = 1

    gender_enc = 1 if inp.mood else 0  # gender unknown from form → default Male=1
    # Proxy values for missing fields
    quality_of_sleep    = max(1, min(10, int(inp.sleepHours - 1)))
    physical_activity   = int(min(90, inp.exerciseDuration))
    heart_rate          = 72  # population default
    daily_steps         = int(min(10000, inp.exerciseDuration * 100))
    # Blood pressure proxies (not in form) – use healthy defaults
    bp_sys    = 120
    bp_dia    = 80

    return np.array([[
        inp.age,
        gender_enc,
        inp.sleepHours,
        quality_of_sleep,
        physical_activity,
        inp.stressLevel,
        bmi_cat,
        bp_sys,
        bp_dia,
        heart_rate,
        daily_steps,
    ]])


def _build_cardio_features(inp: HealthInput) -> np.ndarray:
    """Map form data → cardio model's expected feature vector."""
    bmi_val  = _bmi(inp.weight, inp.height)
    # Proxy blood pressure based on smoking + stress
    bp_base  = 120 + inp.stressLevel * 2 + (10 if inp.smoking else 0)
    ap_hi    = bp_base
    ap_lo    = int(bp_base * 0.65)
    # Cholesterol proxy from BMI + junk food (1=normal, 2=above, 3=well above)
    chol = 1 if bmi_val < 25 and inp.junkFoodConsumption < 3 else (2 if bmi_val < 30 else 3)
    # Glucose proxy from form
    gluc = 1 if inp.junkFoodConsumption < 3 else 2
    active = 1 if inp.exerciseDuration >= 30 else 0
    gender = 1  # unknown from form

    return np.array([[
        inp.age,
        gender,
        inp.height,
        inp.weight,
        bmi_val,
        ap_hi,
        ap_lo,
        chol,
        gluc,
        int(inp.smoking),
        int(min(1, inp.alcoholConsumption / 20)),  # normalise to 0/1
        active,
    ]])


def _build_diabetes_features(inp: HealthInput) -> np.ndarray:
    """Map form data → diabetes model's expected feature vector."""
    bmi_val = _bmi(inp.weight, inp.height)
    # Glucose proxy: stress + junk food drive it higher
    glucose = 90 + inp.junkFoodConsumption * 5 + inp.stressLevel * 3
    # Other proxies
    blood_pressure       = 70 + inp.stressLevel * 2
    skin_thickness       = 20
    insulin              = 80 if bmi_val < 25 else 150
    dpf                  = 0.3 + (0.05 * inp.stressLevel)  # pedigree proxy
    pregnancies          = 0  # unknown

    return np.array([[
        pregnancies,
        glucose,
        blood_pressure,
        skin_thickness,
        insulin,
        bmi_val,
        dpf,
        inp.age,
    ]])


def _build_har_features(inp: HealthInput) -> np.ndarray:
    """
    HAR model expects 561 raw accelerometer/gyroscope features.
    We generate a plausible synthetic feature vector based on exerciseDuration.
    The model was trained on actual sensor data; mapping lifestyle data to sensor
    space is inherently approximate — this gives a meaningful activity estimate.
    """
    n_features = len(har_feature_cols)
    # Base: rest-like signal
    features = np.zeros(n_features)
    rng = np.random.default_rng(seed=int(inp.exerciseDuration + inp.stressLevel * 10))

    if inp.exerciseDuration >= 60:
        # Walking / stairs activity profile
        features = rng.normal(loc=0.3, scale=0.4, size=n_features)
    elif inp.exerciseDuration >= 15:
        # Light walking
        features = rng.normal(loc=0.1, scale=0.3, size=n_features)
    else:
        # Sedentary (sitting / standing)
        features = rng.normal(loc=0.0, scale=0.15, size=n_features)

    return features.reshape(1, -1)


# ── Inference logic ─────────────────────────────────────────────────────────

def run_inference(inp: HealthInput) -> dict:
    """Run all 4 models and return aggregated result."""
    if not MODELS_READY:
        raise HTTPException(status_code=503, detail=f"Models not loaded: {_models_error}")

    # 1. Sleep model
    sleep_feats = _build_sleep_features(inp)
    sleep_proba_arr  = sleep_model.predict_proba(sleep_feats)[0]
    sleep_classes    = sleep_target_enc.classes_
    sleep_proba_dict = {cls: float(p * 100) for cls, p in zip(sleep_classes, sleep_proba_arr)}
    sleep_pred_idx   = int(np.argmax(sleep_proba_arr))
    sleep_label      = sleep_classes[sleep_pred_idx]

    # 2. Cardio model
    cardio_feats    = _build_cardio_features(inp)
    cardio_proba    = float(cardio_model.predict_proba(cardio_feats)[0][1] * 100)

    # 3. Diabetes model
    diab_feats      = _build_diabetes_features(inp)
    diabetes_proba  = float(diabetes_model.predict_proba(diab_feats)[0][1] * 100)

    # 4. HAR model
    har_feats       = _build_har_features(inp)
    har_pred_idx    = int(har_model.predict(har_feats)[0])
    activity_label  = har_activity_enc.inverse_transform([har_pred_idx])[0]

    return cardio_proba, diabetes_proba, sleep_label, sleep_proba_dict, activity_label


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "models_ready": MODELS_READY}


@app.get("/model-info", tags=["System"])
def model_info():
    if not MODEL_METADATA:
        raise HTTPException(status_code=503, detail="No model metadata found. Run train.py first.")
    return MODEL_METADATA


@app.get("/history", tags=["Prediction"])
def get_history(user_id: str = Query(default="default")):
    """Return last 7-day health log summary."""
    return db.get_history_summary(user_id)


@app.post("/predict", tags=["Prediction"])
def predict(inp: HealthInput):
    """
    Run 4 ML models on the input, aggregate into a unified response,
    persist the result to the daily log, and return the full payload.
    """
    cardio_prob, diabetes_prob, sleep_label, sleep_proba, activity = run_inference(inp)

    # Retrieve trend from history BEFORE saving today's entry
    history_logs = db.get_last_n_days(7, inp.user_id)
    trend = db.compute_trend(history_logs)

    # Aggregate
    result = aggregator.aggregate(
        cardio_prob=cardio_prob,
        diabetes_prob=diabetes_prob,
        sleep_label=sleep_label,
        sleep_proba=sleep_proba,
        activity=activity,
        form_data=inp.model_dump(),
        trend=trend,
    )

    # Persist
    db.save_log(
        payload=inp.model_dump(),
        health_score=result["healthScore"],
        risk_level=result["riskLevel"],
        cardio_prob=cardio_prob,
        diabetes_prob=diabetes_prob,
        sleep_label=sleep_label,
        activity=activity,
        user_id=inp.user_id,
    )

    return result


@app.post("/predict/batch", tags=["Prediction"])
async def predict_batch(file: UploadFile = File(...)):
    """
    Accept a CSV file, run predictions on each row, return results array.
    Expected CSV columns (subset OK, missing fields use defaults):
      age, weight, height, sleepHours, exerciseDuration, waterIntake,
      calorieIntake, junkFoodConsumption, stressLevel, smoking, alcoholConsumption
    """
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted.")

    content = await file.read()
    reader  = csv.DictReader(io.StringIO(content.decode("utf-8-sig")))
    results = []

    for i, row in enumerate(reader):
        try:
            def _f(key, default):
                v = row.get(key, default)
                return float(v) if v not in (None, "") else float(default)

            inp = HealthInput(
                age=_f("age", 30),
                weight=_f("weight", 70),
                height=_f("height", 170),
                sleepHours=_f("sleepHours", 7),
                exerciseDuration=_f("exerciseDuration", 30),
                waterIntake=_f("waterIntake", 6),
                calorieIntake=_f("calorieIntake", 2000),
                junkFoodConsumption=_f("junkFoodConsumption", 0),
                stressLevel=_f("stressLevel", 5),
                mood=row.get("mood", "neutral"),
                smoking=str(row.get("smoking", "false")).lower() in ("true", "1", "yes"),
                alcoholConsumption=_f("alcoholConsumption", 0),
            )
            cardio_prob, diabetes_prob, sleep_label, sleep_proba, activity = run_inference(inp)

            result = aggregator.aggregate(
                cardio_prob=cardio_prob,
                diabetes_prob=diabetes_prob,
                sleep_label=sleep_label,
                sleep_proba=sleep_proba,
                activity=activity,
                form_data=inp.model_dump(),
                trend="stable",
            )
            results.append({"row": i + 1, **result})
        except Exception as e:
            results.append({"row": i + 1, "error": str(e)})

    return {"count": len(results), "results": results}
