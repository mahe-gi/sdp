"""
End-to-end integration tests for DermaDx AI.

Tests:
- Full signup → login → predict → GET /history → GET /history/{id} flow
- Prediction is persisted in history with matching prediction value
- History is ordered newest-first (two predictions)

Property 10: Prediction Persistence Round-Trip
  Validates: Requirements 4.3, 5.3

Property 12: Model Version Consistency
  Validates: Requirements 8.6
"""

from __future__ import annotations

import asyncio
import uuid

import pytest
from httpx import AsyncClient

from backend.tests.strategies import make_feature_vector


@pytest.mark.asyncio
async def test_full_signup_login_predict_history_flow(test_client: AsyncClient):
    """Full happy path: signup → login → predict → GET /history → GET /history/{id}."""
    email = f"test_{uuid.uuid4().hex[:8]}@test.com"
    password = "TestPass123!"

    # Step 1: Signup
    signup_resp = await test_client.post(
        "/auth/signup", json={"email": email, "password": password}
    )
    assert signup_resp.status_code == 201
    signup_token = signup_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {signup_token}"}

    # Step 2: Login
    login_resp = await test_client.post(
        "/auth/login", json={"email": email, "password": password}
    )
    assert login_resp.status_code == 200
    login_token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {login_token}"}

    # Step 3: Predict
    predict_resp = await test_client.post(
        "/predict", json=make_feature_vector(), headers=headers
    )
    assert predict_resp.status_code == 200
    pred_body = predict_resp.json()
    pred_id = pred_body["id"]

    # Step 4: GET /history — should contain the prediction
    history_resp = await test_client.get("/history", headers=headers)
    assert history_resp.status_code == 200
    items = history_resp.json()
    assert len(items) >= 1
    item_ids = [item["id"] for item in items]
    assert pred_id in item_ids

    # Step 5: GET /history/{id} — full record
    record_resp = await test_client.get(f"/history/{pred_id}", headers=headers)
    assert record_resp.status_code == 200
    record = record_resp.json()
    assert record["id"] == pred_id
    assert "feature_vector" in record
    assert "prediction" in record


@pytest.mark.asyncio
async def test_prediction_persisted_in_history(
    test_client: AsyncClient, auth_headers: dict
):
    """After POST /predict, the record appears in GET /history with matching prediction.

    Property 10: Prediction Persistence Round-Trip
    Validates: Requirements 4.3, 5.3
    """
    fv = make_feature_vector()

    # Make prediction
    predict_resp = await test_client.post("/predict", json=fv, headers=auth_headers)
    assert predict_resp.status_code == 200
    pred_body = predict_resp.json()
    pred_id = pred_body["id"]
    pred_prediction = pred_body["prediction"]
    pred_confidence = pred_body["confidence"]
    pred_model_version = pred_body["model_version"]

    # Retrieve full record via GET /history/{id}
    record_resp = await test_client.get(f"/history/{pred_id}", headers=auth_headers)
    assert record_resp.status_code == 200
    record = record_resp.json()

    # Assert persistence round-trip: all key fields match
    assert record["id"] == pred_id
    assert record["prediction"] == pred_prediction
    assert record["confidence"] == pred_confidence
    assert record["feature_vector"] == fv

    # top_3 should match (compare as list of dicts)
    assert len(record["top_3"]) == len(pred_body["top_3"])
    for stored, original in zip(record["top_3"], pred_body["top_3"]):
        assert stored["disease"] == original["disease"]
        assert stored["confidence"] == original["confidence"]

    # feature_importance should match
    assert record["feature_importance"] == pred_body["feature_importance"]

    # Property 12: Model Version Consistency (Validates: Requirements 8.6)
    assert record["model_version"] == pred_model_version


@pytest.mark.asyncio
async def test_history_ordered_newest_first(
    test_client: AsyncClient, auth_headers: dict
):
    """Two predictions: GET /history returns newest first (created_at DESC).

    Property 9: History Ordering Invariant
    Validates: Requirements 5.1
    """
    fv = make_feature_vector()

    # Make first prediction
    resp1 = await test_client.post("/predict", json=fv, headers=auth_headers)
    assert resp1.status_code == 200
    id1 = resp1.json()["id"]

    # Small delay to ensure different created_at timestamps
    await asyncio.sleep(0.05)

    # Make second prediction
    resp2 = await test_client.post("/predict", json=fv, headers=auth_headers)
    assert resp2.status_code == 200
    id2 = resp2.json()["id"]

    # GET /history — should be ordered newest first
    history_resp = await test_client.get("/history", headers=auth_headers)
    assert history_resp.status_code == 200
    items = history_resp.json()

    # Find positions of our two predictions
    ids = [item["id"] for item in items]
    assert id1 in ids
    assert id2 in ids

    pos1 = ids.index(id1)
    pos2 = ids.index(id2)

    # id2 was created after id1, so it should appear first (lower index)
    assert pos2 < pos1, (
        f"Expected newest prediction (id2) at index {pos2} < {pos1} (id1), "
        f"but history order was: {ids}"
    )
