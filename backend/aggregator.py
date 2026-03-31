"""
aggregator.py – Combines outputs from 4 ML models into a unified health risk response.

Weights:
  Cardiovascular risk  → 40%
  Diabetes risk        → 35%
  Sleep disorder risk  → 25%

HAR (activity level) is used as a contextual modifier:
  - Sedentary activities (SITTING, STANDING, LAYING) → slight score penalty
  - Active activities (WALKING, WALKING_UPSTAIRS, WALKING_DOWNSTAIRS) → no penalty
"""

from __future__ import annotations
from typing import List, Optional


# ── Constants ────────────────────────────────────────────────────────────────

WEIGHTS = {
    "cardio":   0.40,
    "diabetes": 0.35,
    "sleep":    0.25,
}

SEDENTARY_ACTIVITIES = {"SITTING", "STANDING", "LAYING"}
ACTIVE_ACTIVITIES    = {"WALKING", "WALKING_UPSTAIRS", "WALKING_DOWNSTAIRS"}

ACTIVITY_DISPLAY = {
    "SITTING":             "Sitting",
    "STANDING":            "Standing",
    "LAYING":              "Laying",
    "WALKING":             "Walking",
    "WALKING_UPSTAIRS":    "Walking Upstairs",
    "WALKING_DOWNSTAIRS":  "Walking Downstairs",
}

RISK_THRESHOLDS = {"low": 70, "medium": 50}


# ── Core Function ────────────────────────────────────────────────────────────

def aggregate(
    cardio_prob: float,          # 0–100  probability of cardiovascular disease
    diabetes_prob: float,        # 0–100  probability of diabetes
    sleep_label: str,            # "None" | "Insomnia" | "Sleep Apnea"
    sleep_proba: dict,           # {"None": p, "Insomnia": p, "Sleep Apnea": p}
    activity: str,               # HAR activity label (uppercase)
    form_data: dict,             # raw form input for rule-based recommendations
    trend: str = "stable",       # "improving" | "stable" | "worsening"
) -> dict:
    """
    Returns a unified health-risk payload compatible with the frontend schema.
    """

    # Sleep risk = probability of having any disorder
    sleep_risk = 100 - sleep_proba.get("None", 50)

    # Weighted composite risk score (0–100, higher = more risk)
    composite_risk = (
        cardio_prob   * WEIGHTS["cardio"]  +
        diabetes_prob * WEIGHTS["diabetes"] +
        sleep_risk    * WEIGHTS["sleep"]
    )

    # Activity modifier: sedentary adds up to 5 pts to risk
    activity_upper = activity.upper()
    if activity_upper in SEDENTARY_ACTIVITIES:
        composite_risk = min(100, composite_risk + 5)

    health_score = max(0.0, min(100.0, 100.0 - composite_risk))

    # Risk level
    if health_score >= RISK_THRESHOLDS["low"]:
        risk_level = "low"
    elif health_score >= RISK_THRESHOLDS["medium"]:
        risk_level = "medium"
    else:
        risk_level = "high"

    # Disease list for frontend charts
    predicted_diseases = [
        {"name": "Cardiovascular Disease", "probability": round(cardio_prob, 1)},
        {"name": "Diabetes",               "probability": round(diabetes_prob, 1)},
        {"name": "Sleep Disorder",         "probability": round(sleep_risk, 1)},
    ]

    # Recommendations (rule-based on top of model outputs)
    recommendations = _build_recommendations(
        form_data, cardio_prob, diabetes_prob, sleep_label, activity_upper, risk_level
    )

    # Feature importance – derive from form values (weighted composite contribution)
    feature_importance = _build_feature_importance(form_data, cardio_prob, diabetes_prob, sleep_risk)

    # Overall model confidence (mean of individual confidences – proxy)
    confidence = _estimate_confidence(health_score, risk_level)

    return {
        "healthScore":        round(health_score, 1),
        "riskLevel":          risk_level,
        "trend":              trend,
        "predictedDiseases":  predicted_diseases,
        "activityLevel":      ACTIVITY_DISPLAY.get(activity_upper, activity),
        "recommendations":    recommendations,
        "confidence":         confidence,
        "featureImportance":  feature_importance,
        # extra detail fields
        "cardioProb":         round(cardio_prob, 1),
        "diabetesProb":       round(diabetes_prob, 1),
        "sleepDisorder":      sleep_label,
    }


# ── Helpers ──────────────────────────────────────────────────────────────────

