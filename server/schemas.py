"""Esquemas Pydantic para validación de request/response (Sprint 1)."""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(default="ok", description="Estado del servicio")


class AuthUrlResponse(BaseModel):
    url: str = Field(..., description="URL de autorización de TikTok")
    state: str = Field(..., description="State de CSRF/PKCE")


class AuthStatusResponse(BaseModel):
    valid: bool = Field(..., description="¿El token es válido y no expirado?")
    open_id: Optional[str] = Field(default=None, description="ID de usuario de TikTok")
    scopes: List[str] = Field(default_factory=list, description="Scopes concedidos")
    scope_ok: bool = Field(default=False, description="¿Tiene el scope requerido?")
    expires_at: Optional[float] = Field(default=None, description="Timestamp de expiración")
    seconds_remaining: int = Field(default=0, ge=0, description="Segundos hasta expiración")


class LogoutResponse(BaseModel):
    status: str = Field(default="ok", description="Resultado del logout")


class OAuthErrorDetail(BaseModel):
    detail: str = Field(..., description="Mensaje de error")

