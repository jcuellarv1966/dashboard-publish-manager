"""Manejadores globales de excepciones para la API FastAPI."""
from __future__ import annotations

import logging
from typing import Any

from fastapi import Request
from fastapi.responses import JSONResponse

from server.oauth import OAuthError

logger = logging.getLogger("tiktok-publisher")


def register_exception_handlers(app: Any) -> None:
    """Registra manejadores globales de excepción en la aplicación FastAPI."""

    @app.exception_handler(OAuthError)
    async def oauth_error_handler(_request: Request, exc: OAuthError) -> JSONResponse:
        """Errores OAuth de TikTok (400 controlado)."""
        logger.warning("OAuthError: %s", exc)
        return JSONResponse(status_code=400, content={"detail": str(exc)})

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        _request: Request, exc: Exception
    ) -> JSONResponse:
        """Cualquier error no capturado (500)."""
        logger.exception("Unhandled exception: %s", exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "Error interno del servidor"},
        )