def _build_recommendations(
    data: dict,
    cardio_prob: float,
    diabetes_prob: float,
    sleep_label: str,
    activity: str,
    risk_level: str,
) -> List[str]:
    recs: List[str] = []

    sleep_h = data.get("sleepHours", 7)
    exercise = data.get("exerciseDuration", 30)
    water = data.get("waterIntake", 6)
    stress = data.get("stressLevel", 5)
    smoking = data.get("smoking", False)
    alcohol = data.get("alcoholConsumption", 0)
    junk = data.get("junkFoodConsumption", 0)

    bmi = _bmi(data)

    # Cardio-specific
    if cardio_prob > 40:
        recs.append("High cardiovascular risk detected — consider a cholesterol and blood pressure check.")
    if smoking:
        recs.append("Quit smoking to significantly reduce cardiovascular and lung disease risk.")
    if alcohol > 14:
        recs.append("Reduce alcohol intake to below 14 units/week per health guidelines.")

    # Diabetes-specific
    if diabetes_prob > 35:
        recs.append("Elevated diabetes risk — consider a fasting blood glucose test.")
    if junk > 3:
        recs.append("Limit junk food to ≤3 days/week; focus on low-GI, fibre-rich foods.")
    if bmi and bmi > 27:
        recs.append(f"Your estimated BMI is {bmi:.1f}. Aim for a BMI between 18.5–25 through diet and exercise.")

    # Sleep-specific
    if sleep_label in ("Insomnia", "Sleep Apnea"):
        recs.append(f"{sleep_label} risk detected — maintain a consistent sleep schedule and consult a doctor if symptoms persist.")
    if sleep_h < 7:
        recs.append("Aim for 7–9 hours of sleep per night for optimal recovery and cognitive health.")
    if stress > 7:
        recs.append("High stress levels detected — try mindfulness, journaling, or speaking with a mental health professional.")

    # Activity
    if activity in SEDENTARY_ACTIVITIES:
        recs.append("Your current activity level is sedentary. Aim for at least 30 minutes of moderate exercise daily.")
    if exercise < 30:
        recs.append("Increase physical activity — 30+ minutes of moderate exercise daily lowers risk significantly.")

    # Water
    if water < 6:
        recs.append("Drink at least 6–8 glasses of water per day to support metabolism and kidney function.")

    # Generic positive
    if not recs:
        recs.append("Great work! Your health indicators look good — keep up your current lifestyle habits.")
    elif risk_level == "low":
        recs.append("Overall: your health score is good. Continue regular health checkups as a precaution.")

    return recs[:6]  # cap at 6 to keep UI clean


def _build_feature_importance(
    data: dict,
    cardio_prob: float,
    diabetes_prob: float,
    sleep_risk: float,
) -> List[dict]:
    """
    Derive apparent feature importance from form values + model risk probabilities.
    This is a heuristic for display purposes.
    """
    bmi = _bmi(data) or 22.0
    factors = {
        "Sleep Hours":         abs(data.get("sleepHours", 7) - 8) / 8,
        "Stress Level":        data.get("stressLevel", 5) / 10,
        "Exercise Duration":   max(0, 1 - data.get("exerciseDuration", 30) / 60),
        "BMI":                 max(0, (bmi - 22) / 20),
        "Smoking":             1.0 if data.get("smoking") else 0.0,
        "Alcohol":             min(1.0, data.get("alcoholConsumption", 0) / 20),
        "Junk Food":           data.get("junkFoodConsumption", 0) / 7,
        "Water Intake":        max(0, 1 - data.get("waterIntake", 6) / 8),
    }

    total = sum(factors.values()) or 1
    normalized = {k: v / total for k, v in factors.items()}
    sorted_fi = sorted(normalized.items(), key=lambda x: x[1], reverse=True)

    return [
        {"feature": f, "importance": round(imp, 4)}
        for f, imp in sorted_fi[:6]
    ]


def _bmi(data: dict) -> Optional[float]:
    w = data.get("weight")
    h = data.get("height")
    if w and h and h > 0:
        return w / ((h / 100) ** 2)
    return None


def _estimate_confidence(health_score: float, risk_level: str) -> float:
    """
    A proxy confidence value: high confidence at extremes, moderate in the middle.
    """
    distance_from_boundary = min(
        abs(health_score - 70),
        abs(health_score - 50),
    )
    base = 0.78
    conf = base + (distance_from_boundary / 100) * 0.20
    return round(min(conf, 0.97), 3)
