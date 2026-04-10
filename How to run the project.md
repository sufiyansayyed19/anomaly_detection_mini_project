# 🚀 How to Run the Project — Shield AI

## Prerequisites

| Software | Version | Check Command |
|----------|---------|---------------|
| Python | 3.10+ | `python --version` |
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |
| Git | Any | `git --version` |

## Dataset

Ensure you have the NSL-KDD dataset files in the project root:
- `KDDTrain+.txt` (Training data — 125,973 records)
- `KDDTest+.txt` (Test data — 22,544 records)

> These can be downloaded from the [Canadian Institute for Cybersecurity](https://www.unb.ca/cic/datasets/nsl.html) or the [Kaggle NSL-KDD dataset](https://www.kaggle.com/datasets/hassan06/nslkdd).

---

## Step 1: Clone / Set Up the Project

```bash
cd "d:/New folder/AAI_project"
```

Verify project structure:
```
AAI_project/
├── KDDTrain+.txt
├── KDDTest+.txt
├── backend/
│   ├── preprocess.py
│   ├── train.py
│   ├── app.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Step 2: Set Up Python Virtual Environment

### Create and activate venv:

**Git Bash:**
```bash
python -m venv venv
source venv/Scripts/activate
```

**PowerShell:**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**Command Prompt (CMD):**
```cmd
python -m venv venv
venv\Scripts\activate.bat
```

### Install Python dependencies:
```bash
pip install -r backend/requirements.txt
```

This installs: TensorFlow, FastAPI, Uvicorn, Pandas, NumPy, scikit-learn, joblib

---

## Step 3: Train the Autoencoder Model

```bash
cd backend
python train.py
```

**What this does:**
1. Loads the NSL-KDD dataset (125,973 training records)
2. Encodes categorical features (protocol_type, service, flag)
3. Scales all 41 features using StandardScaler
4. Filters only **normal traffic** (67,343 samples) for training
5. Trains the autoencoder for **50 epochs** (architecture: 122→64→32→16→32→64→122)
6. Computes anomaly threshold at the **95th percentile** of reconstruction error
7. Evaluates on the test set and prints classification report

**Expected output:**
```
[1/5] Loading NSL-KDD dataset...
[2/5] Encoding & scaling features...
[3/5] Building autoencoder...
[4/5] Training autoencoder (normal traffic only)...
[5/5] Computing anomaly threshold...
============================================================
MODEL EVALUATION ON TEST SET
============================================================
✅ Training complete! You can now start the FastAPI server.
```

**Saved files in `backend/model/`:**
| File | Description |
|------|-------------|
| `autoencoder.keras` | Trained model weights |
| `scaler.pkl` | StandardScaler for feature scaling |
| `encoders.pkl` | LabelEncoders for categorical columns |
| `threshold.pkl` | Anomaly detection threshold |
| `history.pkl` | Training loss history for charts |

---

## Step 4: Start the Backend Server

```bash
cd backend
python -m uvicorn app:app --reload --port 8000
```

**Verify it's running:**
- Open http://localhost:8000 → should show `{"message":"Network Anomaly Detection API","status":"running"}`
- Open http://localhost:8000/docs → FastAPI Swagger UI

---

## Step 5: Start the Frontend

Open a **new terminal window**, then:

```bash
cd "d:/New folder/AAI_project/frontend"
npm install        # only needed first time
npm run dev
```

**Verify it's running:**
- Open http://localhost:5173 in your browser

---

## Step 6: Use the Application

### Dashboard Tab
- View dataset statistics (125,973 samples, 41 features)
- Pie chart showing normal vs attack traffic distribution
- Bar chart of top attack types (neptune, ipsweep, smurf, etc.)
- Training loss curve over 50 epochs

### Predict Tab
- Use **Quick Presets** (Normal HTTP Traffic / Neptune Attack) to auto-fill values
- Expand feature groups to manually adjust any of the 41 features
- Click **Analyze Network Connection** to get real-time prediction
- View reconstruction error, threshold, and confidence score

### Batch Upload Tab
- Drag & drop a CSV/TXT file (supports KDD format)
- View summary: total records, anomalies found, anomaly rate
- Download results as CSV

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `ModuleNotFoundError: No module named 'uvicorn'` | Activate the venv first: `source venv/Scripts/activate` |
| `Model not loaded` error on API | Run `python train.py` before starting the server |
| Frontend shows "Connection Error" | Make sure backend is running on port 8000 |
| `bash: .venvScriptsactivate: command not found` | You're in Git Bash — use `source venv/Scripts/activate` |
| Port 8000 already in use | Kill the process or use `--port 8001` |
| Port 5173 already in use | Vite will auto-increment to 5174 |

---

## Quick Reference (TL;DR)

```bash
# Terminal 1 — Backend
cd "d:/New folder/AAI_project"
source venv/Scripts/activate
cd backend
python -m uvicorn app:app --reload --port 8000

# Terminal 2 — Frontend
cd "d:/New folder/AAI_project/frontend"
npm run dev
```

Open **http://localhost:5173** 🎉
