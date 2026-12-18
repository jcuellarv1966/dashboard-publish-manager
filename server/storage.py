"""Capa de persistencia opcional para el estado OAuth (JSON en disco).

Por defecto el backend usa almacenamiento en memoria (volátil). Al establecer
``OAUTH_STORAGE_TYPE=json`` el estado de tokens, states y code_verifiers se
persiste en un archivo JSON para sobrevivir a reinicios del servidor.
"""
from __future__ import annotations

import json
import os
from typing import Any, Dict, Optional, Set


class JsonStorage:
    """Almacenamiento JSON atómico (escritura por archivo temporal + os.replace)."""

    def __init__(self, path: str = ".oauth_storage.json"):
        self.path = path
        self._ensure_file()

    def _ensure_file(self) -> None:
        if not os.path.exists(self.path):
            self._write(
                {
                    "tokens": {},
                    "states": [],
                    "verifiers": {},
                    "current_open_id": None,
                }
            )

    def _read(self) -> Dict[str, Any]:
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if not isinstance(data, dict):
                raise ValueError("Formato de almacenamiento inválido")
            return data
        except (json.JSONDecodeError, ValueError, OSError):
            return {
                "tokens": {},
                "states": [],
                "verifiers": {},
                "current_open_id": None,
            }

    def _write(self, data: Dict[str, Any]) -> None:
        tmp = self.path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        os.replace(tmp, self.path)

    # --- Tokens -----------------------------------------------------------

    def load_tokens(self) -> Dict[str, Any]:
        return self._read().get("tokens", {})

    def save_tokens(self, tokens: Dict[str, Any]) -> None:
        data = self._read()
        data["tokens"] = tokens
        self._write(data)

    # --- States (code_challenge state de PKCE) ---------------------------

    def load_states(self) -> list:
        return list(self._read().get("states", []))

    def save_states(self, states: Set[str]) -> None:
        data = self._read()
        data["states"] = sorted(states)
        self._write(data)

    # --- Code verifiers ---------------------------------------------------

    def load_verifiers(self) -> Dict[str, str]:
        return dict(self._read().get("verifiers", {}))

    def save_verifiers(self, verifiers: Dict[str, str]) -> None:
        data = self._read()
        data["verifiers"] = verifiers
        self._write(data)

    # --- Current open_id --------------------------------------------------

    def load_current_open_id(self) -> Optional[str]:
        return self._read().get("current_open_id")

    def save_current_open_id(self, open_id: Optional[str]) -> None:
        data = self._read()
        data["current_open_id"] = open_id
        self._write(data)
