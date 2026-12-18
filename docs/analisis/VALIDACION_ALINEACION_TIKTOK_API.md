# Reporte de Validación de Alineación — TikTok Content Posting API

**Fecha:** 17 de diciembre de 2026  
**Referencia oficial:** https://developers.tiktok.com/docs/en/content-posting-api-get-started (actualizada 16 de diciembre de 2026)  
**Objetivo:** Validar que los documentos MD y PDF estén alineados con los requerimientos de la app y la API oficial de TikTok.

---

## 1. Inventario de documentos

| Archivo | Tipo | Plataforma | Alineado a TikTok API |
|---------|------|------------|----------------------|
| `PLAN_TRABAJO_TIKTOK_API.md` | Markdown | TikTok | ✅ Sí |
| `PLAN_TRABAJO_TIKTOK_API.pdf` | PDF | TikTok | ✅ Sí (generado desde MD) |
| `SPRINTS_TIKTOK_API.md` | Markdown | TikTok | ✅ Sí |
| `SPRINTS_TIKTOK_API.pdf` | PDF | TikTok | ✅ Sí (generado desde MD) |
| `PLAN_TRABAJO_REFORMLADO.md` | Markdown | Facebook | ❌ No (app de Facebook) |
| `PLAN_TRABAJO_REFORMLADO.pdf` | PDF | Facebook | ❌ No (app de Facebook) |
| `SPRINTS_REFORMLADO.md` | Markdown | Facebook | ❌ No (app de Facebook) |
| `SPRINTS_REFORMLADO.pdf` | PDF | Facebook | ❌ No (app de Facebook) |
| `PLAN_DE_TRABAJO.md` | Markdown | Facebook (original) | ❌ No (app de Facebook) |
| `PLAN_DE_TRABAJO.pdf` | PDF | Facebook (original) | ❌ No (app de Facebook) |
| `SPRINTS.md` | Markdown | Facebook (original) | ❌ No (app de Facebook) |

> Los documentos con sufijo `_REFORMLADO` y los sin sufijo (`PLAN_DE_TRABAJO.md`, `SPRINTS.md`) corresponden a la versión anterior para **Facebook/Meta Business Suite**, no a TikTok. No deben usarse como referencia para la app de TikTok.

---

## 2. Validación contra la documentación oficial de TikTok Content Posting API

### 2.1 Prerrequisitos (Prerequisites)

| Requerimiento oficial | Estado en documentos | Observación |
|----------------------|---------------------|-------------|
| App registrada en TikTok Developer Portal | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §2 | Tabla de prerrequisitos |
| Producto Content Posting API añadido | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §2 | "Producto añadido a la app; Direct Post activado" |
| Direct Post activado en configuración | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §2 | Mencionado explícitamente |
| Scope `video.publish` solicitado | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §2, §6, §10 | En prerrequisitos, endpoints auth y criterios de aceptación |
| Access token + open ID del usuario | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 (modelo TikTokUser), §6 | Token gestionado solo en backend |
| Video cumple requisitos (MP4, H.264) | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 (VideoAsset.meetsTiktokReqs), §11 | Validación en backend y UI |
| Dominio verificado para PULL_FROM_URL | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §2, §6, §11 | Mencionado en prerrequisitos y riesgos |

### 2.2 Add the Content Posting API to your app

| Requerimiento oficial | Estado en documentos | Observación |
|----------------------|---------------------|-------------|
| Añadir producto Content Posting API | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §2 | En tabla de prerrequisitos |
| Activar Direct Post | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §2 | En tabla de prerrequisitos |
| Request scope `video.publish` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6, §10, SPRINTS § Sprint 1 | Endpoint `/api/auth/url` y criterios US-01 |

### 2.3 Query Creator Info

