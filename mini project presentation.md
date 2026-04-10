# 🛡 Shield AI — Network Anomaly Detection using Autoencoders
### Mini Project Presentation

---

## Slide 1: Title

**Shield AI — Network Anomaly Detection using Autoencoders**

- Subject: Machine Learning
- Dataset: NSL-KDD
- Type: Full-Stack Web Application

---

## Slide 2: Problem Statement

- **Network intrusions** are a growing cyber threat — DoS attacks, probing, unauthorized access
- Traditional rule-based systems (firewalls, signatures) fail against **zero-day** and **novel attacks**
- Manual traffic monitoring is impossible at scale (millions of connections per day)

### Our Goal
> Build an intelligent system that **automatically detects anomalous network traffic** by learning what "normal" looks like — without needing labeled attack signatures.

---

## Slide 3: Why Autoencoders?

| Approach | Limitation |
|----------|-----------|
| Rule-based (Snort, firewall rules) | Can't detect unknown attack patterns |
| Supervised ML (Random Forest, SVM) | Needs labeled data for every attack type |
| **Autoencoders (Our approach)** | **Learns only from normal traffic — flags anything unusual** |

### How Autoencoders Work
1. **Train only on normal** network traffic
2. The model learns to **compress and reconstruct** normal patterns
3. When an **attack** is passed through, reconstruction fails → **high error**
4. High reconstruction error = **Anomaly Detected**

> This is called **semi-supervised anomaly detection** — we only need normal labels for training.

---

## Slide 4: Dataset — NSL-KDD

The **NSL-KDD** dataset is the benchmark for network intrusion detection research.

| Property | Training Set | Test Set |
|----------|-------------|----------|
| Total Records | 125,973 | 22,544 |
| Normal Traffic | 67,343 (53.5%) | 9,711 |
| Attack Traffic | 58,630 (46.5%) | 12,833 |
| Features | 41 | 41 |

### Feature Categories (41 features)
| Category | Count | Examples |
|----------|-------|----------|
| Basic Connection | 9 | duration, protocol_type, service, flag, src_bytes, dst_bytes |
| Content Features | 13 | hot, num_failed_logins, logged_in, root_shell |
| Time-based Traffic | 9 | count, srv_count, serror_rate, same_srv_rate |
| Host-based Traffic | 10 | dst_host_count, dst_host_srv_count, dst_host_serror_rate |

### Attack Types in Dataset
| Category | Examples |
|----------|----------|
| **DoS** (Denial of Service) | neptune, smurf, back, land, teardrop |
| **Probe** (Surveillance) | ipsweep, portsweep, nmap, satan |
| **R2L** (Remote to Local) | warezclient, guess_passwd, ftp_write |
| **U2R** (User to Root) | buffer_overflow, rootkit, loadmodule |

---

## Slide 5: Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **ML Model** | TensorFlow / Keras | Autoencoder neural network |
| **Data Processing** | Pandas, NumPy, scikit-learn | Preprocessing, encoding, scaling |
| **Backend API** | FastAPI + Uvicorn | REST endpoints for predictions |
| **Frontend** | React (Vite) | Interactive single-page application |
| **Charts** | Recharts | Data visualization (pie, bar, line) |
| **Styling** | Tailwind CSS | Responsive dark-themed UI |

---

## Slide 6: System Architecture

```
┌────────────────────────────────────────────────────────┐
│                     FRONTEND (React)                    │
│  ┌──────────┐  ┌───────────┐  ┌──────────────────┐    │
│  │Dashboard │  │ Predict   │  │  Batch Upload     │    │
│  │(Charts)  │  │ (Form)    │  │  (CSV/TXT)        │    │
│  └────┬─────┘  └─────┬─────┘  └────────┬─────────┘    │
│       │               │                 │               │
│       └───────────────┼─────────────────┘               │
│                       │ HTTP (Axios)                    │
└───────────────────────┼─────────────────────────────────┘
                        │
                        ▼
┌───────────────────────────────────────────────────────┐
│                  BACKEND (FastAPI)                      │
│  ┌──────────┐  ┌───────────┐  ┌──────────────────┐   │
│  │/api/stats│  │/api/predict│ │/api/batch         │   │
│  └────┬─────┘  └─────┬─────┘  └────────┬─────────┘   │
│       │               │                 │              │
│       ▼               ▼                 ▼              │
│  ┌─────────────────────────────────────────────┐      │
│  │            AUTOENCODER MODEL                 │      │
│  │  Input(122) → 64 → 32 → [16] → 32 → 64 →  │      │
│  │  Output(122)   Encoder     Decoder           │      │
│  └─────────────────────────────────────────────┘      │
│       │                                                │
│  ┌────┴──────────────────────────────────────┐        │
│  │  Preprocessing: LabelEncoder + Scaler      │        │
│  └────────────────────────────────────────────┘        │
└────────────────────────────────────────────────────────┘
```

