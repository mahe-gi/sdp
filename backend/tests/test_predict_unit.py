"""
Unit tests for the prediction endpoint.

All tests use a mocked PredictionEngine — no model.pkl required.

Tests:
- POST /predict with valid JWT + valid input returns 200
- Response has correct shape (id, prediction, confidence, top_3, feature_importance, model_version, created_at)
- POST /predict without JWT returns 401
- POST /predict with extra field returns 422
- POST /predict with missing field returns 422
- POST /predict with age=999 (out of range) returns 422
"""

from __future__ import annotations

import pytest
from httpx import AsyncClient

from backend.tests.strategies import make_feature_vector, make_invalid_feature_vector


@pytest.mark.asyncio
async def test_predict_with_valid_input_returns_200(
    test_client: AsyncClient, auth_headers: dict
):
    """POST /predict with valid JWT and valid 34-field input returns 200."""
    resp = await test_client.post(
        "/predict", json=make_feature_vector(), headers=auth_headers
    )
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_predict_response_shape(test_client: AsyncClient, auth_headers: dict):
    """POST /predict response has all required fields with correct types."""
    resp = await test_client.post(
        "/predict", json=make_feature_vector(), headers=auth_headers
    )
    assert resp.status_code == 200
    body = resp.json()

    # Required top-level fields
    assert "id" in body
    assert "prediction" in body
    assert "confidence" in body
    assert "top_3" in body
    assert "feature_importance" in body
    assert "model_version" in body
    assert "created_at" in body

    # Type checks
    assert isinstance(body["id"], str)
    assert isinstance(body["prediction"], str)
    assert isinstance(body["confidence"], float)
    assert isinstance(body["top_3"], list)
    assert len(body["top_3"]) == 3
    assert isinstance(body["feature_importance"], dict)
    assert isinstance(body["model_version"], str)
    assert len(body["model_version"]) == 64

    # top_3 entries have disease and confidence
    for entry in body["top_3"]:
        assert "disease" in entry
        assert "confidence" in entry


@pytest.mark.asyncio
async def test_predict_without_jwt_returns_401(test_client: AsyncClient):
    """POST /predict without Authorization header returns 401."""
    resp = await test_client.post("/predict", json=make_feature_vector())
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_predict_with_extra_field_returns_422(
    test_client: AsyncClient, auth_headers: dict
):
    """POST /predict with an extra unknown field returns 422 (extra='forbid')."""
    payload = make_feature_vector()
    payload["unknown_extra_field"] = 99

    resp = await test_client.post("/predict", json=payload, headers=auth_headers)
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_predict_with_missing_field_returns_422(
    test_client: AsyncClient, auth_headers: dict
):
    """POST /predict with a missing required field returns 422."""
    payload = make_feature_vector()
    del payload["age"]  # Remove a required field

    resp = await test_client.post("/predict", json=payload, headers=auth_headers)
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_predict_with_out_of_range_age_returns_422(
    test_client: AsyncClient, auth_headers: dict
):
    """POST /predict with age=999 (exceeds max of 120) returns 422."""
    payload = make_invalid_feature_vector()  # age=999

    resp = await test_client.post("/predict", json=payload, headers=auth_headers)
    assert resp.status_code == 422
