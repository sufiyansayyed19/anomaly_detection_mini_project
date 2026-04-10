"""
preprocess.py — Data loading & preprocessing for NSL-KDD dataset
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder, StandardScaler
import joblib
import os

# NSL-KDD column names (41 features + label + difficulty)
COLUMN_NAMES = [
    'duration', 'protocol_type', 'service', 'flag', 'src_bytes', 'dst_bytes',
    'land', 'wrong_fragment', 'urgent', 'hot', 'num_failed_logins', 'logged_in',
    'num_compromised', 'root_shell', 'su_attempted', 'num_root',
    'num_file_creations', 'num_shells', 'num_access_files', 'num_outbound_cmds',
    'is_host_login', 'is_guest_login', 'count', 'srv_count', 'serror_rate',
    'srv_serror_rate', 'rerror_rate', 'srv_rerror_rate', 'same_srv_rate',
    'diff_srv_rate', 'srv_diff_host_rate', 'dst_host_count', 'dst_host_srv_count',
    'dst_host_same_srv_rate', 'dst_host_diff_srv_rate', 'dst_host_same_src_port_rate',
    'dst_host_srv_diff_host_rate', 'dst_host_serror_rate', 'dst_host_srv_serror_rate',
    'dst_host_rerror_rate', 'dst_host_srv_rerror_rate', 'label', 'difficulty'
]

# Categorical columns to encode
CATEGORICAL_COLS = ['protocol_type', 'service', 'flag']

MODEL_DIR = os.path.join(os.path.dirname(__file__), 'model')


def load_data(train_path, test_path):
    """Load NSL-KDD .txt files into DataFrames."""
    df_train = pd.read_csv(train_path, header=None, names=COLUMN_NAMES)
    df_test = pd.read_csv(test_path, header=None, names=COLUMN_NAMES)

    # Drop 'difficulty' column
    df_train.drop('difficulty', axis=1, inplace=True)
    df_test.drop('difficulty', axis=1, inplace=True)

    return df_train, df_test


def create_binary_label(df):
    """Convert multi-class labels to binary: 0=normal, 1=attack."""
    df['binary_label'] = df['label'].apply(lambda x: 0 if x == 'normal' else 1)
    return df


def encode_and_scale(df_train, df_test, fit=True):
    """
    Label-encode categorical columns and scale all features.
    Returns processed X_train, X_test, y_train, y_test.
    """
    os.makedirs(MODEL_DIR, exist_ok=True)

    df_train = create_binary_label(df_train)
    df_test = create_binary_label(df_test)

    y_train = df_train['binary_label'].values
    y_test = df_test['binary_label'].values

    # Store original labels for stats
    train_labels = df_train['label'].values
    test_labels = df_test['label'].values

    df_train.drop(['label', 'binary_label'], axis=1, inplace=True)
    df_test.drop(['label', 'binary_label'], axis=1, inplace=True)

    # Label encoding
    encoders = {}
    for col in CATEGORICAL_COLS:
        le = LabelEncoder()
        # Fit on combined unique values
        combined = pd.concat([df_train[col], df_test[col]], axis=0)
        le.fit(combined)
        df_train[col] = le.transform(df_train[col])
        df_test[col] = le.transform(df_test[col])
        encoders[col] = le

    # Standard scaling
    scaler = StandardScaler()
    X_train = scaler.fit_transform(df_train.values)
    X_test = scaler.transform(df_test.values)

    if fit:
        joblib.dump(scaler, os.path.join(MODEL_DIR, 'scaler.pkl'))
        joblib.dump(encoders, os.path.join(MODEL_DIR, 'encoders.pkl'))
        print(f"[✓] Saved scaler and encoders to {MODEL_DIR}/")

    return X_train, X_test, y_train, y_test, train_labels, test_labels


def get_dataset_stats(train_path, test_path):
    """Return dataset statistics for the API."""
    df_train, df_test = load_data(train_path, test_path)
    df_train = create_binary_label(df_train)
    df_test = create_binary_label(df_test)

    train_normal = int((df_train['binary_label'] == 0).sum())
    train_attack = int((df_train['binary_label'] == 1).sum())
    test_normal = int((df_test['binary_label'] == 0).sum())
    test_attack = int((df_test['binary_label'] == 1).sum())

    # Attack type distribution (train)
    attack_counts = df_train[df_train['label'] != 'normal']['label'].value_counts()
    attack_distribution = {str(k): int(v) for k, v in attack_counts.head(15).items()}

    return {
        "train_total": len(df_train),
        "train_normal": train_normal,
        "train_attack": train_attack,
        "test_total": len(df_test),
        "test_normal": test_normal,
        "test_attack": test_attack,
        "num_features": len(df_train.columns) - 2,  # minus label & binary_label
        "attack_types": attack_distribution,
        "categorical_features": CATEGORICAL_COLS,
        "feature_names": [c for c in COLUMN_NAMES if c not in ['label', 'difficulty']]
    }
