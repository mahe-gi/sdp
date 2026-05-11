"""
Pytest fixtures for DermaDx AI integration and unit tests.

Key design decisions:
- All async fixtures are session-scoped so they share one event loop.
  This is required because the SQLAlchemy async engine (asyncpg) is created
  at module import time and its connection pool is bound to the first event
  loop. Using a new loop per test causes "Future attached to a different loop"
  errors.
- Uses httpx.AsyncClient with base_url="https://test" to avoid the
  HTTPSRedirectMiddleware (which redirects http:// → https://).
- app.state.ready is set to True so the readiness gate doesn't block requests.
- app.state.engine is replaced with a MagicMock so no model.pkl is needed.
- Unique emails (uuid suffix) prevent test conflicts in the shared Neon DB.
"""

from __future__ import annotations

import asyncio
import os
import uuid
from unittest.mock import MagicMock

import pytest
import pytest_asyncio
from dotenv import load_dotenv
from httpx import ASGITransport, AsyncClient

# Load .env before importing the app (app reads env vars at import time)
load_dotenv()

from backend.main import app  # noqa: E402

# ---------------------------------------------------------------------------
# Schema field names — must match feature_schema.json order (34 fields)
# ---------------------------------------------------------------------------

SCHEMA_FIELDS = [
    "age",
    "family_history",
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
]


def make_mock_engine() -> MagicMock:
    """Create a MagicMock PredictionEngine that returns a fixed prediction result."""
    engine = MagicMock()
    engine.model_version = "a" * 64  # 64-char hex string
    engine.schema = SCHEMA_FIELDS
    engine.predict.return_value = {
        "prediction": "psoriasis",
        "confidence": 0.9231,
        "top_3": [
            {"disease": "psoriasis", "confidence": 0.9231},
            {"disease": "seborrheic_dermatitis", "confidence": 0.0512},
            {"disease": "chronic_dermatitis", "confidence": 0.0187},
        ],
        "feature_importance": {feat: 0.0294 for feat in SCHEMA_FIELDS},
        "model_version": "a" * 64,
    }
    return engine


# ---------------------------------------------------------------------------
# Session-scoped event loop
# Required so the asyncpg connection pool (created at import time) is reused
# across all tests rather than getting a new loop per test.
# ---------------------------------------------------------------------------


@pytest.fixture(scope="session")
def event_loop():
    """Session-scoped event loop shared by all async tests."""
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest_asyncio.fixture(scope="session")
async def mock_engine():
    """Session-scoped fixture that installs a mock PredictionEngine on app.state."""
    engine = make_mock_engine()
    app.state.engine = engine
    app.state.model_version = engine.model_version
    app.state.ready = True
    yield engine
    app.state.ready = False


@pytest_asyncio.fixture(scope="session")
async def test_client(mock_engine):
    """Session-scoped httpx AsyncClient wrapping the FastAPI app.

    Uses base_url="https://test" so the HTTPSRedirectMiddleware doesn't
    redirect requests (it only redirects http:// → https://).
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="https://test") as client:
        yield client


@pytest_asyncio.fixture
async def auth_headers(test_client: AsyncClient):
    """Function-scoped fixture: sign up a unique user and return Authorization headers."""
    email = f"test_{uuid.uuid4().hex[:8]}@test.com"
    password = "TestPass123!"

    resp = await test_client.post(
        "/auth/signup", json={"email": email, "password": password}
    )
    assert resp.status_code == 201, f"Signup failed: {resp.text}"
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
