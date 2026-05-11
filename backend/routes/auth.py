"""
Authentication routes for DermaDx AI.

Endpoints:
  POST /auth/signup — create a new clinician account, return JWT (201)
  POST /auth/login  — verify credentials, return JWT (200)
"""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db import get_db
from backend.models_db import User
from backend.schemas import AuthRequest, AuthResponse
from backend.utils.auth import create_token, pwd_context

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def signup(
    body: AuthRequest,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    """Create a new clinician account.

    - Checks for duplicate email → 409 if already registered.
    - Hashes the password with bcrypt (cost factor 12).
    - Inserts the new ``User`` row inside an explicit transaction (Fix #4).
    - Returns a signed JWT with HTTP 201.

    Args:
        body: ``AuthRequest`` containing ``email`` and ``password``.
        db: Async database session.

    Returns:
        ``AuthResponse`` with ``access_token`` and ``token_type``.

    Raises:
        HTTPException: 409 if the email is already registered.
    """
    # Check for duplicate email
    result = await db.execute(select(User).where(User.email == body.email))
    existing: User | None = result.scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    # Hash password with bcrypt cost 12
    password_hash = pwd_context.hash(body.password)

    # Insert user and commit (the session already has an implicit transaction
    # started from the db.execute() call above)
    user = User(
        email=body.email,
        password_hash=password_hash,
        created_at=datetime.utcnow(),
    )
    db.add(user)
    await db.commit()

    token = create_token(str(user.id))
    return AuthResponse(access_token=token, token_type="bearer")


@router.post("/login", response_model=AuthResponse, status_code=status.HTTP_200_OK)
async def login(
    body: AuthRequest,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    """Verify clinician credentials and return a JWT.

    Returns the same generic 401 message whether the email is unknown or the
    password is wrong — never reveals which field is incorrect (Fix #6 / Req 1.3).

    Args:
        body: ``AuthRequest`` containing ``email`` and ``password``.
        db: Async database session.

    Returns:
        ``AuthResponse`` with ``access_token`` and ``token_type``.

    Raises:
        HTTPException: 401 with ``{"detail": "Invalid credentials"}`` on any
            authentication failure.
    """
    _invalid = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid credentials",
    )

    # Look up user by email
    result = await db.execute(select(User).where(User.email == body.email))
    user: User | None = result.scalar_one_or_none()

    # Same error for "user not found" and "wrong password" (Fix #6)
    if user is None or not pwd_context.verify(body.password, user.password_hash):
        raise _invalid

    token = create_token(str(user.id))
    return AuthResponse(access_token=token, token_type="bearer")
