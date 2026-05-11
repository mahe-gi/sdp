"""
DermaDx AI — ML Training Pipeline

Usage:
    # Download dataset automatically from UCI (recommended):
    python backend/train.py

    # Use a local CSV file:
    python backend/train.py --data path/to/dermatology.data

Outputs (written to backend/):
    model.pkl            — trained XGBoost production model
    feature_schema.json  — ordered list of 34 feature names

The UCI dermatology dataset has no header row. Column order is:
  erythema, scaling, definite_borders, itching, koebner_phenomenon,
  polygonal_papules, follicular_papules, oral_mucosal_involvement,
  knee_and_elbow_involvement, scalp_involvement, family_history,
  melanin_incontinence, eosinophils_in_infiltrate, pnl_infiltrate,
  fibrosis_of_papillary_dermis, exocytosis, acanthosis, hyperkeratosis,
  parakeratosis, clubbing_of_rete_ridges, elongation_of_rete_ridges,
  thinning_of_suprapapillary_epidermis, spongiform_pustule, munro_microabcess,
  focal_hypergranulosis, disappearance_of_granular_layer,
  vacuolisation_and_damage_of_basal_layer, spongiosis,
  saw_tooth_appearance_of_retes, follicular_horn_plug,
  perifollicular_parakeratosis, inflammatory_mononuclear_infiltrate,
  band_like_infiltrate, age, class (target)

CRITICAL: The feature order in FEATURE_SCHEMA must match the column order
used during training. This list is saved as feature_schema.json and loaded
by PredictionEngine at inference time. Any mismatch causes silent wrong predictions.

Class mapping (UCI codes 1–6 → internal indices 0–5):
  1=psoriasis, 2=seborrheic_dermatitis, 3=lichen_planus,
  4=pityriasis_rosea, 5=chronic_dermatitis, 6=pityriasis_rubra_pilaris
"""

import argparse
import json
import logging
import sys
import tempfile
import os
from pathlib import Path
from typing import Optional

import joblib
import numpy as np
import pandas as pd
from imblearn.over_sampling import SMOTE
from sklearn.metrics import classification_report
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.tree import DecisionTreeClassifier
from xgboost import XGBClassifier

logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)s: %(message)s",
    stream=sys.stderr,
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

# The 34 feature names in the exact order they appear in the UCI CSV columns
# (columns 0–33; column 34 is the target class).
# CRITICAL: This order must match what PredictionEngine.build_vector() uses.
FEATURE_SCHEMA = [
    "erythema",
    "scaling",
    "definite_borders",
    "itching",
    "koebner_phenomenon",
    "polygonal_papules",
    "follicular_papules",
    "oral_mucosal_involvement",
    "knee_and_elbow_involvement",
    "scalp_involvement",
    "family_history",
    "melanin_incontinence",
    "eosinophils_in_infiltrate",
    "pnl_infiltrate",
    "fibrosis_of_papillary_dermis",
    "exocytosis",
    "acanthosis",
    "hyperkeratosis",
    "parakeratosis",
    "clubbing_of_rete_ridges",
    "elongation_of_rete_ridges",
    "thinning_of_suprapapillary_epidermis",
    "spongiform_pustule",
    "munro_microabcess",
    "focal_hypergranulosis",
    "disappearance_of_granular_layer",
    "vacuolisation_and_damage_of_basal_layer",
    "spongiosis",
    "saw_tooth_appearance_of_retes",
    "follicular_horn_plug",
    "perifollicular_parakeratosis",
    "inflammatory_mononuclear_infiltrate",
    "band_like_infiltrate",
    "age",
]

# UCI class codes (1–6) → internal indices (0–5)
# CRITICAL: This mapping must be identical to PredictionEngine.class_labels order.
UCI_CLASS_CODE_MAPPING = {
    1: 0,  # psoriasis
    2: 1,  # seborrheic_dermatitis
    3: 2,  # lichen_planus
    4: 3,  # pityriasis_rosea
    5: 4,  # chronic_dermatitis
    6: 5,  # pityriasis_rubra_pilaris
}

CLASS_NAMES = [
    "psoriasis",
    "seborrheic_dermatitis",
    "lichen_planus",
    "pityriasis_rosea",
    "chronic_dermatitis",
    "pityriasis_rubra_pilaris",
]

OUTPUT_DIR = Path(__file__).parent


# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------

