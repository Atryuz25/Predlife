"""
train.py – Train 4 ML models from local CSV datasets and save to backend/models/.

Datasets expected at (relative to ML-lab root, one level above backend/):
  ../sleep/Sleep_health_and_lifestyle_dataset.csv
  ../cardio/cardio_train.csv
  ../diab/diabetes.csv
  ../HAR/train.csv  (+ test.csv for evaluation)
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
from sklearn.pipeline import Pipeline

# ── Paths ──────────────────────────────────────────────────────────────────
ROOT = Path(__file__).resolve().parent.parent          # ML-lab/
MODELS_DIR = Path(__file__).resolve().parent / "models"
MODELS_DIR.mkdir(exist_ok=True)

# ── 1. Sleep Health & Lifestyle → Sleep Disorder ───────────────────────────
def train_sleep_model():
    print("\n[1/4] Training Sleep Disorder model...")
    df = pd.read_csv(ROOT / "sleep" / "Sleep_health_and_lifestyle_dataset.csv")

    # Clean BMI Category column
    df["BMI Category"] = df["BMI Category"].str.replace("Normal Weight", "Normal")

    # Map Sleep Disorder: fill NaN with "None"
    df["Sleep Disorder"] = df["Sleep Disorder"].fillna("None")

    # Parse Blood Pressure → systolic / diastolic
    df[["bp_sys", "bp_dia"]] = df["Blood Pressure"].str.split("/", expand=True).astype(float)

    # Encode categoricals
    gender_enc = LabelEncoder().fit(["Male", "Female"])
    bmi_enc = LabelEncoder().fit(["Underweight", "Normal", "Overweight", "Obese"])
    target_enc = LabelEncoder().fit(["None", "Insomnia", "Sleep Apnea"])

    df["gender_enc"] = gender_enc.transform(df["Gender"])
    df["bmi_enc"] = bmi_enc.transform(df["BMI Category"])
    df["target"] = target_enc.transform(df["Sleep Disorder"])

    feature_cols = [
        "Age", "gender_enc", "Sleep Duration", "Quality of Sleep",
        "Physical Activity Level", "Stress Level", "bmi_enc",
        "bp_sys", "bp_dia", "Heart Rate", "Daily Steps"
    ]

    X = df[feature_cols].values
    y = df["target"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    clf = Pipeline([
        ("scaler", StandardScaler()),
        ("rf", RandomForestClassifier(n_estimators=200, random_state=42, class_weight="balanced"))
    ])
    clf.fit(X_train, y_train)
    acc = accuracy_score(y_test, clf.predict(X_test))
    print(f"  Accuracy: {acc:.4f}")
    print(classification_report(y_test, clf.predict(X_test), target_names=target_enc.classes_))

    joblib.dump(clf, MODELS_DIR / "sleep_model.joblib")
    joblib.dump(target_enc, MODELS_DIR / "sleep_target_enc.joblib")

    # Feature importances
    importances = clf.named_steps["rf"].feature_importances_
    fi = sorted(zip(feature_cols, importances), key=lambda x: x[1], reverse=True)

    return {
        "model": "sleep",
        "accuracy": round(acc, 4),
        "classes": target_enc.classes_.tolist(),
        "features": feature_cols,
        "feature_importance": [{"feature": f, "importance": round(float(i), 4)} for f, i in fi[:6]]
    }


# ── 2. Cardiovascular Disease ──────────────────────────────────────────────
def train_cardio_model():
    print("\n[2/4] Training Cardiovascular Disease model...")
    df = pd.read_csv(ROOT / "cardio" / "cardio_train.csv", sep=";")

    # age is in days → convert to years
    df["age_years"] = (df["age"] / 365.25).astype(int)

    # height in cm, weight in kg  → BMI
    df["bmi"] = df["weight"] / ((df["height"] / 100) ** 2)

    feature_cols = [
        "age_years", "gender", "height", "weight", "bmi",
        "ap_hi", "ap_lo", "cholesterol", "gluc",
        "smoke", "alco", "active"
    ]

    X = df[feature_cols].values
    y = df["cardio"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    clf = Pipeline([
        ("scaler", StandardScaler()),
        ("gb", GradientBoostingClassifier(n_estimators=200, max_depth=5, learning_rate=0.1, random_state=42))
    ])
    clf.fit(X_train, y_train)
    acc = accuracy_score(y_test, clf.predict(X_test))
    print(f"  Accuracy: {acc:.4f}")
    print(classification_report(y_test, clf.predict(X_test)))

    joblib.dump(clf, MODELS_DIR / "cardio_model.joblib")

    importances = clf.named_steps["gb"].feature_importances_
    fi = sorted(zip(feature_cols, importances), key=lambda x: x[1], reverse=True)

    return {
        "model": "cardio",
        "accuracy": round(acc, 4),
        "classes": ["No Disease", "Disease"],
        "features": feature_cols,
        "feature_importance": [{"feature": f, "importance": round(float(i), 4)} for f, i in fi[:6]]
    }


# ── 3. Diabetes (Pima Indians) ─────────────────────────────────────────────
def train_diabetes_model():
    print("\n[3/4] Training Diabetes model...")
    df = pd.read_csv(ROOT / "diab" / "diabetes.csv")

    # Replace 0s that can't be 0 with median (physiological impossibility)
    for col in ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]:
        df[col] = df[col].replace(0, np.nan)
        df[col] = df[col].fillna(df[col].median())

    feature_cols = [
        "Pregnancies", "Glucose", "BloodPressure", "SkinThickness",
        "Insulin", "BMI", "DiabetesPedigreeFunction", "Age"
    ]

    X = df[feature_cols].values
    y = df["Outcome"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    clf = Pipeline([
        ("scaler", StandardScaler()),
        ("rf", RandomForestClassifier(n_estimators=200, random_state=42, class_weight="balanced"))
    ])
    clf.fit(X_train, y_train)
    acc = accuracy_score(y_test, clf.predict(X_test))
    print(f"  Accuracy: {acc:.4f}")
    print(classification_report(y_test, clf.predict(X_test)))

    joblib.dump(clf, MODELS_DIR / "diabetes_model.joblib")

    importances = clf.named_steps["rf"].feature_importances_
    fi = sorted(zip(feature_cols, importances), key=lambda x: x[1], reverse=True)

    return {
        "model": "diabetes",
        "accuracy": round(acc, 4),
        "classes": ["No Diabetes", "Diabetes"],
        "features": feature_cols,
        "feature_importance": [{"feature": f, "importance": round(float(i), 4)} for f, i in fi[:6]]
    }


# ── 4. Human Activity Recognition ─────────────────────────────────────────
def train_har_model():
    print("\n[4/4] Training Human Activity Recognition model...")
    train_df = pd.read_csv(ROOT / "HAR" / "train.csv")
    test_df  = pd.read_csv(ROOT / "HAR" / "test.csv")

    # All columns except subject and Activity are sensor features
    drop_cols = ["subject", "Activity"]
    X_train = train_df.drop(columns=drop_cols).values
    X_test  = test_df.drop(columns=drop_cols).values

    activity_enc = LabelEncoder()
    y_train = activity_enc.fit_transform(train_df["Activity"])
    y_test  = activity_enc.transform(test_df["Activity"])

    clf = Pipeline([
        ("scaler", StandardScaler()),
        ("rf", RandomForestClassifier(n_estimators=150, random_state=42, n_jobs=-1))
    ])
    clf.fit(X_train, y_train)
    acc = accuracy_score(y_test, clf.predict(X_test))
    print(f"  Accuracy: {acc:.4f}")
    print(classification_report(y_test, clf.predict(X_test), target_names=activity_enc.classes_))

    joblib.dump(clf, MODELS_DIR / "har_model.joblib")
    joblib.dump(activity_enc, MODELS_DIR / "har_activity_enc.joblib")

    # Store the feature column names (needed at inference time)
    feature_cols = [c for c in train_df.columns if c not in drop_cols]
    joblib.dump(feature_cols, MODELS_DIR / "har_feature_cols.joblib")

    importances = clf.named_steps["rf"].feature_importances_
    # top features by name
    fi = sorted(zip(feature_cols, importances), key=lambda x: x[1], reverse=True)

    return {
        "model": "har",
        "accuracy": round(acc, 4),
        "classes": activity_enc.classes_.tolist(),
        "features": f"{len(feature_cols)} sensor features",
        "feature_importance": [{"feature": f, "importance": round(float(i), 4)} for f, i in fi[:6]]
    }


# ── Main ───────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 60)
    print("  ML-Lab Model Training Pipeline")
    print("=" * 60)

    metadata = {}

    for fn in [train_sleep_model, train_cardio_model, train_diabetes_model, train_har_model]:
        try:
            info = fn()
            metadata[info["model"]] = info
            print(f"  ✓ {info['model']} model saved  (acc={info['accuracy']})")
        except Exception as e:
            print(f"  ✗ {fn.__name__} failed: {e}")
            raise

    meta_path = MODELS_DIR / "metadata.json"
    with open(meta_path, "w") as f:
        json.dump(metadata, f, indent=2)

    print("\n" + "=" * 60)
    print(f"  All models saved to {MODELS_DIR}")
    print(f"  Metadata written to {meta_path}")
    print("=" * 60)
