"""
Database connection layer for DermaDx AI.

Provides:
  - async SQLAlchemy engine connected to PostgreSQL via DATABASE_URL env var
  - AsyncSessionLocal session factory
  - get_db() async generator dependency for FastAPI route injection
  - engine exported for startup DB connection check in main.py
"""

import os
import ssl

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

DATABASE_URL = os.environ["DATABASE_URL"]

# Neon (and most managed Postgres) requires SSL.
# asyncpg accepts ssl context via connect_args; the query-string ssl params
# are not reliably parsed by asyncpg, so we pass an ssl.SSLContext explicitly.
_ssl_ctx = ssl.create_default_context()

engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    pool_pre_ping=True,
    connect_args={
        "ssl": _ssl_ctx,
        "timeout": 30,          # asyncpg connection timeout in seconds
        "command_timeout": 10,  # asyncpg query timeout in seconds
    },
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db() -> AsyncSession:
    """FastAPI dependency — yields an AsyncSession for the duration of a request.

    Usage:
        @router.post("/predict")
        async def predict(db: AsyncSession = Depends(get_db)):
            ...
    """
    async with AsyncSessionLocal() as session:
        yield session
