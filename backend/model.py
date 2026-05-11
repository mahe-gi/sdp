"""
PredictionEngine — wraps the trained XGBoost model and feature schema consistency layer.

Design constraints:
- build_vector() iterates feature_schema.json in order; never relies on dict insertion order.
- predict() returns a plain dict (not a Pydantic model) to avoid circular imports with schemas.py.
- model_version is the SHA-256 hex digest of the model file bytes, computed once at init.
- class_labels order MUST match train.py UCI_CLASS_CODE_MAPPING (0–5).
- feature_importance normalization includes a division-by-zero guard.
"""

import hashlib
import json

import joblib
import numpy as np


class PredictionEngine:
    # CRITICAL: this order MUST match the label encoding in train.py (0–5).
    # Any change here without a corresponding change in training is a silent bug.
    class_labels = [
        "psoriasis",               # 0
        "seborrheic_dermatitis",   # 1
        "lichen_planus",           # 2
        "pityriasis_rosea",        # 3
        "chronic_dermatitis",      # 4
        "pityriasis_rubra_pilaris", # 5
    ]

    def __init__(self, model_path: str, schema_path: str) -> None:
        """Load model and schema; compute model_version as SHA-256 of model file bytes."""
        self.model = joblib.load(model_path)

        with open(schema_path, "r") as f:
            self.schema: list[str] = json.load(f)

        with open(model_path, "rb") as f:
            model_bytes = f.read()
        self.model_version: str = hashlib.sha256(model_bytes).hexdigest()

    def build_vector(self, input_dict: dict) -> np.ndarray:
        """Map input dict → ordered numpy array using schema order.

        Iterates feature_schema.json in order so the resulting array always
        matches the column order seen during training — never relies on dict
        insertion order.

        Returns:
            np.ndarray of shape (34,) with dtype float64.
        """
        return np.array([input_dict[feat] for feat in self.schema], dtype=np.float64)

    def predict(self, input_dict: dict) -> dict:
        """Run inference and return a plain dict with prediction results.

        Returns a dict (not a Pydantic model) to avoid circular imports with
        schemas.py.  The route handler is responsible for constructing the
        Pydantic response model.

        Keys returned:
            prediction      (str)  — primary disease label
            confidence      (float) — rounded to 4 dp, half-up
            top_3           (list[dict]) — [{disease, confidence}, ...] descending
            feature_importance (dict[str, float]) — normalized importances
            model_version   (str)  — SHA-256 hex digest of model.pkl
        """
        vector = self.build_vector(input_dict)
        proba: np.ndarray = self.model.predict_proba([vector])[0]

        primary_idx: int = int(np.argmax(proba))

        # np.argsort is stable, so equal probabilities preserve ascending index
        # order (tie-breaking by class index ascending).
        top3_indices = np.argsort(proba)[::-1][:3]

        importances: np.ndarray = self.model.feature_importances_
        importance_sum = importances.sum()
        if importance_sum == 0:
            # Division-by-zero guard: return zero importance for all features.
            feature_importance = {feat: 0.0 for feat in self.schema}
        else:
            norm_importances = importances / importance_sum
            feature_importance = {
                feat: round(float(norm_importances[j]), 4)
                for j, feat in enumerate(self.schema)
            }

        return {
            "prediction": self.class_labels[primary_idx],
            "confidence": round(float(proba[primary_idx]), 4),
            "top_3": [
                {
                    "disease": self.class_labels[int(i)],
                    "confidence": round(float(proba[int(i)]), 4),
                }
                for i in top3_indices
            ],
            "feature_importance": feature_importance,
            "model_version": self.model_version,
        }
