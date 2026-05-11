"""
Pydantic models for DermaDx AI.

FeatureVector — input validation for POST /predict.
  - All 34 fields with correct types and ranges.
  - extra='forbid' rejects any unknown field with HTTP 422.

DiagnosisEntry, PredictionResult — prediction response.
HistoryListItem, HistoryRecord — history endpoints.
AuthRequest, AuthResponse — authentication endpoints.
"""

from __future__ import annotations

from datetime import datetime
from typing import Dict, List, Optional, Union

from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Input validation
# ---------------------------------------------------------------------------

class FeatureVector(BaseModel):
    """Exactly 34 named patient features.

    extra='forbid' ensures any field not in this schema causes an immediate
    HTTP 422 before build_vector() is ever called (Req 2.4, 8.2).
    """

    model_config = ConfigDict(extra="forbid")

    # Demographic (1 field)
    age: int = Field(..., ge=0, le=120)

    # Clinical features — family_history is binary {0,1}; all others are ordinal {0,1,2,3}
    # per the UCI dermatology dataset specification.
    family_history: int = Field(..., ge=0, le=1)
    erythema: int = Field(..., ge=0, le=3)
    scaling: int = Field(..., ge=0, le=3)
    definite_borders: int = Field(..., ge=0, le=3)
    itching: int = Field(..., ge=0, le=3)
    koebner_phenomenon: int = Field(..., ge=0, le=3)
    polygonal_papules: int = Field(..., ge=0, le=3)
    follicular_papules: int = Field(..., ge=0, le=3)
    oral_mucosal_involvement: int = Field(..., ge=0, le=3)
    knee_and_elbow_involvement: int = Field(..., ge=0, le=3)
    scalp_involvement: int = Field(..., ge=0, le=3)

    # Ordinal microscopic features (22 fields, each in {0, 1, 2, 3})
    melanin_incontinence: int = Field(..., ge=0, le=3)
    eosinophils_in_infiltrate: int = Field(..., ge=0, le=3)
    pnl_infiltrate: int = Field(..., ge=0, le=3)
    fibrosis_of_papillary_dermis: int = Field(..., ge=0, le=3)
    exocytosis: int = Field(..., ge=0, le=3)
    acanthosis: int = Field(..., ge=0, le=3)
    hyperkeratosis: int = Field(..., ge=0, le=3)
    parakeratosis: int = Field(..., ge=0, le=3)
    clubbing_of_rete_ridges: int = Field(..., ge=0, le=3)
    elongation_of_rete_ridges: int = Field(..., ge=0, le=3)
    thinning_of_suprapapillary_epidermis: int = Field(..., ge=0, le=3)
    spongiform_pustule: int = Field(..., ge=0, le=3)
    munro_microabcess: int = Field(..., ge=0, le=3)
    focal_hypergranulosis: int = Field(..., ge=0, le=3)
    disappearance_of_granular_layer: int = Field(..., ge=0, le=3)
    vacuolisation_and_damage_of_basal_layer: int = Field(..., ge=0, le=3)
    spongiosis: int = Field(..., ge=0, le=3)
    saw_tooth_appearance_of_retes: int = Field(..., ge=0, le=3)
    follicular_horn_plug: int = Field(..., ge=0, le=3)
    perifollicular_parakeratosis: int = Field(..., ge=0, le=3)
    inflammatory_mononuclear_infiltrate: int = Field(..., ge=0, le=3)
    band_like_infiltrate: int = Field(..., ge=0, le=3)


# ---------------------------------------------------------------------------
# Prediction output
# ---------------------------------------------------------------------------

class DiagnosisEntry(BaseModel):
    """A single entry in the top-3 differential diagnosis list."""

    disease: str
    confidence: float


class PredictionResult(BaseModel):
    """Full prediction response returned by POST /predict."""

    id: str
    prediction: str
    confidence: float
    top_3: List[DiagnosisEntry]
    feature_importance: Dict[str, float]
    model_version: str
    created_at: datetime


# ---------------------------------------------------------------------------
# History endpoints
# ---------------------------------------------------------------------------

class HistoryListItem(BaseModel):
    """Lightweight item returned by GET /history (no feature vector or top-3)."""

    id: str
    created_at: datetime
    age: int
    prediction: str
    confidence: float


class HistoryRecord(BaseModel):
    """Full record returned by GET /history/{id}."""

    id: str
    created_at: datetime
    feature_vector: dict[str, int | float]
    prediction: str
    confidence: float
    top_3: list[DiagnosisEntry]
    feature_importance: dict[str, float]
    model_version: str


# ---------------------------------------------------------------------------
# Image analysis
# ---------------------------------------------------------------------------

class ImageFeatureHints(BaseModel):
    """Visible skin features extracted from an uploaded photo by a vision model.

    Each field maps to a question in the diagnose flow (0–3 ordinal scale).
    ``None`` means the feature could not be determined from the image.
    ``confidence`` is an overall 0–1 score for how clearly the image shows
    the affected area.
    """

    erythema: Optional[int] = Field(None, ge=0, le=3)
    scaling: Optional[int] = Field(None, ge=0, le=3)
    definite_borders: Optional[int] = Field(None, ge=0, le=3)
    polygonal_papules: Optional[int] = Field(None, ge=0, le=3)
    follicular_papules: Optional[int] = Field(None, ge=0, le=3)
    itching: Optional[int] = Field(None, ge=0, le=3)
    koebner_phenomenon: Optional[int] = Field(None, ge=0, le=3)
    oral_mucosal_involvement: Optional[int] = Field(None, ge=0, le=3)
    knee_and_elbow_involvement: Optional[int] = Field(None, ge=0, le=3)
    scalp_involvement: Optional[int] = Field(None, ge=0, le=3)
    confidence: float = Field(0.0, ge=0.0, le=1.0)
    summary: str = ""


# ---------------------------------------------------------------------------
# Authentication
# ---------------------------------------------------------------------------

class AuthRequest(BaseModel):
    """Request body for POST /auth/signup and POST /auth/login."""

    email: str
    password: str


class AuthResponse(BaseModel):
    """Response body for successful signup / login."""

    access_token: str
    token_type: str = "bearer"
