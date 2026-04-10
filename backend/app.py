"""
app.py — FastAPI server for Anomaly Detection
"""

import os
import io
import numpy as np
import pandas as pd
import joblib

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional

import tensorflow as tf

from preprocess import COLUMN_NAMES, CATEGORICAL_COLS, get_dataset_stats

# ─── Paths ────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, 'model')
TRAIN_PATH = os.path.join(BASE_DIR, '..', 'KDDTrain+.txt')
TEST_PATH = os.path.join(BASE_DIR, '..', 'KDDTest+.txt')

FEATURE_NAMES = [c for c in COLUMN_NAMES if c not in ['label', 'difficulty']]

# ─── Load model artifacts ─────────────────────────────────────────
model = None
scaler = None
encoders = None
threshold = None
history_data = None


def load_model_artifacts():
    global model, scaler, encoders, threshold, history_data
    try:
        model = tf.keras.models.load_model(os.path.join(MODEL_DIR, 'autoencoder.keras'))
        scaler = joblib.load(os.path.join(MODEL_DIR, 'scaler.pkl'))
        encoders = joblib.load(os.path.join(MODEL_DIR, 'encoders.pkl'))
        threshold = joblib.load(os.path.join(MODEL_DIR, 'threshold.pkl'))
        history_data = joblib.load(os.path.join(MODEL_DIR, 'history.pkl'))
        print("[✓] Model artifacts loaded successfully")
    except Exception as e:
        print(f"[!] Could not load model artifacts: {e}")
        print("[!] Run train.py first to generate model files")


# ─── FastAPI App ───────────────────────────────────────────────────
app = FastAPI(
    title="Network Anomaly Detection API",
    description="Detect anomalous network traffic using Autoencoders (NSL-KDD)",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    load_model_artifacts()


# ─── Schemas ───────────────────────────────────────────────────────
class PredictionInput(BaseModel):
    duration: float = 0
    protocol_type: str = "tcp"
    service: str = "http"
    flag: str = "SF"
    src_bytes: float = 0
    dst_bytes: float = 0
    land: float = 0
    wrong_fragment: float = 0
    urgent: float = 0
    hot: float = 0
    num_failed_logins: float = 0
    logged_in: float = 0
    num_compromised: float = 0
    root_shell: float = 0
    su_attempted: float = 0
    num_root: float = 0
    num_file_creations: float = 0
    num_shells: float = 0
    num_access_files: float = 0
    num_outbound_cmds: float = 0
    is_host_login: float = 0
    is_guest_login: float = 0
    count: float = 0
    srv_count: float = 0
    serror_rate: float = 0
    srv_serror_rate: float = 0
    rerror_rate: float = 0
    srv_rerror_rate: float = 0
    same_srv_rate: float = 0
    diff_srv_rate: float = 0
    srv_diff_host_rate: float = 0
    dst_host_count: float = 0
    dst_host_srv_count: float = 0
    dst_host_same_srv_rate: float = 0
    dst_host_diff_srv_rate: float = 0
    dst_host_same_src_port_rate: float = 0
    dst_host_srv_diff_host_rate: float = 0
    dst_host_serror_rate: float = 0
    dst_host_srv_serror_rate: float = 0
    dst_host_rerror_rate: float = 0
    dst_host_srv_rerror_rate: float = 0


class PredictionResult(BaseModel):
    is_anomaly: bool
    reconstruction_error: float
    threshold: float
    confidence: float
    label: str


# ─── Helper ────────────────────────────────────────────────────────
def preprocess_single(data: dict):
    """Preprocess a single input for prediction."""
    df = pd.DataFrame([data])

    for col in CATEGORICAL_COLS:
        if col in df.columns and encoders and col in encoders:
            le = encoders[col]
            val = df[col].values[0]
            if val in le.classes_:
                df[col] = le.transform(df[col])
            else:
                df[col] = 0  # Unknown category → 0

    features = df[FEATURE_NAMES].values.astype(float)
    if scaler:
        features = scaler.transform(features)
    return features


def predict_single(features):
    """Run prediction on preprocessed features."""
    reconstruction = model.predict(features, verbose=0)
    mse = float(np.mean(np.power(features - reconstruction, 2)))
    is_anomaly = mse > threshold
    confidence = min(mse / threshold, 5.0) if threshold > 0 else 0

    return {
        "is_anomaly": bool(is_anomaly),
        "reconstruction_error": round(mse, 6),
        "threshold": round(float(threshold), 6),
        "confidence": round(float(confidence), 4),
        "label": "Anomaly (Attack)" if is_anomaly else "Normal"
    }


# ─── Endpoints ─────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {"message": "Network Anomaly Detection API", "status": "running"}


@app.get("/api/stats")
async def dataset_stats():
    """Get dataset statistics."""
    try:
        stats = get_dataset_stats(TRAIN_PATH, TEST_PATH)
        if history_data:
            stats["training_history"] = history_data
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/model-info")
async def model_info():
    """Get model architecture and training info."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Run train.py first.")

    layers_info = []
    for layer in model.layers:
        try:
            output_shape = str(layer.output.shape)
        except Exception:
            output_shape = "N/A"
        try:
            params = int(layer.count_params())
        except Exception:
            params = 0
        layers_info.append({
            "name": layer.name,
            "type": layer.__class__.__name__,
            "output_shape": output_shape,
            "params": params
        })

    return {
        "name": model.name,
        "total_params": int(model.count_params()),
        "threshold": float(threshold) if threshold else None,
        "layers": layers_info,
        "training_history": history_data
    }


@app.post("/api/predict", response_model=PredictionResult)
async def predict(input_data: PredictionInput):
    """Predict anomaly for a single network connection."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Run train.py first.")

    try:
        data = input_data.model_dump()
        features = preprocess_single(data)
        result = predict_single(features)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/batch")
async def batch_predict(file: UploadFile = File(...)):
    """Batch prediction from CSV upload."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Run train.py first.")

    try:
        contents = await file.read()
        df = pd.read_csv(io.StringIO(contents.decode('utf-8')))

        # If no headers match, assume KDD format
        if not any(col in df.columns for col in FEATURE_NAMES[:5]):
            if len(df.columns) >= 41:
                df.columns = COLUMN_NAMES[:len(df.columns)]
                if 'difficulty' in df.columns:
                    df.drop('difficulty', axis=1, inplace=True)
                if 'label' in df.columns:
                    df.drop('label', axis=1, inplace=True)

        results = []
        for _, row in df.iterrows():
            data = row.to_dict()
            features = preprocess_single(data)
            result = predict_single(features)
            results.append(result)

        anomaly_count = sum(1 for r in results if r['is_anomaly'])

        return {
            "total": len(results),
            "anomalies": anomaly_count,
            "normal": len(results) - anomaly_count,
            "anomaly_rate": round(anomaly_count / max(len(results), 1) * 100, 2),
            "predictions": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
