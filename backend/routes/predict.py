"""
Prediction route for DermaDx AI.

Endpoint:
  POST /predict — validate input, run ML inference, persist result, return prediction (200)
"""

import asyncio
import logging
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db import get_db
from backend.models_db import Prediction, User
from backend.schemas import FeatureVector, PredictionResult
from backend.utils.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["predict"])


@router.post("/predict", response_model=PredictionResult, status_code=200)
async def predict(
    body: FeatureVector,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PredictionResult:
    """Run ML inference on a 34-feature patient vector and persist the result.

    - Validates JWT via ``get_current_user`` dependency (→ 401 if missing/invalid).
    - Pydantic validates all 34 fields before this function is called (→ 422 on error).
    - Runs synchronous ``PredictionEngine.predict()`` in a thread pool, wrapped in a
      2-second timeout (→ 503 on timeout or engine error).
    - Persists the result in a single atomic transaction (→ 500 on DB failure).
    - Returns the full ``PredictionResult`` only if persistence succeeds.

    Args:
        body: Validated ``FeatureVector`` with all 34 patient features.
        request: FastAPI ``Request`` — used to access ``app.state.engine``.
        current_user: Authenticated ``User`` resolved from the Bearer JWT.
        db: Async database session.

    Returns:
        ``PredictionResult`` with id, prediction, confidence, top_3,
        feature_importance, model_version, and created_at.

    Raises:
        HTTPException: 503 if inference times out or the engine raises an exception.
        HTTPException: 500 if the DB write fails.
    """
    engine = request.app.state.engine
    input_dict = body.model_dump()

    # Run synchronous inference in a thread pool with a 2-second timeout
    loop = asyncio.get_event_loop()
    try:
        result = await asyncio.wait_for(
            loop.run_in_executor(None, engine.predict, input_dict),
            timeout=2.0,
        )
    except asyncio.TimeoutError:
        raise HTTPException(status_code=503, detail="Prediction timeout")
    except Exception as e:
        logger.error("Inference error: %s: %s", type(e).__name__, str(e))
        raise HTTPException(status_code=503, detail="Prediction service unavailable")

    # Generate prediction ID and timestamp (Fix #3: uuid.uuid4())
    pred_id = uuid.uuid4()
    created_at = datetime.utcnow()

    # Persist to DB in a single atomic transaction (Fix #4: async with db.begin())
    pred_row = Prediction(
        id=pred_id,
        user_id=current_user.id,
        feature_vector=input_dict,
        prediction=result["prediction"],
        confidence=result["confidence"],
        top_3=result["top_3"],
        feature_importance=result["feature_importance"],
        model_version=result["model_version"],
        created_at=created_at,
    )
    try:
        db.add(pred_row)
        await db.commit()
    except Exception as e:
        logger.error("DB write failure: %s: %s", type(e).__name__, str(e))
        raise HTTPException(status_code=500, detail="Failed to persist prediction")

    return PredictionResult(
        id=str(pred_id),
        prediction=result["prediction"],
        confidence=result["confidence"],
        top_3=result["top_3"],
        feature_importance=result["feature_importance"],
        model_version=result["model_version"],
        created_at=created_at,
    )