def load_from_ucimlrepo() -> pd.DataFrame:
    """Download the dermatology dataset directly from UCI via ucimlrepo."""
    try:
        from ucimlrepo import fetch_ucirepo
    except ImportError:
        logger.error(
            "ucimlrepo not installed. Run: pip install ucimlrepo\n"
            "Or provide a local CSV with --data path/to/dermatology.data"
        )
        sys.exit(1)

    logger.info("Downloading UCI dermatology dataset...")
    dataset = fetch_ucirepo(id=33)
    X = dataset.data.features
    y = dataset.data.targets

    # Normalise all column names: lowercase, strip, replace spaces/hyphens with _
    # then apply any remaining specific renames to match FEATURE_SCHEMA exactly.
    def normalise(col: str) -> str:
        col = col.strip().lower()
        col = col.replace("-", "_").replace(" ", "_")
        return col

    X.columns = [normalise(c) for c in X.columns]

    # Specific renames that normalisation alone doesn't fix
    specific_renames = {
        "eosinophils_in_the_infiltrate": "eosinophils_in_infiltrate",
        "pnl_infiltrate": "pnl_infiltrate",
        "fibrosis_of_the_papillary_dermis": "fibrosis_of_papillary_dermis",
        "clubbing_of_the_rete_ridges": "clubbing_of_rete_ridges",
        "elongation_of_the_rete_ridges": "elongation_of_rete_ridges",
        "thinning_of_the_suprapapillary_epidermis": "thinning_of_suprapapillary_epidermis",
        "disappearance_of_the_granular_layer": "disappearance_of_granular_layer",
        "vacuolisation_and_damage_of_the_basal_layer": "vacuolisation_and_damage_of_basal_layer",
        "inflammatory_monoluclear_infiltrate": "inflammatory_mononuclear_infiltrate",
        "inflammatory_monoluclear_inflitrate": "inflammatory_mononuclear_infiltrate",
        "knee_elbow_involvement": "knee_and_elbow_involvement",
        "oral_mucosal_involvement": "oral_mucosal_involvement",
    }
    X = X.rename(columns=specific_renames)

    # Combine into one DataFrame for uniform processing
    df = X.copy()
    df["class"] = y.values.ravel()
    return df


def load_from_csv(csv_path: str) -> pd.DataFrame:
    """Load the UCI dermatology CSV (no header row)."""
    all_columns = FEATURE_SCHEMA + ["class"]
    df = pd.read_csv(csv_path, header=None, names=all_columns)
    return df


# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------

def validate_columns(df: pd.DataFrame) -> None:
    """Abort with non-zero exit if CSV columns don't match FEATURE_SCHEMA (Req 3.0)."""
    actual = [c for c in df.columns if c != "class"]
    if actual != FEATURE_SCHEMA:
        missing = set(FEATURE_SCHEMA) - set(actual)
        extra = set(actual) - set(FEATURE_SCHEMA)
        wrong_order = [
            (i, exp, got)
            for i, (exp, got) in enumerate(zip(FEATURE_SCHEMA, actual))
            if exp != got
        ]
        logger.error("CSV column mismatch vs feature_schema:")
        if missing:
            logger.error("  Missing columns: %s", missing)
        if extra:
            logger.error("  Extra columns: %s", extra)
        if wrong_order:
            logger.error("  Wrong order at positions: %s", wrong_order)
        sys.exit(1)
    logger.info("Column validation passed — %d feature columns match schema.", len(FEATURE_SCHEMA))


# ---------------------------------------------------------------------------
# Training pipeline
# ---------------------------------------------------------------------------

def train(csv_path: Optional[str] = None) -> None:
    # Step 1: Load data
    if csv_path:
        logger.info("Loading dataset from %s", csv_path)
        df = load_from_csv(csv_path)
    else:
        df = load_from_ucimlrepo()

    # Step 1a: Validate columns (Req 3.0)
    validate_columns(df)

    # Step 1b: Replace '?' with NaN, drop NaN rows (Req 3.1)
    df = df.replace("?", np.nan)
    before = len(df)
    df = df.dropna()
    dropped = before - len(df)
    if dropped:
        logger.info("Dropped %d rows with NaN values (%d remaining).", dropped, len(df))

    # Step 2: Label-encode target column (Req 3.2)
    # UCI class codes are 1–6; map to internal indices 0–5.
    df["class"] = df["class"].astype(int).map(UCI_CLASS_CODE_MAPPING)
    if df["class"].isna().any():
        logger.error("Unknown class codes found after mapping. Check dataset.")
        sys.exit(1)

    X = df[FEATURE_SCHEMA].astype(float).values
    y = df["class"].astype(int).values

    logger.info(
        "Dataset loaded: %d samples, %d features, %d classes.",
        len(X), X.shape[1], len(np.unique(y)),
    )
    for cls_idx, cls_name in enumerate(CLASS_NAMES):
        count = int((y == cls_idx).sum())
        logger.info("  Class %d (%s): %d samples", cls_idx, cls_name, count)

    # Step 3: SMOTE — balance all 6 classes (Req 3.3)
    logger.info("Applying SMOTE (random_state=42)...")
    smote = SMOTE(random_state=42)
    X_resampled, y_resampled = smote.fit_resample(X, y)
    logger.info(
        "After SMOTE: %d samples (was %d).", len(X_resampled), len(X)
    )

    # Step 4: 80/20 train-test split (Req 3.4)
    X_train, X_test, y_train, y_test = train_test_split(
        X_resampled, y_resampled, test_size=0.2, random_state=42, stratify=y_resampled
    )
    logger.info("Train: %d samples, Test: %d samples.", len(X_train), len(X_test))

    # Step 5: Train Decision Tree baseline (Req 3.5)
    logger.info("Training Decision Tree baseline (max_depth=3)...")
    dt = DecisionTreeClassifier(max_depth=3, random_state=42)
    dt.fit(X_train, y_train)
    dt_preds = dt.predict(X_test)
    dt_report = classification_report(
        y_test, dt_preds, target_names=CLASS_NAMES, output_dict=True
    )
    logger.info(
        "Decision Tree — accuracy: %.4f, macro F1: %.4f",
        dt_report["accuracy"],
        dt_report["macro avg"]["f1-score"],
    )

    # Step 6: Train XGBoost production model (Req 3.6)
    logger.info("Training XGBoost production model (random_state=42, seed=42)...")
    xgb = XGBClassifier(
        random_state=42,
        seed=42,
        eval_metric="mlogloss",
        use_label_encoder=False,
    )
    xgb.fit(X_train, y_train)

    # Step 7: Evaluate both models (Req 3.7)
    xgb_preds = xgb.predict(X_test)
    xgb_report = classification_report(
        y_test, xgb_preds, target_names=CLASS_NAMES, output_dict=True
    )
    logger.info(
        "XGBoost — accuracy: %.4f, macro F1: %.4f",
        xgb_report["accuracy"],
        xgb_report["macro avg"]["f1-score"],
    )
    logger.info("\n%s", classification_report(y_test, xgb_preds, target_names=CLASS_NAMES))

    # Step 8: Stratified 5-fold cross-validation on XGBoost (Req 3.8)
    logger.info("Running 5-fold stratified cross-validation on XGBoost...")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(xgb, X_resampled, y_resampled, cv=cv, scoring="accuracy")
    cv_mean = cv_scores.mean()
    cv_std = cv_scores.std()
    logger.info(
        "XGBoost cross-val accuracy: %.4f ± %.4f (folds: %s)",
        cv_mean, cv_std,
        ", ".join(f"{s:.4f}" for s in cv_scores),
    )

    # Step 10: Warn if cross-val accuracy < 90% (Req 3.10)
    if cv_mean < 0.90:
        logger.warning(
            "WARNING: XGBoost cross-val accuracy %.4f < 0.90", cv_mean
        )

    # Step 9: Save model and schema atomically (Req 3.9)
    # Write to temp files first, then rename — atomic on POSIX systems.
    model_path = OUTPUT_DIR / "model.pkl"
    schema_path = OUTPUT_DIR / "feature_schema.json"

    # Write model to temp file then rename
    with tempfile.NamedTemporaryFile(
        dir=OUTPUT_DIR, suffix=".pkl", delete=False
    ) as tmp_model:
        joblib.dump(xgb, tmp_model.name)
        tmp_model_path = tmp_model.name
    os.replace(tmp_model_path, model_path)

    # Write schema to temp file then rename
    with tempfile.NamedTemporaryFile(
        dir=OUTPUT_DIR, suffix=".json", delete=False, mode="w"
    ) as tmp_schema:
        json.dump(FEATURE_SCHEMA, tmp_schema)
        tmp_schema_path = tmp_schema.name
    os.replace(tmp_schema_path, schema_path)

    logger.info("Saved model → %s", model_path)
    logger.info("Saved schema → %s", schema_path)
    logger.info("Training complete.")


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Train DermaDx AI XGBoost model on the UCI dermatology dataset."
    )
    parser.add_argument(
        "--data",
        type=str,
        default=None,
        help=(
            "Path to the UCI dermatology CSV file (no header row). "
            "If omitted, the dataset is downloaded automatically via ucimlrepo."
        ),
    )
    args = parser.parse_args()
    train(csv_path=args.data)
