"""FastAPI application entrypoint for the MIRAGE cyber-deception prototype."""

from contextlib import asynccontextmanager
import logging
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router as api_router
from app.api.ws import router as ws_router
from app.core.config import (
    APP_NAME,
    APP_VERSION,
    DEFAULT_CORS_ORIGINS,
    SIMULATION_MODE,
)
from app.simulation.orchestrator import SimulationOrchestrator

logger = logging.getLogger("mirage")


def create_app() -> FastAPI:
    """Build and configure a fresh MIRAGE FastAPI application instance."""
    orchestrator = SimulationOrchestrator()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.orchestrator = orchestrator
        yield
        await orchestrator.stop_demo_task()

    app = FastAPI(
        title=APP_NAME,
        version=APP_VERSION,
        description=(
            "Self-contained cyber-deception simulation backend. "
            "Never redirects real traffic or scans external networks."
        ),
        lifespan=lifespan,
    )
    # Also attach immediately so unit tests inspecting app.state work pre-lifespan.
    app.state.orchestrator = orchestrator

    app.add_middleware(
        CORSMiddleware,
        allow_origins=DEFAULT_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled backend exception: %s", exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal simulation error occurred. Check backend logs."},
        )

    @app.get("/health", tags=["health"])
    async def health_check() -> dict:
        return {
            "status": "ok",
            "service": APP_NAME,
            "version": APP_VERSION,
            "simulation_mode": SIMULATION_MODE,
            "websocket_clients": orchestrator.ws_manager.connection_count,
        }

    app.include_router(api_router)
    app.include_router(ws_router)
    return app


app = create_app()
