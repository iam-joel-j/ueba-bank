# ============================================================
# BankGuard AI — ML Service (Python + FastAPI)
# File: ml-service/main.py
# ============================================================

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import pickle
import os
import uvicorn
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("bankguard-ml")

app = FastAPI(title="BankGuard ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── REQUEST / RESPONSE MODELS ────────────────────────────────────────────────

class ActivityPayload(BaseModel):
    user_id: str
    hour: int                     # 0-23
    tx_amount: float              # INR
    downloads: int                # files downloaded
    failed_logins: int
    geo_anomaly: bool
    session_duration_min: Optional[float] = 30.0
    privilege_events: Optional[int] = 0
    table_access_count: Optional[int] = 1

class AnomalyResult(BaseModel):
    user_id: str
    risk_score: int               # 0–100
    anomaly: bool
    risk_level: str               # LOW | MEDIUM | HIGH
    flags: list[str]
    isolation_score: float

class ModelStatus(BaseModel):
    status: str
    model_version: str
    training_samples: int
    contamination: float
    features: list[str]

# ─── MODEL MANAGER ────────────────────────────────────────────────────────────

MODEL_PATH = "models/isolation_forest.pkl"
SCALER_PATH = "models/scaler.pkl"

FEATURES = [
    "hour_sin", "hour_cos",          # cyclical time encoding
    "tx_amount_log",                  # log-scaled transaction amount
    "downloads_log",                  # log-scaled downloads
    "failed_logins",
    "geo_anomaly",
    "session_duration_min",
    "privilege_events",
    "table_access_count",
]

clf: Optional[IsolationForest] = None
scaler: Optional[StandardScaler] = None


def preprocess(payload: ActivityPayload) -> np.ndarray:
    """Feature engineering — converts raw activity to ML feature vector."""
    hour_sin = np.sin(2 * np.pi * payload.hour / 24)
    hour_cos = np.cos(2 * np.pi * payload.hour / 24)
    tx_log = np.log1p(payload.tx_amount)
    dl_log = np.log1p(payload.downloads)
    features = np.array([[
        hour_sin,
        hour_cos,
        tx_log,
        dl_log,
        payload.failed_logins,
        float(payload.geo_anomaly),
        payload.session_duration_min or 30.0,
        payload.privilege_events or 0,
        payload.table_access_count or 1,
    ]])
    return features


def score_to_risk(isolation_score: float, payload: ActivityPayload) -> tuple[int, list[str]]:
    """
    Converts Isolation Forest score (-1 to 1, where more negative = more anomalous)
    to 0–100 risk score with explainability flags.
    """
    # Normalize: IsolationForest scores typically range from ~-0.5 to 0.5
    # More negative = more anomalous
    normalized = max(0, min(1, (-isolation_score + 0.5) / 1.0))
    base_score = int(normalized * 60)

    flags = []
    bonus = 0

    if payload.hour < 6 or payload.hour > 22:
        flags.append("OFF_HOURS_ACCESS")
        bonus += 15

    if payload.tx_amount > 5_000_000:
        flags.append("HIGH_VALUE_TRANSACTION")
        bonus += 20
    elif payload.tx_amount > 1_000_000:
        flags.append("ELEVATED_TRANSACTION")
        bonus += 10

    if payload.downloads > 1000:
        flags.append("BULK_DATA_DOWNLOAD")
        bonus += 18
    elif payload.downloads > 200:
        flags.append("ABOVE_NORMAL_DOWNLOAD")
        bonus += 8

    if payload.failed_logins > 5:
        flags.append("REPEATED_AUTH_FAILURE")
        bonus += 15
    elif payload.failed_logins > 2:
        flags.append("MULTIPLE_AUTH_FAILURES")
        bonus += 8

    if payload.geo_anomaly:
        flags.append("GEO_LOCATION_ANOMALY")
        bonus += 12

    if (payload.privilege_events or 0) > 3:
        flags.append("EXCESSIVE_PRIVILEGE_USE")
        bonus += 10

    if (payload.table_access_count or 1) > 100:
        flags.append("SUSPICIOUS_TABLE_SCANNING")
        bonus += 12

    risk_score = min(100, base_score + bonus)
    return risk_score, flags


def train_model():
    """
    Train Isolation Forest on synthetic banking behavioral baseline.
    In production, replace with historical labeled data from MySQL.
    """
    global clf, scaler
    np.random.seed(42)
    n = 10000

    # Normal user behavior distribution
    hours = np.random.normal(12, 3, n).clip(6, 22)
    tx_amounts = np.random.lognormal(10, 1.5, n).clip(100, 500_000)
    downloads = np.random.exponential(50, n).clip(0, 200)
    failed = np.random.poisson(0.5, n).clip(0, 3)
    geo = np.zeros(n)
    session_dur = np.random.normal(90, 30, n).clip(5, 240)
    priv_events = np.random.poisson(1, n).clip(0, 5)
    table_access = np.random.poisson(20, n).clip(1, 80)

    # Inject 5% anomalies
    anomaly_idx = np.random.choice(n, int(n * 0.05), replace=False)
    hours[anomaly_idx] = np.random.uniform(0, 5, len(anomaly_idx))
    tx_amounts[anomaly_idx] = np.random.uniform(5_000_000, 50_000_000, len(anomaly_idx))
    downloads[anomaly_idx] = np.random.uniform(1000, 10000, len(anomaly_idx))
    failed[anomaly_idx] = np.random.randint(5, 15, len(anomaly_idx))
    geo[anomaly_idx] = 1

    hour_sin = np.sin(2 * np.pi * hours / 24)
    hour_cos = np.cos(2 * np.pi * hours / 24)
    tx_log = np.log1p(tx_amounts)
    dl_log = np.log1p(downloads)

    X = np.column_stack([hour_sin, hour_cos, tx_log, dl_log, failed, geo, session_dur, priv_events, table_access])

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    clf = IsolationForest(
        n_estimators=100,
        contamination=0.05,
        max_samples="auto",
        random_state=42,
        n_jobs=-1
    )
    clf.fit(X_scaled)

    os.makedirs("models", exist_ok=True)
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(clf, f)
    with open(SCALER_PATH, "wb") as f:
        pickle.dump(scaler, f)

    logger.info(f"Model trained on {n} samples. Anomaly contamination: 5%")


def load_or_train():
    global clf, scaler
    if os.path.exists(MODEL_PATH) and os.path.exists(SCALER_PATH):
        with open(MODEL_PATH, "rb") as f:
            clf = pickle.load(f)
        with open(SCALER_PATH, "rb") as f:
            scaler = pickle.load(f)
        logger.info("Model loaded from disk.")
    else:
        logger.info("No saved model found. Training new Isolation Forest...")
        train_model()


# ─── STARTUP ─────────────────────────────────────────────────────────────────

@app.on_event("startup")
def startup_event():
    load_or_train()

# ─── API ENDPOINTS ────────────────────────────────────────────────────────────

@app.post("/detect", response_model=AnomalyResult)
def detect_anomaly(payload: ActivityPayload):
    """
    Main anomaly detection endpoint.
    Accepts user activity data, runs Isolation Forest, returns risk score.
    """
    if clf is None or scaler is None:
        raise HTTPException(500, "ML model not initialized")

    features = preprocess(payload)
    features_scaled = scaler.transform(features)

    # IsolationForest: -1 = anomaly, 1 = normal
    prediction = clf.predict(features_scaled)[0]
    iso_score = clf.score_samples(features_scaled)[0]  # raw contamination score

    risk_score, flags = score_to_risk(iso_score, payload)
    anomaly = prediction == -1 or risk_score > 50
    risk_level = "HIGH" if risk_score >= 70 else "MEDIUM" if risk_score >= 40 else "LOW"

    logger.info(f"User {payload.user_id} | Score: {risk_score} | Level: {risk_level} | Flags: {flags}")

    return AnomalyResult(
        user_id=payload.user_id,
        risk_score=risk_score,
        anomaly=anomaly,
        risk_level=risk_level,
        flags=flags,
        isolation_score=round(float(iso_score), 4),
    )


@app.post("/retrain")
def retrain():
    """Retrain model (for use after adding new labeled data)."""
    train_model()
    return {"status": "success", "message": "Isolation Forest retrained"}


@app.get("/model/status", response_model=ModelStatus)
def model_status():
    return ModelStatus(
        status="ONLINE" if clf else "NOT_LOADED",
        model_version="1.0.0",
        training_samples=10000,
        contamination=0.05,
        features=FEATURES,
    )


@app.get("/health")
def health():
    return {"status": "ok", "model": "loaded" if clf else "unloaded"}


# ─── SAMPLE DATASET GENERATOR ─────────────────────────────────────────────────

@app.get("/generate-sample-data")
def generate_sample_data():
    """Generate realistic fake banking data for demo."""
    np.random.seed(123)
    users = [f"U{str(i).zfill(3)}" for i in range(1, 51)]
    departments = ["IT", "Finance", "Audit", "Retail", "Operations", "Legal", "Risk"]
    records = []
    for i in range(200):
        uid = np.random.choice(users)
        is_anomaly = np.random.random() < 0.12
        records.append({
            "user_id": uid,
            "hour": np.random.randint(0, 6) if is_anomaly else np.random.randint(8, 20),
            "tx_amount": float(np.random.uniform(5_000_000, 50_000_000)) if is_anomaly else float(np.random.uniform(1000, 500_000)),
            "downloads": int(np.random.randint(1000, 5000)) if is_anomaly else int(np.random.randint(0, 50)),
            "failed_logins": int(np.random.randint(5, 15)) if is_anomaly else int(np.random.randint(0, 2)),
            "geo_anomaly": is_anomaly and np.random.random() < 0.5,
            "label": "ANOMALY" if is_anomaly else "NORMAL",
        })
    return {"count": len(records), "data": records[:20], "message": "Full 200-record dataset generated"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
