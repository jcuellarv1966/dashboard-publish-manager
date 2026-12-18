# dashboard-publish-tiktok

SPA para programar publicaciones en TikTok mediante la Content Posting API (Direct Post).
Stack: React + Vite + Tailwind CSS (frontend) y FastAPI (backend).

## Estructura del repositorio

```
.
├── src/                          Aplicación React (componentes, store, utilidades)
├── docs/
│   ├── plan/                     Plan de trabajo (.md, .pdf) y borrador HTML original
│   ├── sprints/                  Ciclo de sprints (.md, .pdf)
│   ├── analisis/                 Validación de alineación con TikTok API
│   └── capturas/                 Diapositivas del tutorial (PNG) + índice de trazabilidad
├── server/                       Backend FastAPI (OAuth y endpoints /api/*)
├── tests/                        Pruebas unitarias del backend (pytest)
├── scripts/
│   ├── generar_pdfs_final.py     Generador vigente de los PDF (markdown → xhtml2pdf)
│   └── historico/                Versiones anteriores del generador (solo referencia)
├── .env.example                  Plantilla de credenciales TikTok (sin secretos)
├── index.html                    Entrada de Vite
├── package.json                  Dependencias y comandos del frontend
├── vite.config.ts                Configuración de Vite
├── tailwind.config.js            Configuración de Tailwind
└── postcss.config.js             Configuración de PostCSS
```

Los archivos de configuración de Vite/Tailwind permanecen en la raíz porque son
requeridos por el build; `src/` se mantiene sin cambios.

## Backend y autenticación (Sprint 1)

Copiar `.env.example` a `.env` y completar las credenciales del TikTok Developer
Portal. El flujo usa **PKCE (S256)**: `/api/auth/url` genera `code_challenge` y
guarda el `code_verifier`, que se envía en el intercambio del `code`. El token de
acceso nunca se envía al frontend: `/api/auth/status` solo devuelve validez,
scopes y expiración.

Endpoints disponibles:

| Método | Ruta | Función |
|--------|------|---------|
| GET | `/api/health` | Health check del servicio (`{"status": "ok"}`) |
| GET | `/api/auth/url` | URL de autorización TikTok (scope `video.publish`) con PKCE S256 |
| GET | `/api/auth/callback` | Intercambia `code` por token y vuelve a la SPA |
| GET | `/api/auth/status` | Estado del token sin exponer secretos |
| POST | `/api/auth/logout` | Borra el token del backend |

### Resiliencia y manejo de errores
- Manejadores globales de excepción: errores de OAuth → HTTP 400; errores no capturados → HTTP 500 con `{"detail": "Error interno del servidor"}`.
- Validación de respuestas con modelos Pydantic.
- Documentación automática en `/docs` y esquema OpenAPI en `/openapi.json`.

### Variables de entorno adicionales (`.env`)
| Variable | Default | Descripción |
|----------|---------|-------------|
| `TIKTOK_REQUEST_TIMEOUT` | `10` | Segundos de espera para llamadas a TikTok OAuth |
| `OAUTH_STORAGE_TYPE` | `memory` | `memory` (volátil) o `json` (persistente en disco) |
| `OAUTH_STORAGE_PATH` | `.oauth_storage.json` | Ruta del archivo de persistencia JSON |

## Comandos

```bash
# Instalar dependencias
npm install

# Desarrollo (http://localhost:5174)
npm run dev

# Build y vista previa de producción
npm run build
npm run preview

# Pruebas unitarias del frontend (authStore)
npm test

# Backend (terminal aparte, puerto 8001; Vite hace proxy de /api)
python3 -m uvicorn server.main:app --reload --port 8001

# Pruebas unitarias del backend (OAuth y endpoints)
npm run test:backend

# Pruebas de resiliencia, consistencia y stress (backend en localhost:8001)
python3 /tmp/opencode_logs/test_resiliencia_consistencia_stress.py

# Regenerar los PDF (se ejecuta desde la raíz del proyecto)
python3 scripts/generar_pdfs_final.py
```

Para regenerar un documento específico, pasar la ruta de su `.md`:

```bash
python3 scripts/generar_pdfs_final.py docs/plan/PLAN_TRABAJO_TIKTOK_API.md
python3 scripts/generar_pdfs_final.py docs/sprints/SPRINTS_TIKTOK_API.md
```

## Trazabilidad

- Fuente de verdad de cada documento es el `.md` en `docs/`; el `.pdf` es un derivado.
- `generar_pdfs_final.py` ajusta los anchos de las tablas e inyecta los mapas
  conceptuales, por lo que los PDF deben regenerarse con ese script.
- Hasta pasar la auditoría de TikTok, todas las publicaciones son privadas
  (visibles solo para la cuenta propietaria).

## Estado del Sprint 1

| Tarea | Estado | Implementación |
|-------|--------|----------------|
| T-1.1 | Hecha | Vite + React + TS + Tailwind, proxy `/api` en `vite.config.ts`, `.env.example` |
| T-1.2 | Hecha | Estructura `src/` y `server/` |
| T-1.3 | Hecha | `server/oauth.py`: authorize, callback, refresh, estado del token |
| T-1.4 | Hecha | `server/main.py`: `/api/auth/url`, `/callback`, `/status`, `/logout` |
| T-1.5 | Hecha | `src/lib/authStore.ts` (Zustand) |
| T-1.6 | Hecha | `src/components/TikTokAuth.tsx` |
| T-1.7 | Hecha | `Header.tsx` con estado de autenticación y badge de scope |
| T-1.8 | Hecha | `App.tsx`: Header fijo + área de contenido SPA |
| T-1.9 | Hecha | 11 pruebas backend + 3 pruebas frontend (`npm run test:backend`, `npm test`) |
| T-1.10 | Hecha | `server/schemas.py`: modelos Pydantic para validación de respuestas |
| T-1.11 | Hecha | `server/exceptions.py`: manejadores globales de excepción (400/500) |
| T-1.12 | Hecha | `server/storage.py`: persistencia opcional en JSON (`OAUTH_STORAGE_TYPE=json`) |
| T-1.13 | Hecha | Pruebas de resiliencia, consistencia y stress (0 errores, ~2,100 rps) |
