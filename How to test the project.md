# 🧪 How to Test the Project — Shield AI

## Overview

This guide covers all testing approaches — from quick API checks to full end-to-end verification.

---

## 1. API Endpoint Testing (Backend)

### Prerequisites
Make sure the backend server is running:
```bash
source venv/Scripts/activate
cd backend
python -m uvicorn app:app --reload --port 8000
```

### Test with curl / browser

#### Health Check
```bash
curl http://localhost:8000/
```
**Expected:** `{"message":"Network Anomaly Detection API","status":"running"}`

#### Dataset Statistics
```bash
curl http://localhost:8000/api/stats
```
**Expected:** JSON with `train_total: 125973`, `train_normal: 67343`, `train_attack: 58630`, `num_features: 41`, `attack_types` distribution.

#### Model Info
```bash
curl http://localhost:8000/api/model-info
```
**Expected:** JSON with `total_params`, `threshold`, `layers` array (7 layers), and `training_history`.

#### Single Prediction — Normal Traffic
```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "duration": 0, "protocol_type": "tcp", "service": "http", "flag": "SF",
    "src_bytes": 215, "dst_bytes": 45076, "land": 0, "wrong_fragment": 0,
    "urgent": 0, "hot": 0, "num_failed_logins": 0, "logged_in": 1,
    "num_compromised": 0, "root_shell": 0, "su_attempted": 0, "num_root": 0,
    "num_file_creations": 0, "num_shells": 0, "num_access_files": 0,
    "num_outbound_cmds": 0, "is_host_login": 0, "is_guest_login": 0,
    "count": 7, "srv_count": 7, "serror_rate": 0, "srv_serror_rate": 0,
    "rerror_rate": 0, "srv_rerror_rate": 0, "same_srv_rate": 1,
    "diff_srv_rate": 0, "srv_diff_host_rate": 0, "dst_host_count": 255,
    "dst_host_srv_count": 255, "dst_host_same_srv_rate": 1,
    "dst_host_diff_srv_rate": 0, "dst_host_same_src_port_rate": 0,
    "dst_host_srv_diff_host_rate": 0, "dst_host_serror_rate": 0,
    "dst_host_srv_serror_rate": 0, "dst_host_rerror_rate": 0,
    "dst_host_srv_rerror_rate": 0
  }'
```
**Expected:** `is_anomaly: false`, `label: "Normal"`, low reconstruction_error (below threshold).

#### Single Prediction — Attack Traffic (Neptune SYN Flood)
```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "duration": 0, "protocol_type": "tcp", "service": "private", "flag": "S0",
    "src_bytes": 0, "dst_bytes": 0, "land": 0, "wrong_fragment": 0,
    "urgent": 0, "hot": 0, "num_failed_logins": 0, "logged_in": 0,
    "num_compromised": 0, "root_shell": 0, "su_attempted": 0, "num_root": 0,
    "num_file_creations": 0, "num_shells": 0, "num_access_files": 0,
    "num_outbound_cmds": 0, "is_host_login": 0, "is_guest_login": 0,
    "count": 200, "srv_count": 15, "serror_rate": 1, "srv_serror_rate": 1,
    "rerror_rate": 0, "srv_rerror_rate": 0, "same_srv_rate": 0.08,
    "diff_srv_rate": 0.06, "srv_diff_host_rate": 0, "dst_host_count": 255,
    "dst_host_srv_count": 15, "dst_host_same_srv_rate": 0.06,
    "dst_host_diff_srv_rate": 0, "dst_host_same_src_port_rate": 0,
    "dst_host_srv_diff_host_rate": 0, "dst_host_serror_rate": 1,
    "dst_host_srv_serror_rate": 1, "dst_host_rerror_rate": 0,
    "dst_host_srv_rerror_rate": 0
  }'
```
**Expected:** `is_anomaly: true`, `label: "Anomaly (Attack)"`, high reconstruction_error (above threshold).

#### Batch Prediction
```bash
curl -X POST http://localhost:8000/api/batch \
  -F "file=@../KDDTest+.txt"
```
**Expected:** JSON with `total`, `anomalies`, `normal`, `anomaly_rate`, and `predictions` array.

