"""
History routes for DermaDx AI.

Endpoints:
  GET /history        — paginated list of the authenticated user's predictions
  GET /history/{id}   — full prediction record by UUID
"""

import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db import get_db
from backend.models_db import Prediction, User
from backend.schemas import DiagnosisEntry, HistoryListItem, HistoryRecord
from backend.utils.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["history"])


@router.get("/history", response_model=list[HistoryListItem])
async def get_history(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[HistoryListItem]:
    """Return a paginated list of the authenticated user's predictions.

    Results are ordered newest-first (``created_at DESC``).  Only lightweight
    fields are returned — ``feature_vector``, ``top_3``, and
    ``feature_importance`` are excluded from this endpoint.

    Args:
        limit:        Maximum number of records to return (1–200, default 50).
        offset:       Number of records to skip for pagination (default 0).
        current_user: Authenticated ``User`` resolved from the Bearer JWT.
        db:           Async database session.

    Returns:
        List of ``HistoryListItem`` objects, or an empty list if the user has
        no predictions.
    """
    stmt = (
        select(Prediction)
        .where(Prediction.user_id == current_user.id)
        .order_by(Prediction.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    result = await db.execute(stmt)
    rows = result.scalars().all()

    items: list[HistoryListItem] = []
    for row in rows:
        # age is stored inside the JSONB feature_vector column; SQLAlchemy
        # returns JSONB as a Python dict, so we access it directly.
        age = int(row.feature_vector["age"])
        items.append(
            HistoryListItem(
                id=str(row.id),
                created_at=row.created_at,
                age=age,
                prediction=row.prediction,
                confidence=row.confidence,
            )
        )

    return items


@router.get("/history/{id}", response_model=HistoryRecord)
async def get_history_record(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> HistoryRecord:
    """Return the full prediction record for the given UUID.

    Ownership is verified AFTER fetching the record (prevents timing oracle —
    the response time is the same whether the record exists or belongs to
    another user, because we always fetch first).

    Args:
        id:           String UUID of the prediction record.
        current_user: Authenticated ``User`` resolved from the Bearer JWT.
        db:           Async database session.

    Returns:
        Full ``HistoryRecord`` including ``feature_vector``, ``top_3``,
        ``feature_importance``, and ``model_version``.

    Raises:
        HTTPException: 404 if the record does not exist or the UUID is invalid.
        HTTPException: 403 if the record belongs to a different user.
    """
    # Parse the path parameter as a UUID; invalid format → 404
    try:
        record_uuid = uuid.UUID(id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Record not found")

    stmt = select(Prediction).where(Prediction.id == record_uuid)
    result = await db.execute(stmt)
    prediction: Prediction | None = result.scalar_one_or_none()

    if prediction is None:
        raise HTTPException(status_code=404, detail="Record not found")

    # Ownership check AFTER fetch (Fix #6: compare string representations to
    # avoid UUID vs str type mismatch; prevents timing oracle)
    if str(prediction.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")

    top_3 = [
        DiagnosisEntry(disease=entry["disease"], confidence=entry["confidence"])
        for entry in prediction.top_3
    ]

    return HistoryRecord(
        id=str(prediction.id),
        created_at=prediction.created_at,
        feature_vector=prediction.feature_vector,
        prediction=prediction.prediction,
        confidence=prediction.confidence,
        top_3=top_3,
        feature_importance=prediction.feature_importance,
        model_version=prediction.model_version,
    )
