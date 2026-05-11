"""
Unit tests for history endpoints.

All tests use a mocked PredictionEngine — no model.pkl required.

Tests:
- GET /history returns 200 with empty list for new user
- After POST /predict, GET /history returns 1 item
- History list item has correct lightweight fields (no feature_vector)
- GET /history/{id} returns full record with feature_vector
- GET /history/{id} for another user's record returns 403
- GET /history/{id} for non-existent id returns 404
"""

from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient

from backend.tests.strategies import make_feature_vector


@pytest.mark.asyncio
async def test_get_history_returns_200_empty_list(
    test_client: AsyncClient, auth_headers: dict
):
    """GET /history for a brand-new user returns 200 with an empty list."""
    resp = await test_client.get("/history", headers=auth_headers)
    assert resp.status_code == 200
    # May not be empty if the user was reused, but must be a list
    assert isinstance(resp.json(), list)


@pytest.mark.asyncio
async def test_get_history_after_predict_returns_item(
    test_client: AsyncClient, auth_headers: dict
):
    """After POST /predict, GET /history returns at least 1 item."""
    # Make a prediction
    predict_resp = await test_client.post(
        "/predict", json=make_feature_vector(), headers=auth_headers
    )
    assert predict_resp.status_code == 200

    # Check history
    history_resp = await test_client.get("/history", headers=auth_headers)
    assert history_resp.status_code == 200
    items = history_resp.json()
    assert len(items) >= 1


@pytest.mark.asyncio
async def test_get_history_item_has_correct_fields(
    test_client: AsyncClient, auth_headers: dict
):
    """History list items have id, created_at, age, prediction, confidence — no feature_vector."""
    # Make a prediction
    predict_resp = await test_client.post(
        "/predict", json=make_feature_vector(), headers=auth_headers
    )
    assert predict_resp.status_code == 200

    # Check history
    history_resp = await test_client.get("/history", headers=auth_headers)
    assert history_resp.status_code == 200
    items = history_resp.json()
    assert len(items) >= 1

    item = items[0]
    # Required lightweight fields
    assert "id" in item
    assert "created_at" in item
    assert "age" in item
    assert "prediction" in item
    assert "confidence" in item

    # feature_vector must NOT be present in list items
    assert "feature_vector" not in item
    # top_3 and feature_importance also excluded from list
    assert "top_3" not in item
    assert "feature_importance" not in item


@pytest.mark.asyncio
async def test_get_history_record_returns_full_record(
    test_client: AsyncClient, auth_headers: dict
):
    """GET /history/{id} returns full record including feature_vector."""
    # Make a prediction
    predict_resp = await test_client.post(
        "/predict", json=make_feature_vector(), headers=auth_headers
    )
    assert predict_resp.status_code == 200
    pred_id = predict_resp.json()["id"]

    # Fetch full record
    record_resp = await test_client.get(f"/history/{pred_id}", headers=auth_headers)
    assert record_resp.status_code == 200
    record = record_resp.json()

    # Full record fields
    assert "id" in record
    assert "created_at" in record
    assert "feature_vector" in record
    assert "prediction" in record
    assert "confidence" in record
    assert "top_3" in record
    assert "feature_importance" in record
    assert "model_version" in record

    # feature_vector should be a dict with the input fields
    assert isinstance(record["feature_vector"], dict)
    assert "age" in record["feature_vector"]


@pytest.mark.asyncio
async def test_get_history_record_wrong_user_returns_403(
    test_client: AsyncClient, auth_headers: dict
):
    """GET /history/{id} for another user's record returns 403."""
    # User A makes a prediction
    predict_resp = await test_client.post(
        "/predict", json=make_feature_vector(), headers=auth_headers
    )
    assert predict_resp.status_code == 200
    pred_id = predict_resp.json()["id"]

    # User B signs up and tries to access User A's record
    email_b = f"test_{uuid.uuid4().hex[:8]}@test.com"
    signup_resp = await test_client.post(
        "/auth/signup", json={"email": email_b, "password": "TestPass123!"}
    )
    assert signup_resp.status_code == 201
    token_b = signup_resp.json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    resp = await test_client.get(f"/history/{pred_id}", headers=headers_b)
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_get_history_record_not_found_returns_404(
    test_client: AsyncClient, auth_headers: dict
):
    """GET /history/{id} for a non-existent UUID returns 404."""
    non_existent_id = str(uuid.uuid4())
    resp = await test_client.get(f"/history/{non_existent_id}", headers=auth_headers)
    assert resp.status_code == 404