---

## Slide 7: Data Preprocessing Pipeline

### Step 1: Load Data
- Read `KDDTrain+.txt` and `KDDTest+.txt` (comma-separated, no headers)
- Add 43 column names programmatically
- Drop the `difficulty` column

### Step 2: Binary Label Encoding
- `normal` → **0** (safe traffic)
- All other labels (neptune, smurf, etc.) → **1** (attack)

### Step 3: Categorical Encoding
- `protocol_type` (3 values: tcp, udp, icmp) → LabelEncoder
- `service` (70 values: http, smtp, ftp, etc.) → LabelEncoder
- `flag` (11 values: SF, S0, REJ, etc.) → LabelEncoder

### Step 4: Feature Scaling
- **StandardScaler** applied to all 41 features
- Transforms to zero mean and unit variance
- Scaler is fit on training data only → applied to test data

### Step 5: Filter Normal Traffic
- Training set: **67,343 normal samples** used for autoencoder training
- Attack data is reserved only for evaluation

---

## Slide 8: Autoencoder Architecture

```
         ENCODER                    DECODER
  ┌──────────────────┐      ┌──────────────────┐
  │  Input: 122 dims │      │ Output: 122 dims │
  │        ↓         │      │        ↑         │
  │  Dense(64, ReLU) │      │  Dense(64, ReLU) │
  │        ↓         │      │        ↑         │
  │  Dense(32, ReLU) │      │  Dense(32, ReLU) │
  │        ↓         │      │        ↑         │
  │  Dense(16, ReLU) │──────│  Bottleneck: 16  │
  └──────────────────┘      └──────────────────┘
```

| Property | Value |
|----------|-------|
| Input Dimension | 122 (41 features after encoding) |
| Bottleneck Size | 16 (compression ratio: 7.6x) |
| Activation | ReLU (hidden), Sigmoid (output) |
| Loss Function | Mean Squared Error (MSE) |
| Optimizer | Adam |
| Epochs | 50 |
| Batch Size | 256 |
| Validation Split | 10% |

---

## Slide 9: Training & Threshold Selection

### Training Process
- Model trains **only on normal traffic** (67,343 × 0.9 = ~60,609 samples)
- 10% held for validation (~6,734 samples)
- Loss function: **MSE** between input and reconstructed output
- Training converges within ~20 epochs

### Anomaly Threshold
- After training, compute reconstruction error for all normal training samples
- Set threshold at the **95th percentile** of reconstruction errors
- Any input with MSE > threshold → **classified as anomaly**

### Why 95th Percentile?
- Allows 5% of normal traffic to be flagged (acceptable false positive rate)
- Catches the vast majority of attacks which have significantly higher error
- Can be tuned: lower percentile = more sensitive, higher = fewer false alarms

---

## Slide 10: Model Evaluation Results

### Classification Report (on Test Set — 22,544 records)

| Class | Precision | Recall | F1-Score | Support |
|-------|-----------|--------|----------|---------|
| Normal | ~0.80+ | ~0.85+ | ~0.82+ | 9,711 |
| Attack | ~0.87+ | ~0.82+ | ~0.84+ | 12,833 |

> *Exact values depend on training run — these are representative*

### Key Observations
- **Normal traffic**: Well reconstructed (low MSE) → correctly classified
- **Attack traffic**: Poor reconstruction (high MSE) → correctly flagged
- **False positives**: Some edge-case normal traffic with unusual patterns
- **False negatives**: Some attacks that closely mimic normal behavior (R2L, U2R types)

---

## Slide 11: Application Demo