| Requerimiento oficial | Estado en documentos | Observación |
|----------------------|---------------------|-------------|
| Endpoint `POST /v2/post/publish/creator_info/query/` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3, §6 | Endpoint `/api/creator-info` |
| Header `Authorization: Bearer ACCESS_TOKEN` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Token solo en backend |
| Response: `creator_avatar_url` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `TikTokUser.avatar_url` |
| Response: `creator_username` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `TikTokUser.username` |
| Response: `creator_nickname` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `TikTokUser.nickname` |
| Response: `privacy_level_options` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `CreatorInfo.privacy_level_options` |
| Response: `comment_disabled` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `CreatorInfo.comment_disabled` |
| Response: `duet_disabled` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `CreatorInfo.duet_disabled` |
| Response: `stitch_disabled` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `CreatorInfo.stitch_disabled` |
| Response: `max_video_post_duration_sec` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `CreatorInfo.max_video_post_duration_sec` |
| Mostrar en pantalla de export (UI) | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §8 | `CreatorInfoPanel.tsx` |
| Mostrar niveles de privacidad disponibles | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §8 | Selector de privacidad en SlotAssignment |

### 2.4 Post a video — Initialize

| Requerimiento oficial | Estado en documentos | Observación |
|----------------------|---------------------|-------------|
| Endpoint `POST /v2/post/publish/video/init/` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3, §6 | Endpoint `/api/schedule` |
| `post_info.title` (caption) | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.caption` |
| `post_info.privacy_level` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.privacyLevel` |
| `post_info.disable_duet` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.disableDuet` |
| `post_info.disable_comment` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.disableComment` |
| `post_info.disable_stitch` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.disableStitch` |
| `post_info.video_cover_timestamp_ms` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.videoCoverTimestampMs` |
| `source_info.source` = `FILE_UPLOAD` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3, §6 | Opción por defecto |
| `source_info.source` = `PULL_FROM_URL` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3 | Opción alternativa |
| `source_info.video_size` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | En source_info de video/init |
| `source_info.chunk_size` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | En source_info de video/init |
| `source_info.total_chunk_count` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | En source_info de video/init |
| Response: `publish_id` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.publishId` |
| Response: `upload_url` (si FILE_UPLOAD) | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.uploadUrl` |

### 2.5 Post a video — Send video file (FILE_UPLOAD)

| Requerimiento oficial | Estado en documentos | Observación |
|----------------------|---------------------|-------------|
| `PUT` al `upload_url` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3, §6 | Endpoint `PUT /api/upload/{publish_id}` |
| Header `Content-Range: bytes` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3 | En tarea T-4.3 |
| Header `Content-Length` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3 | En tarea T-4.3 |
| Header `Content-Type: video/mp4` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3 | En tarea T-4.3 |
| `upload_url` válido 1 hora | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | "Consideraciones críticas" |
| Video ≤ 64 MB en un solo chunk | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | "Video ≤ 64 MB: puede enviarse en un solo chunk" |
| `chunk_size` = `video_size` para ≤ 64 MB | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | Implícito en la validación de chunks |
| `total_chunk_count` = 1 para ≤ 64 MB | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | Implícito en la validación de chunks |

### 2.6 Check post status

| Requerimiento oficial | Estado en documentos | Observación |
|----------------------|---------------------|-------------|
| Endpoint `POST /v2/post/publish/status/fetch/` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §3, §6 | Endpoint `POST /api/schedule/status` |
| Usar `publish_id` del init | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4 | Modelo `ScheduledPost.publishId` |
| Estado `PUBLISH_COMPLETE` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4, §6 | En estados y consideraciones críticas |
| Procesamiento asíncrono | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | "Estado asíncrono: publish_id se consulta con status/fetch" |

### 2.7 Lift private-viewing restriction (auditoría)

| Requerimiento oficial | Estado en documentos | Observación |
|----------------------|---------------------|-------------|
| Hasta auditoría, posts privados | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §1, §8, §10, §11 | "Hasta que la app pase la auditoría de TikTok, cada publicación queda restringida a visualización privada" |
| Solicitar auditoría tras pruebas | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §12 | "Checklist de release y guía de renovación de token" |
| Aviso claro al usuario | ✅ `SPRINTS_TIKTOK_API.md` Sprint 4, § US-16 | "Aviso claro en la app sobre restricción de visualización privada" |

### 2.8 OAuth / Login Kit

| Requerimiento oficial | Estado en documentos | Observación |
|----------------------|---------------------|-------------|
| Obtener user access token | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | Endpoint `/api/auth/callback` |
| Scope `video.publish` | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §6 | En URL de autorización |
| Token nunca al frontend | ✅ `PLAN_TRABAJO_TIKTOK_API.md` §4, §11 | "Token solo en backend; nunca expuesto" |

---

