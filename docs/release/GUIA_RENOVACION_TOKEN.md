# Guía de Renovación de Token — TikTok Publisher

**Fecha:** 18 de diciembre de 2026  
**Versión:** 1.0

---

## 1. Flujo de autenticación (resumen)

La app usa **TikTok Login Kit** con **PKCE (S256)** para obtener un access token:

1. Usuario hace clic en "Conectar a TikTok"
2. Backend genera URL de autorización con `code_challenge` y guarda `code_verifier`
3. Usuario autoriza en TikTok y es redirigido al callback
4. Backend intercambia `code` por `access_token` usando `code_verifier`
5. Token se almacena **solo en el backend** (nunca en el frontend)
6. Frontend consulta estado vía `/api/auth/status` (sin exponer el token)

---

## 2. Expiración del token

- El access token tiene un tiempo de expiración (`expires_in`) devuelto por TikTok
- El backend calcula `expires_at = time.now() + expires_in`
- `/api/auth/status` devuelve `seconds_remaining` (segundos hasta expiración)
- Cuando `seconds_remaining <= 0`, el token se considera inválido

---

## 3. Renovación de token (Refresh Token)

TikTok Login Kit soporta renovación de token mediante `refresh_token`:

### Endpoint involucrado
- `POST https://open.tiktokapis.com/v2/oauth/token/` con `grant_type=refresh_token`

### Función en el backend
`server/oauth.py` → `refresh_access_token(refresh_token)`

### Cómo usar

```python
from server import oauth

# Renovar token vencido
nuevo_token = oauth.refresh_access_token("refresh_token_aquí")
oauth.save_token(nuevo_token)
```

### Flujo recomendado en la app

1. Antes de hacer una llamada a TikTok API, verificar `seconds_remaining`
2. Si `seconds_remaining` es bajo (ej. < 300 segundos), renovar el token
3. Si la renovación falla, pedir al usuario que se vuelva a autenticar

---

## 4. Cuándo solicitar re-autenticación

Debe pedirse al usuario que se vuelva a conectar cuando:

| Situación | Acción |
|-----------|--------|
| Token expirado y refresh falló | Redirigir a `/api/auth/url` |
| Usuario revocó permisos en TikTok | Redirigir a `/api/auth/url` |
| Scope `video.publish` ya no está activo | Redirigir a `/api/auth/url` |
| Error 401 en llamadas a TikTok API | Intentar refresh; si falla, re-autenticar |

---

## 5. Variables de entorno relevantes

| Variable | Default | Descripción |
|----------|---------|-------------|
| `TIKTOK_CLIENT_KEY` | — | Client Key del TikTok Developer Portal |
| `TIKTOK_CLIENT_SECRET` | — | Client Secret del TikTok Developer Portal |
| `TIKTOK_REDIRECT_URI` | `http://localhost:8001/api/auth/callback` | URI de redirección OAuth |
| `TIKTOK_SCOPE` | `video.publish` | Scope solicitado |
| `TIKTOK_REQUEST_TIMEOUT` | `10` | Timeout para llamadas a TikTok (segundos) |

---

## 6. Comandos útiles

```bash
# Verificar estado del token
curl http://localhost:8001/api/auth/status

# Obtener URL de autorización
curl http://localhost:8001/api/auth/url

# Cerrar sesión (borra token del backend)
curl -X POST http://localhost:8001/api/auth/logout

# Health check
curl http://localhost:8001/api/health
```

---

## 7. Notas importantes

- El **access token nunca se expone al frontend**. Solo se expone el estado público (`valid`, `scopes`, `expires_at`, etc.)
- El token se almacena en memoria del backend. Si el servidor se reinicia, se pierde (a menos que se use `OAUTH_STORAGE_TYPE=json`)
- Hasta pasar la auditoría de TikTok, todas las publicaciones son **privadas** (solo visible al propietario)
- El scope requerido es `video.publish`

---

*Documento basado en la documentación oficial de TikTok Content Posting API y Login Kit.*
