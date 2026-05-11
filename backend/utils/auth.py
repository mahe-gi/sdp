"""
JWT helpers and FastAPI authentication dependency for DermaDx AI.

Provides:
  - create_token(user_id): issue a signed JWT with 24h expiry
  - verify_token(token): decode and validate JWT; raise HTTP 401 on any failure
  - oauth2_scheme: OAuth2PasswordBearer for extracting Bearer tokens
  - get_current_user(): FastAPI dependency that resolves the authenticated User
"""

import os
from datetime import datetime, timedelta

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db import get_db
from backend.models_db import User

# ---------------------------------------------------------------------------
# Configuration — fail fast if SECRET_KEY is not set in the environment
# ---------------------------------------------------------------------------

SECRET_KEY: str = os.environ["SECRET_KEY"]
ALGORITHM: str = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS: int = 24

# ---------------------------------------------------------------------------
# Password hashing — bcrypt with cost factor 12
# ---------------------------------------------------------------------------

pwd_context = CryptContext(schemes=["bcrypt"], bcrypt__rounds=12, deprecated="auto")

# ---------------------------------------------------------------------------
# OAuth2 scheme — extracts Bearer token from Authorization header
# ---------------------------------------------------------------------------

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


# ---------------------------------------------------------------------------
# Token helpers
# ---------------------------------------------------------------------------


def create_token(user_id: str) -> str:
    """Issue a signed JWT with a 24-hour expiry.

    The ``sub`` claim is set to the string representation of ``user_id``
    (Fix #6: JWT sub claim is the user_id string, not an email or other field).

    Args:
        user_id: The UUID of the authenticated user (as a string).

    Returns:
        A signed JWT string.
    """
    payload = {
        "sub": str(user_id),
        "exp": datetime.utcnow() + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_token(token: str) -> dict:
    """Decode and validate a JWT.

    Raises HTTP 401 on any failure — expired token, invalid signature,
    malformed token, or missing ``sub`` claim.  No leeway is applied.

    Args:
        token: The raw JWT string.

    Returns:
        The decoded payload dict (contains at least ``"sub"``).

    Raises:
        HTTPException: 401 if the token is invalid for any reason.
    """
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={"leeway": 0},
        )
        sub: str | None = payload.get("sub")
        if sub is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token",
            )
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        )


# ---------------------------------------------------------------------------
# FastAPI dependency
# ---------------------------------------------------------------------------


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """FastAPI dependency — resolve the authenticated User from the request JWT.

    Extracts the ``sub`` claim (user_id) from the token, queries the database,
    and returns the ``User`` ORM object.  Raises HTTP 401 if the token is
    invalid or the user no longer exists.

    Args:
        token: Bearer token injected by ``oauth2_scheme``.
        db: Async database session injected by ``get_db``.

    Returns:
        The authenticated ``User`` ORM instance.

    Raises:
        HTTPException: 401 if the token is invalid or the user is not found.
    """
    payload = verify_token(token)
    user_id: str = payload["sub"]

    result = await db.execute(select(User).where(User.id == user_id))
    user: User | None = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        )

    return user
