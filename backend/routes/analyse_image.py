"""
Image analysis route for DermaDx AI.

Endpoint:
  POST /analyse-image — accept an uploaded skin photo, send it to Google
  Gemini 2.5 Flash Vision, and return structured feature hints that
  pre-populate the diagnose question flow.

Security notes:
  - Requires a valid JWT (same as /predict).
  - Image bytes are sent directly to Google and are NOT stored on our servers.
  - File type and size are validated before any external call.
  - GOOGLE_API_KEY must be set in the environment; the endpoint returns 503
    if the key is absent.
"""

import json
import logging
import os
import asyncio

import google.generativeai as genai
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from google.api_core.exceptions import GoogleAPIError

from backend.models_db import User
from backend.schemas import ImageFeatureHints
from backend.utils.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["analyse-image"])

# Accepted MIME types
_ACCEPTED_TYPES = {"image/jpeg", "image/png", "image/webp"}
_MAX_BYTES = 10 * 1024 * 1024  # 10 MB

# Gemini model to use — 2.5 Flash supports vision and is free-tier eligible
_MODEL_NAME = "gemini-2.5-flash"

# Retry/backoff configuration for transient Google API errors
_MAX_RETRIES = 3
_INITIAL_BACKOFF = 1.0  # seconds
_BACKOFF_FACTOR = 2.0

# Prompt that instructs the model to return structured JSON
_PROMPT = """\
You are a dermatology image analysis assistant. Examine this skin photo and \
estimate the severity of each visible clinical feature on a 0–3 ordinal scale \
(0 = absent, 1 = slight, 2 = moderate, 3 = severe).

Return ONLY a valid JSON object — no markdown, no explanation, no extra keys:
{
  "erythema": <0-3 or null>,
  "scaling": <0-3 or null>,
  "definite_borders": <0-3 or null>,
  "polygonal_papules": <0-3 or null>,
  "follicular_papules": <0-3 or null>,
  "itching": <0-3 or null>,
  "koebner_phenomenon": <0-3 or null>,
  "oral_mucosal_involvement": <0-3 or null>,
  "knee_and_elbow_involvement": <0-3 or null>,
  "scalp_involvement": <0-3 or null>,
  "confidence": <0.0-1.0>,
  "summary": "<one sentence describing what you see>"
}

Rules:
- Use null for features that cannot be assessed visually \
(e.g. itching, koebner_phenomenon — these require patient input).
- Set confidence to 0.0 if the image is blurry, too dark, or does not \
clearly show skin.
- Never diagnose. Only describe visible features.
"""


@router.post("/analyse-image", response_model=ImageFeatureHints, status_code=200)
async def analyse_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> ImageFeatureHints:
    """Analyse an uploaded skin photo and return visible feature hints.

    Args:
        file: Uploaded image (JPEG, PNG, or WebP, max 10 MB).
        current_user: Authenticated user resolved from Bearer JWT.

    Returns:
        ``ImageFeatureHints`` with ordinal scores for visible features.

    Raises:
        HTTPException 400: Invalid file type or size.
        HTTPException 503: Google API key not configured or call failed.
    """
    api_key = os.environ.get("GOOGLE_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Image analysis is not configured (missing API key).",
        )

    # Validate content type
    content_type = file.content_type or ""
    if content_type not in _ACCEPTED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPEG, PNG, or WebP image.",
        )

    # Read and size-check
    image_bytes = await file.read()
    if len(image_bytes) > _MAX_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Image must be 10 MB or smaller.",
        )

    # Configure the Gemini client
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel(_MODEL_NAME)

    # Build the multipart request: inline image data + text prompt
    image_part = {"mime_type": content_type, "data": image_bytes}

    # Call the Gemini API with retries and exponential backoff for transient errors.
    response = None
    for attempt in range(1, _MAX_RETRIES + 1):
        try:
            response = await asyncio.to_thread(
                model.generate_content,
                [image_part, _PROMPT],
                generation_config=genai.GenerationConfig(
                    max_output_tokens=1024,
                    temperature=0.1,  # low temperature for consistent structured output
                ),
            )
            break
        except GoogleAPIError as exc:
            logger.error("Google Gemini API error (attempt %d/%d): %s: %s", attempt, _MAX_RETRIES, type(exc).__name__, str(exc))
            is_quota = "quota" in str(exc).lower() or "resourceexhausted" in str(exc).lower() or "429" in str(exc)
            if attempt < _MAX_RETRIES:
                backoff = _INITIAL_BACKOFF * (_BACKOFF_FACTOR ** (attempt - 1))
                logger.info("Retrying Gemini call in %.1f seconds (attempt %d)", backoff, attempt + 1)
                await asyncio.sleep(backoff)
                continue
            # Last attempt failed — surface quota errors as 429 with Retry-After where appropriate
            if is_quota:
                retry_after = int(_INITIAL_BACKOFF * (_BACKOFF_FACTOR ** (_MAX_RETRIES - 1)))
                raise HTTPException(
                    status_code=429,
                    detail="Image analysis rate limit exceeded. Please try again later.",
                    headers={"Retry-After": str(retry_after)},
                )
            raise HTTPException(
                status_code=503,
                detail="Image analysis service temporarily unavailable.",
            )
        except Exception as exc:
            logger.error("Unexpected error calling Gemini (attempt %d/%d): %s: %s", attempt, _MAX_RETRIES, type(exc).__name__, str(exc))
            if attempt < _MAX_RETRIES:
                backoff = _INITIAL_BACKOFF * (_BACKOFF_FACTOR ** (attempt - 1))
                logger.info("Retrying Gemini call in %.1f seconds (attempt %d)", backoff, attempt + 1)
                await asyncio.sleep(backoff)
                continue
            raise HTTPException(
                status_code=503,
                detail="Image analysis service temporarily unavailable.",
            )

    raw = response.text.strip() if response.text else ""

    # Strip markdown fences if the model wraps the JSON anyway
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
        raw = raw.strip()

    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        # Gemini sometimes truncates mid-JSON — try to recover by closing the object
        try:
            # Find the last complete key-value pair and close the JSON object
            last_comma = raw.rfind(",")
            if last_comma > 0:
                raw = raw[:last_comma] + "}"
            elif not raw.endswith("}"):
                raw = raw + "}"
            data = json.loads(raw)
        except json.JSONDecodeError:
            logger.error("Gemini returned non-JSON: %s", raw[:200])
            raise HTTPException(
                status_code=503,
                detail="Image analysis returned an unexpected response.",
            )

    # Clamp ordinal values to valid range
    ordinal_keys = [
        "erythema", "scaling", "definite_borders", "polygonal_papules",
        "follicular_papules", "itching", "koebner_phenomenon",
        "oral_mucosal_involvement", "knee_and_elbow_involvement", "scalp_involvement",
    ]
    hints: dict = {}
    for key in ordinal_keys:
        val = data.get(key)
        if val is None:
            hints[key] = None
        else:
            try:
                hints[key] = max(0, min(3, int(val)))
            except (TypeError, ValueError):
                hints[key] = None

    hints["confidence"] = max(0.0, min(1.0, float(data.get("confidence", 0.0))))
    hints["summary"] = str(data.get("summary", ""))[:300]

    return ImageFeatureHints(**hints)