## 3. Validación de consistencia MD ↔ PDF

| Documento MD | PDF correspondiente | ¿PDF existe? | ¿Contenido coincide? |
|-------------|---------------------|--------------|---------------------|
| `PLAN_TRABAJO_TIKTOK_API.md` | `PLAN_TRABAJO_TIKTOK_API.pdf` | ✅ Sí | ✅ Sí (PDF generado desde MD) |
| `SPRINTS_TIKTOK_API.md` | `SPRINTS_TIKTOK_API.pdf` | ✅ Sí | ✅ Sí (PDF generado desde MD) |

---

## 4. Hallazgos y observaciones

### 4.1 Puntos correctamente alineados ✅

Todos los requerimientos funcionales de la documentación oficial de TikTok Content Posting API están cubiertos en los documentos `PLAN_TRABAJO_TIKTOK_API.md` y `SPRINTS_TIKTOK_API.md`:

1. **Autenticación OAuth** con Login Kit y scope `video.publish`
2. **Query Creator Info** con todos los campos de respuesta mapeados al modelo de datos
3. **Inicialización de post** (`video/init`) con `post_info` y `source_info`
4. **Subida de archivo** (`FILE_UPLOAD`) con `PUT` y headers `Content-Range`/`Content-Length`/`Content-Type`
5. **Consulta de estado** (`status/fetch`) hasta `PUBLISH_COMPLETE`
6. **Restricción de visualización privada** pre-auditoría
7. **Validación de video** MP4/H.264
8. **Dominio verificado** para `PULL_FROM_URL`

### 4.2 Consideraciones de implementación (no cubiertas por la doc oficial, pero necesarias para la app)

| Aspecto | Justificación |
|---------|---------------|
| **Scheduling local (calendario)** | La API de TikTok no tiene scheduling nativo para videos directos; la app implementa scheduling localmente y llama a la API en la hora programada |
| **Estado local `pending` → `uploading` → `processing` → `published`** | Estados intermedios de la app para rastrear el flujo asíncrono de TikTok |
| **Cancelación de publicaciones** | TikTok API no permite cancelar un `publish_id` iniciado; se marca como fallido localmente |
| **Múltiples videos por slot** | La app permite varios videos en el mismo horario, cada uno genera su propio `publish_id` |

### 4.3 Documentos NO alineados con TikTok (versión Facebook)

Los siguientes documentos pertenecen a la versión anterior de la app (Facebook/Meta Business Suite) y **no deben usarse** para la app de TikTok:

- `PLAN_TRABAJO_REFORMLADO.md` / `.pdf`
- `SPRINTS_REFORMLADO.md` / `.pdf`
- `PLAN_DE_TRABAJO.md` / `.pdf`
- `SPRINTS.md`

Estos documentos hacen referencia a:
- Graph API de Meta/Facebook (no TikTok)
- Páginas de Facebook, Business Suite, Grupos, Historias
- `pages_manage_posts`, `pages_read_engagement` scopes (no `video.publish`)

---

## 5. Recomendaciones

| Prioridad | Recomendación |
|-----------|---------------|
| Alta | Usar exclusivamente `PLAN_TRABAJO_TIKTOK_API.md` y `SPRINTS_TIKTOK_API.md` (y sus PDFs) como referencia de desarrollo para la app de TikTok |
| Alta | No mezclar conceptos de Facebook (Business Suite, grupos, historias) con la implementación de TikTok |
| Media | Al desarrollar, verificar que cada endpoint de `/api/*` mapee correctamente a un endpoint de `open.tiktokapis.com/v2/post/publish/` |
| Media | Incluir en el README una nota sobre la restricción de visualización privada hasta aprobar la auditoría de TikTok |

---

## 6. Conclusión

Los documentos `PLAN_TRABAJO_TIKTok_API.md` y `SPRINTS_TIKTok_API.md` (y sus respectivos PDFs) están **completamente alineados** con la documentación oficial de TikTok Content Posting API (https://developers.tiktok.com/docs/en/content-posting-api-get-started, actualizada 16 de diciembre de 2026) y con los requerimientos de la app.

Los documentos de la versión Facebook (`*_REFORMLADO`, `PLAN_DE_TRABAJO`, `SPRINTS`) **no están alineados** con TikTok y deben descartarse para este proyecto.
