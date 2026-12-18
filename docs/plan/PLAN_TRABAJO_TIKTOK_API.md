# Plan de Trabajo — App de Programación para TikTok (Content Posting API)

**Versión:** 2.1 · **Fecha:** 18 de diciembre de 2026  
**Última actualización:** 18 de diciembre de 2026 — selección múltiple de insumos (Sprint 2) y programación conjunta en un mismo slot (Sprint 3).  
**Plataforma:** TikTok (Content Posting API — Direct Post)  
**Stack:** React + Vite + Tailwind CSS · Backend FastAPI · TikTok Content Posting API v2  
**Página/Cuenta:** Perfil de TikTok del usuario autorizado (video.publish scope)  
**Estado:** Todos los sprints completados (Sprint 1 a 5)

---

## 1. Objetivo

Reemplazar el flujo manual de publicación en TikTok por una **SPA** donde el usuario:

1. Autoriza la app mediante **TikTok Login Kit** (scope `video.publish`).
2. Sube uno o varios videos (MP4, H.264, requisitos de TikTok) y los marca individualmente o con **Seleccionar todos**.
3. Consulta la **información del creador** (Query Creator Info) para mostrar privacidad y opciones de interacción disponibles.
4. Selecciona días y horas en un calendario semanal/mensual; al programar un slot se publican **todos los videos marcados** en esa misma fecha/hora.
5. Asigna video(s) y caption a cada horario, con nivel de privacidad y configuración de duet/comment/stitch.
6. Publica directamente en TikTok mediante **Content Posting API** (Direct Post), sin que el usuario abra TikTok.
7. Rastrea el estado de cada publicación (`publish_id`) hasta `PUBLISH_COMPLETE`.

> Hasta que la app pase la auditoría de TikTok, cada publicación queda restringida a **visualización privada** (solo visible para la cuenta propietaria).

---

## 2. Prerrequisitos (TikTok Developer Portal)

