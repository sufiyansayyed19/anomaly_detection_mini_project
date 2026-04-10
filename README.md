# 🛡 NetShield AI — Network Anomaly Detection using Autoencoders

A full-stack application that detects anomalous network traffic using an **autoencoder neural network** trained on the **NSL-KDD** dataset.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| ML Model | TensorFlow / Keras |
| Backend | FastAPI + Uvicorn |
| Frontend | React (Vite) + Recharts + Tailwind CSS |

## Quick Start

### 1. Train the Model
```bash
cd AAI_project
.\venv\Scripts\activate
cd backend
python train.py
```

### 2. Start Backend
```bash
cd backend
python -m uvicorn app:app --reload --port 8000
```

### 3. Start Frontend
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

## Project Structure
```
AAI_project/
├── KDDTrain+.txt          # Training data
├── KDDTest+.txt           # Test data
├── backend/
│   ├── preprocess.py      # Data loading & encoding
│   ├── train.py           # Autoencoder training
│   ├── app.py             # FastAPI server
│   └── model/             # Saved model files
├── frontend/
│   └── src/
│       ├── App.jsx
│       └── components/
│           ├── Dashboard.jsx
│           ├── PredictForm.jsx
│           └── BatchUpload.jsx
└── README.md
```

## How It Works

1. **Autoencoder** learns to reconstruct *normal* network traffic patterns
2. Attack traffic has **high reconstruction error** (autoencoder can't reconstruct unfamiliar patterns)
3. Connections with error above the **threshold** are flagged as anomalies
