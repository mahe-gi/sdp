"""
DermaDx AI — application entry point.

Startup sequence (all steps must succeed before the server accepts requests):
  1. Verify feature_schema.json exists and load it via PredictionEngine
  2. Verify model.pkl exists and load it via PredictionEngine
  3. Verify schema has exactly 34 features
  4. Verify DB connectivity (SELECT 1)
  5. Store engine + model_version in app.state and set app.state.ready = True

A readiness gate middleware returns HTTP 503 for ALL requests until startup
completes successfully.  Any startup failure raises RuntimeError — the server
does not start in a degraded state.

Security notes:
  - CORS origins come exclusively from the ALLOWED_ORIGINS env var (no wildcards).
  - HTTPS redirect middleware enforces HTTPS in production (308 redirect).
  - No patient data or JWT values appear in any log entry.
"""

import logging
import os
from pathlib import Path

# Load .env before any module reads os.environ (db.py, utils/auth.py read at import time)
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.httpsredirect import HTTPSRedirectMiddleware

from backend.db import engine as engine_db
from backend.model import PredictionEngine
from backend.routes.analyse_image import router as analyse_image_router
from backend.routes.auth import router as auth_router
from backend.routes.history import router as history_router
from backend.routes.predict import router as predict_router

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# App instance
# ---------------------------------------------------------------------------

app = FastAPI(title="DermaDx AI", version="0.1.0")

# Mark not-ready before startup so the readiness gate blocks all requests
# until the startup event completes successfully.
app.state.ready = False

# ---------------------------------------------------------------------------
# Readiness gate middleware (Fix #5)
# Must be registered BEFORE CORS / HTTPS middlewares so it runs first.
# ---------------------------------------------------------------------------


@app.middleware("http")
async def readiness_gate(request: Request, call_next):
    """Return 503 for all requests until startup completes."""
    if not app.state.ready:
        return JSONResponse(
            status_code=503,
            content={"detail": "Service starting up"},
        )
    return await call_next(request)


# ---------------------------------------------------------------------------
# CORS (Req 6.4) — origins from env var only, no wildcards
# ---------------------------------------------------------------------------

_raw_origins = os.environ.get("ALLOWED_ORIGINS", "").split(",")
allowed_origins = [o.strip() for o in _raw_origins if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# HTTPS redirect (Req 6.3) — only in production, never in local dev.
# In local dev (ENVIRONMENT != "production") this is skipped so that
# CORS preflight OPTIONS requests are not redirected to https://.
# ---------------------------------------------------------------------------

if os.environ.get("ENVIRONMENT") == "production":
    app.add_middleware(HTTPSRedirectMiddleware)

# ---------------------------------------------------------------------------
# Router registration
# ---------------------------------------------------------------------------

app.include_router(auth_router)
app.include_router(predict_router)
app.include_router(history_router)
app.include_router(analyse_image_router)

# ---------------------------------------------------------------------------
# Startup event (Req 6.5, 6.6, 6.7)
# ---------------------------------------------------------------------------


@app.on_event("startup")
async def startup() -> None:
    """Load model + schema, verify DB, then mark the app ready.

    Raises:
        RuntimeError: If any startup step fails — prevents the server from
            accepting requests in a degraded state.
    """
    # Step 1: Verify feature_schema.json exists
    schema_path = Path(__file__).parent / "feature_schema.json"
    if not schema_path.exists():
        logger.error(
            "Startup failed: feature_schema.json not found at %s", schema_path
        )
        raise RuntimeError(f"feature_schema.json not found: {schema_path}")

    # Step 2: Verify model.pkl exists
    model_path = Path(__file__).parent / "model.pkl"
    if not model_path.exists():
        logger.error("Startup failed: model.pkl not found at %s", model_path)
        raise RuntimeError(f"model.pkl not found: {model_path}")

    # Step 3: Initialize PredictionEngine (loads model + schema + computes model_version)
    try:
        engine = PredictionEngine(str(model_path), str(schema_path))
    except Exception as e:
        logger.error(
            "Startup failed: could not load model: %s: %s", type(e).__name__, str(e)
        )
        raise RuntimeError(f"Failed to load model: {e}") from e

    # Verify schema has exactly 34 features
    if len(engine.schema) != 34:
        raise RuntimeError(
            f"feature_schema.json has {len(engine.schema)} features, expected 34"
        )

    # Step 4: Test DB connection
    try:
        async with engine_db.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception as e:
        logger.error(
            "Startup failed: DB connection error: %s: %s", type(e).__name__, str(e)
        )
        raise RuntimeError(f"DB connection failed: {e}") from e

    # Step 5: Store in app state and mark ready
    app.state.engine = engine
    app.state.model_version = engine.model_version
    app.state.ready = True

    logger.info(
        "Startup complete — model_version=%s, schema_features=%d, db=connected",
        engine.model_version,
        len(engine.schema),
    )


# ---------------------------------------------------------------------------
# Global exception handler (Req 6.2, 8.7)
# ---------------------------------------------------------------------------


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch any unhandled exception and return a generic 500 response.

    Logs the exception type and message without including patient data or
    JWT values.
    """
    logger.error("Unhandled exception: %s: %s", type(exc).__name__, str(exc))
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )
