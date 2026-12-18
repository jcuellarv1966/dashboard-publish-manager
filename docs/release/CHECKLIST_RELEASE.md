# Checklist de Release — TikTok Publisher MVP

**Versión:** 1.0  
**Fecha:** 18 de diciembre de 2026  
**Estado:** Borrador

---

## 1. Pruebas antes del release

| # | Prueba | Estado | Evidencia |
|---|--------|--------|-----------|
| 1 | `npm run build` exitoso | ☐ | Carpeta `dist/` generada |
| 2 | `npm test` (frontend) pasando | ☐ | 21 tests OK |
| 3 | `npm run test:backend` (backend) pasando | ☐ | 35 tests OK |
| 4 | Build sin errores de consola | ☐ | `npm run build` limpio |
| 5 | No hay secretos en `dist/` | ☐ | `grep -r "TIKTOK_CLIENT_SECRET" dist/` vacío |
| 6 | `.env` no está versionado | ☐ | `.env` en `.gitignore` |
| 7 | Endpoints responden correctamente | ☐ | `curl http://localhost:8000/api/health` |

---

## 2. Seguridad

| # | Ítem | Estado | Observación |
|---|------|--------|-------------|
| 1 | Access token solo en backend | ☐ | Nunca en `localStorage` ni bundle |
| 2 | Token no expuesto en `/api/auth/status` | ☐ | Respuesta sin `access_token` |
| 3 | CORS configurado correctamente | ☐ | Solo `localhost:5174` y `5173` |
| 4 | State de OAuth de un solo uso | ☐ | `validate_state()` consume el state |
| 5 | PKCE S256 implementado | ☐ | `code_challenge_method=S256` |

---

## 3. TikTok Developer Portal

| # | Ítem | Estado | Observación |
|---|------|--------|-------------|
| 1 | App registrada en Developer Portal | ☐ | |
| 2 | Producto Content Posting API añadido | ☐ | |
| 3 | Direct Post activado | ☐ | |
| 4 | Scope `video.publish` solicitado | ☐ | |
| 5 | Redirect URI configurado | ☐ | `http://localhost:8000/api/auth/callback` |
| 6 | Dominio verificado (si PULL_FROM_URL) | ☐ | O usar FILE_UPLOAD por defecto |
| 7 | Credenciales en `.env` (no versionado) | ☐ | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` |

---

## 4. Limitaciones conocidas (pre-auditoría)

| # | Limitación | Mitigación |
|---|------------|------------|
| 1 | Todas las publicaciones son privadas | Aviso visible en UI (PrivacyWarningBanner) |
| 2 | Almacenamiento en memoria volátil | Se pierde al reiniciar el servidor |
| 3 | Sin base de datos | Usar `OAUTH_STORAGE_TYPE=json` para persistencia |
| 4 | Timeout fijo de llamadas a TikTok | Configurable vía `TIKTOK_REQUEST_TIMEOUT` |

---

## 5. Comandos de release

```bash
# 1. Instalar dependencias
npm install
pip install -r requirements.txt

# 2. Ejecutar pruebas
npm test
npm run test:backend

# 3. Build de producción
npm run build
npm run preview

# 4. Iniciar backend
python3 -m uvicorn server.main:app --reload --port 8000

# 5. Verificar endpoints
curl http://localhost:8000/api/health
curl http://localhost:8000/api/auth/status
```

---

## 6. Despliegue

- Frontend: Desplegar `dist/` en hosting estático (Vercel, Netlify, etc.)
- Backend: Desplegar en servidor con Python 3.9+, variables de entorno configuradas
- Proxy: Configurar proxy `/api` hacia el backend en producción

---

*Documento basado en el plan de trabajo y sprints del proyecto TikTok Publisher MVP.*
