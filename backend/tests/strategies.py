"""
Test helper functions for DermaDx AI tests.

These are plain Python functions (not Hypothesis strategies) that generate
test data for use in unit and integration tests.
"""

from __future__ import annotations

import uuid


def make_feature_vector() -> dict:
    """Return a valid 34-field feature vector dict.

    All fields are set to valid values:
    - age = 45 (valid: 0–120)
    - all binary fields = 1 (valid: 0–1)
    - all ordinal fields = 2 (valid: 0–3)
    """
    return {
        # Demographic
        "age": 45,
        # Binary clinical features (0 or 1)
        "family_history": 1,
        "erythema": 1,
        "scaling": 1,
        "definite_borders": 1,
        "itching": 1,
        "koebner_phenomenon": 1,
        "polygonal_papules": 1,
        "follicular_papules": 1,
        "oral_mucosal_involvement": 1,
        "knee_and_elbow_involvement": 1,
        "scalp_involvement": 1,
        # Ordinal microscopic features (0–3)
        "melanin_incontinence": 2,
        "eosinophils_in_infiltrate": 2,
        "pnl_infiltrate": 2,
        "fibrosis_of_papillary_dermis": 2,
        "exocytosis": 2,
        "acanthosis": 2,
        "hyperkeratosis": 2,
        "parakeratosis": 2,
        "clubbing_of_rete_ridges": 2,
        "elongation_of_rete_ridges": 2,
        "thinning_of_suprapapillary_epidermis": 2,
        "spongiform_pustule": 2,
        "munro_microabcess": 2,
        "focal_hypergranulosis": 2,
        "disappearance_of_granular_layer": 2,
        "vacuolisation_and_damage_of_basal_layer": 2,
        "spongiosis": 2,
        "saw_tooth_appearance_of_retes": 2,
        "follicular_horn_plug": 2,
        "perifollicular_parakeratosis": 2,
        "inflammatory_mononuclear_infiltrate": 2,
        "band_like_infiltrate": 2,
    }


def make_invalid_feature_vector() -> dict:
    """Return a feature vector with age=999 (out of range, max is 120)."""
    fv = make_feature_vector()
    fv["age"] = 999
    return fv


def make_user_credentials() -> dict:
    """Return a unique user credentials dict with a uuid-suffixed email."""
    return {
        "email": f"test_{uuid.uuid4().hex[:8]}@test.com",
        "password": "TestPass123!",
    }