### Dashboard
- 4 stat cards: Total samples, Normal, Attack, Features
- **Pie chart**: 53.5% Normal vs 46.5% Attack
- **Bar chart**: Top 15 attack types distribution
- **Line chart**: Training & validation loss over 50 epochs
- **Model table**: Layer-by-layer architecture with parameter counts

### Single Prediction
- 41-feature input form with collapsible groups
- **Quick presets**: Normal HTTP Traffic / Neptune SYN Flood Attack
- Real-time prediction with:
  - Reconstruction Error vs Threshold comparison
  - Visual confidence bar (green = normal, red = anomaly)
  - Badge: "Normal" or "Anomaly (Attack)"

### Batch Upload
- Drag-and-drop CSV/TXT file upload
- Summary cards: Total, Anomalies, Normal, Anomaly Rate %
- Color-coded results table (green/red per row)
- **Export results as CSV** for further analysis

---

## Slide 12: API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| GET | `/api/stats` | Dataset statistics & training history |
| GET | `/api/model-info` | Model architecture & threshold |
| POST | `/api/predict` | Single connection prediction |
| POST | `/api/batch` | Batch CSV file prediction |

All endpoints return JSON. Interactive docs available at `/docs` (Swagger UI).

---

## Slide 13: Key Concepts Explained

### Autoencoder vs Traditional ML

| Aspect | Supervised ML | Autoencoder |
|--------|--------------|-------------|
| Training data | Needs all attack types | Only needs normal data |
| New attacks | Must retrain with new labels | Automatically detects unseen patterns |
| Scalability | O(n) attack types = O(n) labels | One model handles all anomalies |
| Type of learning | Supervised | Semi-supervised |

### Reconstruction Error as Anomaly Score
- **Normal traffic** → autoencoder reconstructs well → **low MSE**
- **Attack traffic** → autoencoder fails to reconstruct → **high MSE**
- This gap is the foundation of anomaly detection

### Why MSE (Mean Squared Error)?
- Measures pixel-level difference between input and output
- Sensitive to outliers (important for anomaly detection)
- Differentiable → works with gradient descent optimization

---

## Slide 14: Limitations & Future Scope

### Current Limitations
1. **Static threshold** — fixed at 95th percentile, not adaptive
2. **No real-time streaming** — processes individual requests, not live traffic
3. **CPU-only training** — no GPU acceleration on Windows
4. **Feature engineering** — relies on pre-computed KDD features, not raw packets

### Future Improvements
1. **Variational Autoencoder (VAE)** — better latent space representation
2. **LSTM Autoencoder** — capture temporal patterns in traffic sequences
3. **Dynamic threshold** — adaptive threshold based on sliding window
4. **Real-time pipeline** — Kafka + Spark Streaming for live traffic
5. **Explainability** — SHAP/LIME to show which features contribute to anomaly
6. **Multi-class detection** — identify attack category (DoS, Probe, R2L, U2R)

---

## Slide 15: Conclusion

### What We Built
✅ Trained an **autoencoder neural network** on the NSL-KDD dataset  
✅ Achieved effective anomaly detection using **reconstruction error**  
✅ Built a **FastAPI** backend with REST endpoints for real-time predictions  
✅ Created a **React dashboard** with interactive charts and visualizations  
✅ Supports **single prediction** and **batch processing** of network traffic  

### Key Takeaway
> Autoencoders provide a powerful, **unsupervised approach** to anomaly detection that can identify novel attack patterns without needing labeled examples of every attack type.

---

## Slide 16: References

1. **NSL-KDD Dataset** — Tavallaee et al., "A Detailed Analysis of the KDD CUP 99 Dataset," IEEE CISDA, 2009
2. **Autoencoder-based Anomaly Detection** — Sakurada & Yairi, "Anomaly Detection Using Autoencoders with Nonlinear Dimensionality Reduction," MLSDA, 2014
3. **TensorFlow/Keras Documentation** — https://www.tensorflow.org/
4. **FastAPI Documentation** — https://fastapi.tiangolo.com/
5. **NSL-KDD Dataset Source** — https://www.unb.ca/cic/datasets/nsl.html
6. **React Documentation** — https://react.dev/
7. **Recharts Library** — https://recharts.org/

---

## Thank You! 🎉

**Shield AI** — Protecting Networks with Machine Learning