| Requisito | Descripción |
|-----------|-------------|
| App registrada | App creada en [TikTok Developer Portal](https://developers.tiktok.com/) |
| Content Posting API | Producto añadido a la app; **Direct Post** activado |
| Scope `video.publish` | Solicitado para la app; usuario debe autorizarlo |
| Access token | Token de usuario válido + open ID (vía Login Kit) |
| Dominio verificado | Si se usa `PULL_FROM_URL`, el dominio/URL prefix debe estar verificado |
| Auditoría pendiente | Todas las publicaciones son privadas hasta aprobar la auditoría |

---

## 3. Arquitectura

```
Navegador (React/Vite/Tailwind)
    │ fetch /api/*
    ▼
Vite dev server ──proxy /api──▶ FastAPI (Python)
                                  │
                                  ├─ tiktok_api.py   (Query Creator Info,
                                  │                  Post Video Init,
                                  │                  Send Video File,
                                  │                  Fetch Post Status,
                                  │                  OAuth / token management)
                                  ├─ .env (CLIENT_KEY, CLIENT_SECRET, REDIRECT_URI)
                                  └─ TikTok Content Posting API v2
```

### Flujo de publicación por video

1. **OAuth:** Usuario autoriza `video.publish` → access token + open ID.
2. **Query Creator Info:** `POST /v2/post/publish/creator_info/query/` → obtiene opciones de privacidad, duet, comment, stitch, duración máxima.
3. **Inicializar post:** `POST /v2/post/publish/video/init/` con `post_info` (título/caption, privacidad, duet, comment, stitch, cover timestamp) y `source_info` (FILE_UPLOAD o PULL_FROM_URL).
4. **Subir archivo (si FILE_UPLOAD):** `PUT` al `upload_url` con `Content-Range` headers (chunks de hasta 64 MB en un solo envío).
5. **Consultar estado:** `POST /v2/post/publish/status/fetch/` con `publish_id` hasta `PUBLISH_COMPLETE`.

---

## 4. Modelo de datos

```ts
type TikTokUser = {
  open_id: string;
  username: string;
  nickname: string;
  avatar_url: string;
  access_token: string;   // nunca al cliente; solo backend
  scopes: string[];       // incluye 'video.publish'
};

type CreatorInfo = {
  privacy_level_options: string[]; // ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"]
  comment_disabled: boolean;
  duet_disabled: boolean;
  stitch_disabled: boolean;
  max_video_post_duration_sec: number;
};

type VideoAsset = {
  id: string;
  name: string;
  size: number;
  type: string;           // video/mp4
  previewUrl: string;
  meetsTiktokReqs: boolean; // H.264, MP4, dentro de límites
};

type ScheduledPost = {
  id: string;             // local id
  videoId: string;
  publishAt: string;      // ISO string (fecha + hora)
  caption: string;
  privacyLevel: string;   // de privacy_level_options
  disableDuet: boolean;
  disableComment: boolean;
  disableStitch: boolean;
  videoCoverTimestampMs: number;
  publishId?: string;     // TikTok publish_id tras init
  uploadUrl?: string;     // si FILE_UPLOAD
  status: 'pending' | 'uploading' | 'processing' | 'published' | 'failed' | 'private';
  error?: string;
};
```

Un **slot = una publicación real en TikTok**. Mismo video en 3 slots = 3 publicaciones con `publish_id` distintos.

**Selección múltiple (v2.1):** el store mantiene `selectedVideoIds: string[]` persistido en `localStorage` (`tiktok_publisher_selected_video_ids`, con compatibilidad con la clave anterior de un solo video). `selectedVideoId` se deriva del primero de la selección para los flujos de un solo video (CSV). `schedulePosts(videoIds, publishAt)` genera un `ScheduledPost` por video marcado con idéntico `publishAt`; `resolveVideoIdsForSchedule` decide si se programa la selección completa o solo el video arrastrado cuando este queda fuera de la selección.

---

## 5. Estructura de carpetas

```
src/
  App.tsx, main.tsx, index.css, store.tsx  # selectedVideoIds, schedulePosts, resolveVideoIdsForSchedule
  components/
    Header.tsx
    TikTokAuth.tsx          # OAuth login, token estado
    CreatorInfoPanel.tsx    # Query Creator Info resultados
    PrivacyWarningBanner.tsx # Advertencia pre-auditoría
    UploadView.tsx          # SPRINT 2 · INSUMOS: arrastre, cola, biblioteca en lista y "Seleccionar todos"
    VideoDraggable.tsx      # Fila arrastrable: casilla, miniatura, tamaño + id corto y eliminar
    MultiSelectSchedule.test.tsx # Selección múltiple y programación conjunta (4 pruebas)
    CsvImportCard.tsx       # CSV como insumo (importación de fechas)
    CalendarView.tsx        # SPRINT 3 · CALENDARIO: Mes/Hora + Semana/Hoy; schedulePosts para selección múltiple
    CalendarDropZone.tsx    # Zona de soltar por slot día-hora
    WeekView.tsx            # Grilla semanal 7×15
    DayView.tsx             # Agenda del día (Hoy)
    TimeSlotPicker.tsx
    ScheduledListView.tsx   # Lista filtrable de programadas
    SlotAssignment.tsx      # video + caption + privacidad + duet/comment/stitch
    ScheduleReview.tsx      # resumen + botón publicar + polling
    PublishProgress.tsx     # estado por publish_id
    OccupiedSlotsView.tsx   # Slots ocupados: lista por día+hora con estados y acciones
  hooks/
    useCalendarSelection.ts
  lib/
    authStore.ts            # Zustand: estado de conexión con TikTok
    dateUtils.ts            # date-fns (Semana, Mes, Hoy, getHourKey)
    indexedDB.ts            # Persistencia local de videos y archivos pendientes
  test/
    audit/
      testData.ts           # generadores de datos de prueba sintéticos
      consistency.test.ts   # auditoría de consistencia store ↔ IndexedDB ↔ localStorage
      stress.test.ts        # auditoría de stress: volumen alto y concurrencia
      resilience.test.ts    # auditoría de resiliencia: fallos y recuperación
server/
  main.py                   # FastAPI: endpoints /api/*
  tiktok_api.py             # lógica TikTok Content Posting API
  oauth.py                  # Login Kit: authorize, callback, token refresh
  schemas.py                # Validación Pydantic
  exceptions.py             # Manejadores globales de excepción
  storage.py                # Persistencia opcional en JSON
  video_api.py              # Gestión y validación MP4/H.264
scripts/
  generar_pdfs_final.py     # Generador de PDFs para docs/plan y docs/sprints
```

Dependencias frontend: `react`, `react-dom`, `vite`, `typescript`, `tailwindcss`, `date-fns`, `lucide-react`, `zustand`.  
Backend (`requirements.txt`): `fastapi`, `uvicorn`, `requests`, `python-dotenv`, `pydantic`.

---

## 6. Backend — endpoints

| Método | Ruta | Función |
|--------|------|---------|
| `GET` | `/api/health` | Health check del servicio (`{"status": "ok"}`) |
| `GET` | `/api/auth/url` | URL de autorización TikTok (Login Kit, scope `video.publish`) con PKCE |
| `GET` | `/api/auth/callback` | Callback OAuth: valida state, intercambia code por token, redirige a la SPA |
| `GET` | `/api/auth/status` | Estado de token: válido, expiración, scopes (sin exponer el token) |
| `POST` | `/api/auth/logout` | Borra el token del backend y cierra sesión |
| `GET` | `/api/creator-info` | Llama `creator_info/query` de TikTok; devuelve opciones de privacidad/interacción |
| `GET` | `/api/videos` | Videos locales subidos |
| `POST` | `/api/videos` | Subir video (multipart; validar MP4/H.264) |
| `DELETE` | `/api/videos/{id}` | Borrar video local |
| `GET` | `/api/scheduled` | Posts programados (con publish_id y status de TikTok) |
| `POST` | `/api/schedule` | Inicializar post en TikTok (`/v2/post/publish/video/init/`); si FILE_UPLOAD, devuelve upload_url |
| `PUT` | `/api/upload/{publish_id}` | Enviar chunks de video al `upload_url` de TikTok (proxy) |
| `POST` | `/api/schedule/status` | Consultar `status/fetch` con publish_id(s) |
| `DELETE` | `/api/schedule/{id}` | Cancelar / marcar como fallido localmente (TikTok no permite borrar programados vía API directa) |

### Resiliencia y manejo de errores
- Manejadores globales de excepción en FastAPI: `OAuthError` → HTTP 400; cualquier error no capturado → HTTP 500 con `{"detail": "Error interno del servidor"}`.
- Validación de respuestas con modelos Pydantic (`HealthResponse`, `AuthUrlResponse`, `AuthStatusResponse`, `LogoutResponse`).
- Documentación automática disponible en `/docs` y esquema OpenAPI en `/openapi.json`.

---

## 7. Refactor de archivos Python

1. `server/main.py`: aplicación FastAPI, CORS, endpoints `/api/*`, `response_model` con schemas Pydantic, registro de manejadores globales de excepción.
2. `server/oauth.py`: flujo Login Kit (authorize, callback, refresh, estado del token), PKCE S256, `TIMEOUT` configurable vía `TIKTOK_REQUEST_TIMEOUT`, persistencia opcional en JSON.
3. `server/schemas.py`: modelos Pydantic para validación de respuestas (`HealthResponse`, `AuthUrlResponse`, `AuthStatusResponse`, `LogoutResponse`, `OAuthErrorDetail`, `CreatorInfoResponse`, `SchedulePostRequest`, `SchedulePostResponse`, `PublishStatusResponse`, `ScheduleListResponse`, `UploadChunkRequest`).
4. `server/exceptions.py`: manejadores globales de excepción (`OAuthError` → 400, `Exception` → 500).
5. `server/storage.py`: capa de persistencia opcional en JSON (`OAUTH_STORAGE_TYPE=json`) para sobrevivir reinicios del servidor; escritura atómica.
6. `server/tiktok_api.py`: cliente TikTok Content Posting API v2 (`query_creator_info`, `video_init`, `send_video_file`, `status_fetch`).
7. `server/video_api.py`: gestión de videos locales con validación MP4/H.264 (ftyp box, códec avc1).
8. `scripts/register_app.py`: checklist para registrar app en TikTok Developer Portal y activar Content Posting API + Direct Post.

### Variables de entorno adicionales
| Variable | Default | Descripción |
|----------|---------|-------------|
| `TIKTOK_REQUEST_TIMEOUT` | `10` | Segundos de espera para llamadas a TikTok OAuth |
| `OAUTH_STORAGE_TYPE` | `memory` | `memory` (volátil) o `json` (persistente en disco) |
| `OAUTH_STORAGE_PATH` | `.oauth_storage.json` | Ruta del archivo de persistencia JSON |

---

## 8. Interfaz (SPA)

### Header
- Logo "TT / TikTok Publisher" + menú de navegación (`Calendario`, `Hoy`, `Asignar`, `Revisar`, `Videos`, `Programadas`, **Slots ocupados**) con estilo en azul marino `#1E3A8A`.
- Estado de autenticación TikTok: "Conectado · <open_id>" o "Conectar a TikTok".
- Badge de scope `video.publish`: OK o faltante.

### Contenido (debajo del Header, diseño en dos columnas sobre fondo `#F4F6FA`)

1. **Autenticación TikTok** — botón "Conectar a TikTok"; redirige a Login Kit; vuelve con access token.
2. **Información del creador** — tras conectar, llama Query Creator Info y muestra: cuenta de destino, opciones de privacidad, duet/comment/stitch disponibles, duración máxima de video.
3. **Columna izquierda (`SPRINT 2 · INSUMOS` + `QuickDock` + `CSV como insumo`)**:
   - **1. Subir videos** (`UploadView.tsx`): texto introductorio, zona de arrastre con icono de nube y botón carpeta, cola `Lista para subir` y sección `VIDEOS DISPONIBLES` rediseñada como **lista de una sola columna**: casilla por video, miniatura, nombre truncado, tamaño con un decimal + `id` corto, icono de eliminar, casilla **Seleccionar todos** (estado indeterminado) y pie `N videos listos para asignar`. Las filas [`VideoDraggable`](src/components/VideoDraggable.tsx) siguen siendo arrastrables (eventos de mouse, robusto con `<video>`).
   - **Promoción de pendientes**: al hacer clic en un video de "Lista para subir", `promotePendingFile(id)` lo mueve a "Videos Disponibles" (IndexedDB + estado) y lo selecciona automáticamente, listo para arrastrar al calendario.
   - **Selección múltiple**: marcar casillas o "Seleccionar todos" deja `selectedVideoIds` listo para programar; al hacer clic en una fila se selecciona solo ese video.
   - **Persistencia local**: videos y cola pendiente en `IndexedDB` (`src/lib/indexedDB.ts`, `DB_VERSION = 2`), junto con `selectedVideoIds` (multi-selección), `selectedVideoId` (por compatibilidad) y `scheduledPosts` en `localStorage` (`src/store.tsx`) para sobrevivir recargas de página.
   - **Barra rápida (`QuickDock`)**: acceso directo por iconos a Calendario, Hoy, Asignar, Revisar, Videos, Programadas y **Slots ocupados**.
   - **CSV como insumo** (`CsvImportCard.tsx`): importación de archivos `.csv` para recuperar fechas de publicación.
4. **Columna derecha (`SPRINT 3 · CALENDARIO` — `2. Selección de fechas y horas`)**:
   - Indicador de estado de conexión con TikTok, botones de actualización y salto a hoy, y selector de 3 iconos (**Semana**, **Mes**, **Hoy**).
   - Vista Mes en tarjetas redondeadas **48×48 px** (`LUN`–`DOM`, `01`–`31`), resaltado del día actual, contador de publicaciones y **popover flotante de horas** al pasar el cursor, hacer clic o arrastrar un video sobre un día.
   - **Popover de horas:** solo 4 franjas (08:00, 09:00, 10:00, 11:00) en columna vertical, sin textos de cabecera, marco que se ajusta al contenido (`min-w-fit`).
   - **Drag & Drop basado en mouse:** robusto con elementos `<video>`; el `mouseup` global en `CalendarView` procesa el drop usando el último `dropTargetSlot`.
    - **Programación conjunta (v2.1):** al hacer clic o soltar en un día/hora se llama `schedulePosts(videoIds, publishAt)`: se crea un `ScheduledPost` por cada video seleccionado con la misma fecha/hora. Si el video arrastrado no está marcado, se programa solo ese. El contador del día y los chips del slot reflejan todas las publicaciones generadas.
5. **Asignación y revisión** — tabla `Día | Hora | Video | Caption | Privacidad | Duet | Comment | Stitch | Estado` con:
   - select de nivel de privacidad (de `privacy_level_options`),
   - checkboxes duet/comment/stitch (respetando `disabled` del creador),
   - campo de timestamp de portada (cover thumbnail),
   - resumen y botón "Enviar a TikTok".
6. **Progreso de publicación** — barra por publish_id: `pending → uploading → processing → published (private)`.
7. **Lista de programados** — listado filtrable (Todas / Pendientes / Publicadas) con estado y acciones.
8. **Slots ocupados** — lista de todos los horarios del calendario que ya tienen publicaciones asignadas, agrupados por día y hora, con nombre del video, fecha/hora completa, estado y acciones (cambiar estado / eliminar) por publicación.
9. **Advertencia de restricción privada** — banner visible cuando el usuario está autenticado, recordando que las publicaciones son privadas hasta aprobar la auditoría de TikTok.

---

## 9. Fases y estimación

| Fase | Tareas | Entregable | Días |
|------|--------|------------|------|
| 0 · Base | Vite, TS, Tailwind, proxy `/api`, `.env.example`, README | Proyecto corriendo | 0.5 |
| 1 · OAuth TikTok | Login Kit, intercambio de code, almacenamiento de token | Usuario conectado, token válido | 1 |
| 2 · Creator Info | `creator_info/query`, panel de opciones de privacidad/interacción | Panel renderizado con datos reales | 1 |
| 3 · Backend TikTok | `video/init`, `send video file`, `status/fetch`, storage | Endpoints funcionando con curl | 2 |
| 4 · Videos | Upload MP4/H.264, lista, miniatura, borrado | Gestión de videos | 1 |
| 5 · Calendario | Semana/Mes/Hoy, selección de días y horas, programación conjunta de videos marcados | Selección interactiva y slots con varias publicaciones | 2 |
| 6 · Asignación | Tabla slot↔video, caption, privacidad, duet/comment/stitch | Borrador completo | 1.5 |
| 7 · Publicación | POST video/init, PUT chunks, status polling, resultados | Flujo end-to-end TikTok | 2 |
| 8 · Calidad | Tests, QA, responsive, docs, checklist de release | Release v1 | 1.5 |
| **Total** | | | **~12.5 días** |

---

## 10. Criterios de aceptación

- [ ] Usuario se autentica con TikTok y obtiene access token con scope `video.publish`.
- [ ] Query Creator Info devuelve `privacy_level_options`, `comment_disabled`, `duet_disabled`, `stitch_disabled`, `max_video_post_duration_sec`.
- [ ] Subir video MP4/H.264 válido; rechazar archivos que no cumplan requisitos de TikTok.
- [ ] Crear slot: asignar video + caption + nivel de privacidad + opciones de interacción.
- [ ] Inicializar post en TikTok: recibe `publish_id` y (si FILE_UPLOAD) `upload_url`.
- [ ] Subir chunks de video al `upload_url` con `Content-Range` headers.
- [ ] Consultar estado con `publish_id` hasta `PUBLISH_COMPLETE`.
- [ ] Hasta auditoría: todas las publicaciones marcan estado `private` (solo visible al propietario).
- [ ] Calendario distingue posts pendientes, publicados y fallidos.
- [ ] INSUMOS permite marcar varios videos (o "Seleccionar todos") y al programar un slot se crea una publicación por video marcado con la misma fecha/hora.
- [ ] Ningún access token se expone al frontend ni al bundle.
- [ ] Manejo de errores: token vencido, límite de tasa, video demasiado grande, dominio no verificado.
- [ ] Vista Slots ocupados lista todos los horarios ocupados con estados y acciones por publicación.
- [ ] Suite de auditoría frontend (consistencia, stress, resiliencia) pasa en verde con datos de prueba sintéticos.

---

## 11. Riesgos y mitigaciones

| Riesgo | Prob. | Impacto | Mitigación |
|--------|-------|---------|------------|
| Token expira | Alta | Alto | Refresh token vía Login Kit; re-autenticar si falla |
| App no aprobada por auditoría | Alta | Alto | Todas las publicaciones privadas; avisar al usuario claramente |
| Dominio no verificado (PULL_FROM_URL) | Media | Medio | Usar FILE_UPLOAD por defecto; documentar verificación de dominio |
| Video no cumple requisitos (H.264, MP4, tamaño) | Media | Alto | Validar antes de subir; mensajes de error claros |
| Límite de tasa de TikTok API | Media | Medio | Backoff exponencial; caché de estados; no reintentar ciegamente |
| Exposición de access token | Baja | Crítico | Token solo en backend; nunca en bundle ni localStorage del cliente |

---

## 12. Entregables finales

1. Proyecto Vite + React + TS + Tailwind en `src/`.
2. Backend FastAPI en `server/` con `.env.example` (CLIENT_KEY, CLIENT_SECRET, REDIRECT_URI — sin secretos versionados).
3. `server/tiktok_api.py`, `server/oauth.py`, `server/video_api.py`, `server/schemas.py`, `server/exceptions.py`, `server/storage.py` — capa completa de backend.
4. Flujo OAuth completo: autorización → callback → token → refresh.
5. Panel de Query Creator Info con opciones de privacidad e interacción.
6. Subida de videos MP4/H.264 con arrastre desde equipo, biblioteca en lista de filas arrastrables, casillas y "Seleccionar todos", importación CSV y persistencia local en IndexedDB + `localStorage`.
7. Calendario Semana/Mes/Hoy rediseñado en tarjetas con despliegue flotante de horas (`08:00`–`22:00`) al pasar el cursor, hacer clic o arrastrar un video sobre un día; programación de todos los videos marcados en el mismo slot mediante `schedulePosts`.
8. Tabla de asignación con privacidad, duet, comment, stitch, cover timestamp.
9. Flujo end-to-end: `video/init` → subida de chunks → `status/fetch` → `PUBLISH_COMPLETE`.
10. Manejo de restricción de visualización privada (pre-auditoría) con banner visible en UI.
11. `README.md` con arranque, registro de app en TikTok, OAuth, endpoints.
12. Checklist de release (`docs/release/CHECKLIST_RELEASE.md`) y guía de renovación de token (`docs/release/GUIA_RENOVACION_TOKEN.md`).
13. Pruebas unitarias (Vitest: 49 pruebas en 12 archivos, incluida `MultiSelectSchedule.test.tsx`; pytest: 35 pruebas) y de integración (requests-mock) pasando.
14. Suite de auditoría frontend (`src/test/audit/`): `consistency.test.ts` (store↔IndexedDB↔localStorage), `stress.test.ts` (volumen alto y concurrencia), `resilience.test.ts` (fallos y recuperación) — con datos de prueba sintéticos, 16 pruebas en verde, 0 errores.
15. Vista Slots ocupados (`src/components/OccupiedSlotsView.tsx`) con listado por día+hora, estados y acciones por publicación, integrada en Header y QuickDock.

---

## 13. Pruebas

| Nivel | Herramienta | Alcance |
|-------|-------------|---------|
| Unitarias | Vitest / pytest | Fechas, OAuth flow, validación de video, mapeo a endpoints TikTok |
| Integración | requests-mock / MSW | Endpoints `/api/auth/*`, `/api/creator-info`, `/api/schedule`, `/api/schedule/status` |
| E2E | Playwright | Conectar TikTok (mock), subir video, crear slot, publicar, consultar estado |
| Manual | TikTok Developer Portal | Verificación real de publicación (modo privado hasta auditoría) |
| Seguridad | Escaneo bundle | Ningún token en `dist/` ni archivos versionados |
| Resiliencia | Scripts Python (localhost:8001) | IndexedDB no disponible, error al abrir, buffer corrupto, store vacío, delete id inexistente |
| Consistencia | Scripts Python (localhost:8001) | State single-use, sin secretos expuestos, seconds_remaining ≥ 0, logout sin token |
| Stress | Scripts Python (localhost:8001) | Carga concurrente (20-30 hilos), sostenido 5s (~2,100 rps), 0 errores |
| Auditoría frontend | Vitest (`src/test/audit/`) | `consistency.test.ts` (5 pruebas: store↔IndexedDB↔localStorage), `stress.test.ts` (5 pruebas: 500/200/1000 registros, mezcla ops, archivo 50 MB), `resilience.test.ts` (6 pruebas: fallos y recuperación) — 0 errores |
| Integración frontend | Vitest + RTL (`src/components/MultiSelectSchedule.test.tsx`) | Selección múltiple: "Seleccionar todos", persistencia de `selectedVideoIds`, programación conjunta por clic y por arrastre, exclusión al desmarcar (4 pruebas en verde) |


---

## 14. Definición de Hecho (DoD) global

Una historia está completa cuando:
1. Está codificada y funciona en desarrollo.
2. Tiene al menos una prueba unitaria asociada pasando.
3. No introduce errores en consola del navegador.
4. Es aceptada por el Product Owner.

Un Sprint está completo cuando:
1. Todas sus historias cumplen su DoD.
2. `npm run build` es exitoso.
3. Se realiza prueba de flujo completo (end-to-end) manual.

---

## 15. Entornos y comandos

```bash
# 1. Entrar a la carpeta del proyecto
cd /Users/jorgeeduardocuellarvelasquez/_SistemasPracticas/_tec-data-marketing-digital/dashboard-publish-tiktok

# 2. Instalar dependencias
npm install

# 3. Iniciar desarrollo
npm run dev   # http://localhost:5174

# 4. Build de producción
npm run build
npm run preview
```

Backend:
```bash
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn server.main:app --reload --port 8001
.venv/bin/python -m pytest tests/ -q
```

---

*Documento basado en la documentación oficial de TikTok Content Posting API (developers.tiktok.com, actualizada 16 de diciembre de 2026).*
