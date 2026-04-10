"""
train.py — Train the Autoencoder on normal traffic and save model + threshold
"""

import os
import sys
import numpy as np
import joblib

# Suppress TF warnings
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers, Model
from sklearn.metrics import classification_report, confusion_matrix

from preprocess import load_data, encode_and_scale

# ─── Paths ────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(__file__)
TRAIN_PATH = os.path.join(BASE_DIR, '..', 'KDDTrain+.txt')
TEST_PATH = os.path.join(BASE_DIR, '..', 'KDDTest+.txt')
MODEL_DIR = os.path.join(BASE_DIR, 'model')


def build_autoencoder(input_dim):
    """Build a symmetric autoencoder."""
    # Encoder
    inputs = keras.Input(shape=(input_dim,))
    x = layers.Dense(64, activation='relu')(inputs)
    x = layers.Dense(32, activation='relu')(x)
    encoded = layers.Dense(16, activation='relu')(x)

    # Decoder
    x = layers.Dense(32, activation='relu')(encoded)
    x = layers.Dense(64, activation='relu')(x)
    decoded = layers.Dense(input_dim, activation='sigmoid')(x)

    autoencoder = Model(inputs, decoded, name='autoencoder')
    autoencoder.compile(optimizer='adam', loss='mse')

    return autoencoder


def compute_threshold(model, X_normal, percentile=95):
    """Compute anomaly threshold from normal data reconstruction error."""
    reconstructions = model.predict(X_normal, verbose=0)
    mse = np.mean(np.power(X_normal - reconstructions, 2), axis=1)
    threshold = np.percentile(mse, percentile)
    return threshold, mse


def evaluate_model(model, X_test, y_test, threshold):
    """Evaluate model performance on test set."""
    reconstructions = model.predict(X_test, verbose=0)
    mse = np.mean(np.power(X_test - reconstructions, 2), axis=1)
    y_pred = (mse > threshold).astype(int)

    print("\n" + "=" * 60)
    print("MODEL EVALUATION ON TEST SET")
    print("=" * 60)
    print(f"\nThreshold: {threshold:.6f}")
    print(f"\nConfusion Matrix:")
    cm = confusion_matrix(y_test, y_pred)
    print(cm)
    print(f"\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=['Normal', 'Attack']))

    return y_pred, mse


def main():
    os.makedirs(MODEL_DIR, exist_ok=True)

    # ─── Load & Preprocess ─────────────────────────────────────
    print("[1/5] Loading NSL-KDD dataset...")
    df_train, df_test = load_data(TRAIN_PATH, TEST_PATH)

    print("[2/5] Encoding & scaling features...")
    X_train, X_test, y_train, y_test, _, _ = encode_and_scale(df_train, df_test)

    # ─── Filter Normal Traffic for Training ────────────────────
    X_train_normal = X_train[y_train == 0]
    print(f"\n  Training samples (normal only): {X_train_normal.shape[0]}")
    print(f"  Total training samples:         {X_train.shape[0]}")
    print(f"  Test samples:                   {X_test.shape[0]}")
    print(f"  Feature dimensions:             {X_train.shape[1]}")

    # ─── Build & Train ─────────────────────────────────────────
    print("\n[3/5] Building autoencoder...")
    model = build_autoencoder(X_train.shape[1])
    model.summary()

    print("\n[4/5] Training autoencoder (normal traffic only)...")
    history = model.fit(
        X_train_normal, X_train_normal,
        epochs=50,
        batch_size=256,
        shuffle=True,
        validation_split=0.1,
        verbose=1
    )

    # ─── Compute Threshold ─────────────────────────────────────
    print("\n[5/5] Computing anomaly threshold...")
    threshold, train_mse = compute_threshold(model, X_train_normal, percentile=95)

    # ─── Evaluate ──────────────────────────────────────────────
    y_pred, test_mse = evaluate_model(model, X_test, y_test, threshold)

    # ─── Save Everything ───────────────────────────────────────
    model_path = os.path.join(MODEL_DIR, 'autoencoder.keras')
    model.save(model_path)
    print(f"\n[✓] Model saved to {model_path}")

    threshold_path = os.path.join(MODEL_DIR, 'threshold.pkl')
    joblib.dump(threshold, threshold_path)
    print(f"[✓] Threshold saved to {threshold_path}")

    # Save training history for frontend charts
    history_data = {
        'loss': [float(x) for x in history.history['loss']],
        'val_loss': [float(x) for x in history.history['val_loss']],
        'threshold': float(threshold),
        'train_mse_mean': float(np.mean(train_mse)),
        'train_mse_std': float(np.std(train_mse)),
        'test_mse_stats': {
            'normal_mean': float(np.mean(test_mse[y_test == 0])),
            'normal_std': float(np.std(test_mse[y_test == 0])),
            'attack_mean': float(np.mean(test_mse[y_test == 1])),
            'attack_std': float(np.std(test_mse[y_test == 1])),
        }
    }
    history_path = os.path.join(MODEL_DIR, 'history.pkl')
    joblib.dump(history_data, history_path)
    print(f"[✓] Training history saved to {history_path}")

    print("\n✅ Training complete! You can now start the FastAPI server.")


if __name__ == '__main__':
    main()