### Swagger UI (Interactive Testing)
Open **http://localhost:8000/docs** to test all endpoints interactively via the built-in Swagger UI.

---

## 2. Frontend Testing (UI)

### Prerequisites
Make sure both servers are running:
- Backend: http://localhost:8000
- Frontend: http://localhost:5173

### Dashboard Tab Tests

| # | Test | Expected Result |
|---|------|----------------|
| 1 | Open Dashboard | Stat cards show: 125,973 / 67,343 / 58,630 / 41 |
| 2 | Pie Chart | Donut chart with Normal (53.5%) and Attack (46.5%) |
| 3 | Bar Chart | Top attack: neptune (~41,214), then ipsweep, smurf, back |
| 4 | Training Loss | Line chart showing loss decreasing over 50 epochs |
| 5 | Model Architecture | Table showing 7 layers with param counts |

### Predict Tab Tests

| # | Test | Expected Result |
|---|------|----------------|
| 1 | Click "Normal HTTP Traffic" preset | Form fills with normal values |
| 2 | Click "Analyze Network Connection" | Shows ✅ NORMAL TRAFFIC with green badge |
| 3 | Click "Neptune Attack" preset | Form fills with attack values |
| 4 | Click "Analyze Network Connection" | Shows 🚨 ANOMALY DETECTED with red badge |
| 5 | Expand "Content Features" group | 13 additional fields appear |
| 6 | Modify `serror_rate` to 1.0 | After analysis, likely flagged as anomaly |

### Batch Upload Tab Tests

| # | Test | Expected Result |
|---|------|----------------|
| 1 | Click upload area | File picker opens |
| 2 | Upload `KDDTest+.txt` | Processing starts, then shows results |
| 3 | Check summary cards | Total records, anomalies, normal, anomaly rate % |
| 4 | Scroll results table | Color-coded Normal (green) / Anomaly (red) rows |
| 5 | Click "Download Results CSV" | CSV file downloads with all predictions |

---

## 3. Model Evaluation Tests

### Run training evaluation
```bash
cd backend
python train.py
```

**Check the Classification Report output:**

```
============================================================
MODEL EVALUATION ON TEST SET
============================================================

Threshold: 0.XXXXXX

Confusion Matrix:
[[TP  FP]
 [FN  TN]]

Classification Report:
              precision    recall  f1-score   support

      Normal       X.XX      X.XX      X.XX     9711
      Attack       X.XX      X.XX      X.XX    12833

    accuracy                           X.XX    22544
   macro avg       X.XX      X.XX      X.XX    22544
weighted avg       X.XX      X.XX      X.XX    22544
```

### Key Metrics to Verify

| Metric | What to Look For |
|--------|------------------|
| **Precision** | High precision = fewer false alarms |
| **Recall** | High recall = catches most actual attacks |
| **F1-Score** | Harmonic mean — balanced performance |
| **Threshold** | Should be positive and reasonable (not 0 or infinity) |

---

## 4. Edge Case Tests

| Scenario | How to Test | Expected |
|----------|-------------|----------|
| All zeros input | Set all 41 features to 0 in Predict tab | Should return a classification (likely anomaly) |
| Empty CSV upload | Upload empty .csv file | Should show error message, not crash |
| Backend offline | Stop backend, try Dashboard | Shows "Connection Error" message |
| Invalid file format | Upload a .png file in Batch | Should show error, not crash |
| Large batch file | Upload full KDDTest+ (22,544 rows) | Should process (may take ~30-60 sec) |

---

## 5. Quick Validation Checklist

- [ ] Backend starts without errors on port 8000
- [ ] Frontend starts without errors on port 5173
- [ ] Dashboard loads all 4 stat cards with correct values
- [ ] Pie chart shows normal/attack split
- [ ] Bar chart shows attack type distribution
- [ ] Training loss chart renders
- [ ] Normal preset → classified as Normal
- [ ] Attack preset → classified as Anomaly
- [ ] Batch upload processes KDD files
- [ ] CSV download works after batch processing
- [ ] Swagger docs accessible at /docs
