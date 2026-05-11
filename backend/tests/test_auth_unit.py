"""
Unit tests for authentication endpoints.

Tests:
- POST /auth/signup returns 201 with access_token
- POST /auth/signup duplicate email returns 409
- POST /auth/login returns 200 with access_token
- POST /auth/login wrong password returns 401
- POST /auth/login unknown email returns 401
- GET /history without JWT returns 401
"""

from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_signup_returns_201_with_token(test_client: AsyncClient):
    """POST /auth/signup with valid credentials returns 201 with access_token."""
    email = f"test_{uuid.uuid4().hex[:8]}@test.com"
    resp = await test_client.post(
        "/auth/signup", json={"email": email, "password": "TestPass123!"}
    )
    assert resp.status_code == 201
    body = resp.json()
    assert "access_token" in body
    assert body["token_type"] == "bearer"
    assert len(body["access_token"]) > 0


@pytest.mark.asyncio
async def test_signup_duplicate_email_returns_409(test_client: AsyncClient):
    """Second signup with the same email returns 409 Conflict."""
    email = f"test_{uuid.uuid4().hex[:8]}@test.com"
    payload = {"email": email, "password": "TestPass123!"}

    resp1 = await test_client.post("/auth/signup", json=payload)
    assert resp1.status_code == 201

    resp2 = await test_client.post("/auth/signup", json=payload)
    assert resp2.status_code == 409
    assert "already registered" in resp2.json()["detail"].lower()


@pytest.mark.asyncio
async def test_login_returns_200_with_token(test_client: AsyncClient):
    """POST /auth/login with correct credentials returns 200 with access_token."""
    email = f"test_{uuid.uuid4().hex[:8]}@test.com"
    password = "TestPass123!"

    # Sign up first
    signup_resp = await test_client.post(
        "/auth/signup", json={"email": email, "password": password}
    )
    assert signup_resp.status_code == 201

    # Then login
    login_resp = await test_client.post(
        "/auth/login", json={"email": email, "password": password}
    )
    assert login_resp.status_code == 200
    body = login_resp.json()
    assert "access_token" in body
    assert body["token_type"] == "bearer"
    assert len(body["access_token"]) > 0


@pytest.mark.asyncio
async def test_login_wrong_password_returns_401(test_client: AsyncClient):
    """POST /auth/login with wrong password returns 401 with 'Invalid credentials'."""
    email = f"test_{uuid.uuid4().hex[:8]}@test.com"

    # Sign up first
    await test_client.post(
        "/auth/signup", json={"email": email, "password": "CorrectPass123!"}
    )

    # Login with wrong password
    resp = await test_client.post(
        "/auth/login", json={"email": email, "password": "WrongPass999!"}
    )
    assert resp.status_code == 401
    assert resp.json()["detail"] == "Invalid credentials"


@pytest.mark.asyncio
async def test_login_unknown_email_returns_401(test_client: AsyncClient):
    """POST /auth/login with unknown email returns 401 with 'Invalid credentials'."""
    resp = await test_client.post(
        "/auth/login",
        json={
            "email": f"nonexistent_{uuid.uuid4().hex}@test.com",
            "password": "SomePass123!",
        },
    )
    assert resp.status_code == 401
    assert resp.json()["detail"] == "Invalid credentials"


@pytest.mark.asyncio
async def test_protected_endpoint_without_jwt_returns_401(test_client: AsyncClient):
    """GET /history without a JWT returns 401."""
    resp = await test_client.get("/history")
    assert resp.status_code == 401
