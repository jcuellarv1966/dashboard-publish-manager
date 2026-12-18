# Ciclo de Sprints — App de Programación para TikTok (Content Posting API)

**Versión:** 2.1 · **Fecha:** 18 de diciembre de 2026  
**Última actualización:** 18 de diciembre de 2026 — rediseño de INSUMOS, selección múltiple de videos y programación conjunta en un mismo slot.  
**Metodología:** Scrum adaptado (1 persona, desarrollador full-stack)  
**Duración:** 5 sprints × 1 semana = 5 semanas (≈ 12.5 días efectivos de desarrollo)  
**Stack:** React + Vite + Tailwind CSS · Backend FastAPI · TikTok Content Posting API v2  
**Documento base:** `PLAN_TRABAJO_TIKTOK_API.md`  
**Estado:** Todos los sprints completados (100%)

---

## 1. Resumen del ciclo

| Sprint | Enfoque principal | Fases del Plan de Trabajo | Duración | Entregable clave |
|--------|-------------------|---------------------------|----------|------------------|
| **Sprint 1** | Autenticación TikTok + backend base | 0 · Base · 1 · OAuth TikTok | 1 semana | Usuario conectado con scope `video.publish`; endpoints de auth |
| **Sprint 2** | Información del creador + videos | 2 · Creator Info · 4 · Videos | 1 semana | Panel de opciones de privacidad/interacción; biblioteca de videos MP4/H.264 con selección múltiple |
| **Sprint 3** | Calendario de publicación | 5 · Calendario | 1 semana | Calendario semanal/mensual/Hoy con selección de días y horas y programación conjunta en un slot |
| **Sprint 4** | Asignación y publicación en TikTok | 6 · Asignación · 7 · Publicación | 1 semana | `video/init`, subida de chunks, `status/fetch`, flujo end-to-end |
| **Sprint 5** | Calidad, release y documentación | 8 · Calidad | 1 semana | Tests, QA, README, build, restricción privada pre-auditoría, suite de auditoría (stress/resiliencia/consistencia), vista Slots Ocupados |

---

## 2. Detalle por Sprint

### Sprint 1 — Autenticación TikTok y backend base

**Goal:** Conectar al usuario con TikTok (Login Kit, scope `video.publish`) y tener el backend FastAPI listo.

**Duración:** 1 semana · **Puntos:** 12 (US-01, US-02, US-03)

#### Requerimientos / Historias de usuario

| ID | Historia de usuario | Criterios de aceptación |
|----|---------------------|-------------------------|
| US-01 | Como usuario, quiero conectar mi cuenta de TikTok a la app. | Botón "Conectar con TikTok"; redirige a Login Kit; vuelve con access token y open ID. |
| US-02 | Como desarrollador, quiero que el token de acceso nunca llegue al frontend. | Token solo en backend; `fetch('/api/auth/status')` devuelve estado sin exponer el token. |
| US-03 | Como usuario, quiero ver si mi token es válido y tiene el scope `video.publish`. | Badge en Header: "Conectado a @usuario · video.publish OK" o rojo si falta. |

#### Tareas técnicas

| Tarea | Descripción | Horas estimadas |
|-------|-------------|-----------------|
| T-1.1 | Proyecto Vite + React + TS + Tailwind, proxy `/api`, `.env.example` | 1 |
| T-1.2 | Estructura de carpetas (`src/`, `server/`) | 0.5 |
| T-1.3 | `server/oauth.py`: URL de autorización, callback, intercambio code→token, refresh | 2 |
| T-1.4 | Endpoints `GET /api/auth/url`, `GET /api/auth/callback`, `GET /api/auth/status`, `POST /api/auth/logout`, `GET /api/health` | 1.5 |
| T-1.5 | `authStore.ts` (Zustand): access token, open_id, scopes, estado de conexión | 1 |
| T-1.6 | `TikTokAuth.tsx`: botón conectar, estado de sesión, desconectar | 1.5 |
| T-1.7 | `Header.tsx`: logo, menú, estado de autenticación TikTok | 1 |
| T-1.8 | `App.tsx`: layout Header fijo + área de contenido SPA | 1 |
| T-1.9 | Pruebas unitarias de auth store y endpoints | 1 |
| T-1.10 | Schemas Pydantic para validación de respuestas (`server/schemas.py`) | 0.5 |
| T-1.11 | Manejadores globales de excepción (`server/exceptions.py`) | 0.5 |
| T-1.12 | Persistencia opcional en JSON (`server/storage.py`) | 0.5 |
| T-1.13 | Pruebas de resiliencia, consistencia y stress contra backend | 1 |
| **Total Sprint 1** | | **12 horas** |

#### KPIs

| KPI | Meta | Cómo se mide |
|-----|------|--------------|
| Autenticación exitosa | 100% de flujos OAuth completados | Prueba manual: conectar → callback → token válido |
| Token no expuesto | 0 tokens en bundle frontend | `grep` en `dist/assets` |
| Endpoint `/api/auth/status` | Responde válido/inválido + scopes | Prueba con curl |

#### Pruebas unitarias

| ID | Qué se prueba | Caso | Resultado esperado |
|----|---------------|------|--------------------|
| UT-1.1 | `authStore` setToken | Almacenar token y open_id | State contiene token, open_id, scopes |
| UT-1.2 | `authStore` clearToken | Desconectar | State vacío, isAuthenticated = false |
| UT-1.3 | Endpoint `/api/auth/url` | Generar URL de autorización | Contiene `client_key`, `scope=video.publish`, `redirect_uri` |

**Definición de Hecho (DoD) Sprint 1:** Usuario puede conectarse a TikTok, token gestionado solo en backend, badge de estado funcional, cero errores de consola, pruebas pasando.

---

### Sprint 2 — Información del creador y biblioteca de videos

**Goal:** Obtener opciones de privacidad/interacción de TikTok (Query Creator Info) y gestionar videos MP4/H.264.

**Duración:** 1 semana · **Puntos:** 15 (US-04, US-05, US-06, US-07, US-17)

#### Requerimientos / Historias de usuario

| ID | Historia de usuario | Criterios de aceptación |
|----|---------------------|-------------------------|
| US-04 | Como usuario, quiero ver la información de mi cuenta de TikTok (nombre, avatar, opciones de privacidad). | Panel muestra creator_username, avatar, privacy_level_options, duet/comment/stitch disponibles, duración máxima. |
| US-05 | Como usuario, quiero subir videos MP4 con codificación H.264 que cumplan requisitos de TikTok. | Input acepta video/*; valida MP4/H.264; rechaza archivos inválidos con mensaje claro. |
| US-06 | Como usuario, quiero ver mis videos subidos con nombre, tamaño y miniatura. | Lista muestra nombre, tamaño, preview. Botón para eliminar. |
| US-07 | Como usuario, quiero eliminar un video de la biblioteca. | Se revoca el recurso y desaparece de la lista y de slots asociados. |
| US-17 | Como usuario, quiero seleccionar varios videos a la vez (incluido "Seleccionar todos") para programarlos juntos. | La sección INSUMOS muestra una casilla por video y "Seleccionar todos"; los marcados quedan resaltados, se contabilizan y persisten tras recargar. |

#### Tareas técnicas

| Tarea | Descripción | Horas estimadas |
|-------|-------------|-----------------|
| T-2.1 | `server/tiktok_api.py`: `creator_info/query` (POST a TikTok) | 1.5 |
| T-2.2 | Endpoint `GET /api/creator-info` | 0.5 |
| T-2.3 | `CreatorInfoPanel.tsx`: mostrar opciones de privacidad, duet, comment, stitch, duración máxima | 1.5 |
| T-2.4 | Endpoints `GET /api/videos`, `POST /api/videos`, `DELETE /api/videos/{id}` | 1.5 |
| T-2.5 | Validación MP4/H.264 en backend (cabecera `ftyp`, códec) | 1 |
| T-2.6 | `UploadView.tsx` + `VideoDraggable.tsx`: rediseño visual de INSUMOS como lista (casillas, miniatura, tamaño con 1 decimal + `id` corto, pie de conteo), zona de arrastre y selector con botón carpeta; tarjetas arrastrables | 2 |
| T-2.7 | `indexedDB.ts` + `store.tsx`: persistencia de `videos` y `pendingFiles` en IndexedDB (`DB_VERSION = 2`) y de la selección múltiple `selectedVideoIds` en `localStorage` | 1.5 |
| T-2.8 | `CsvImportCard.tsx`: tarjeta `CSV como insumo` para importar fechas desde archivos `.csv` | 1 |
| T-2.9 | Pruebas unitarias de creator info, IndexedDB y persistencia del store (`indexedDB.test.ts`, `store.test.tsx`) | 1.5 |
| T-2.10 | Selección múltiple en `store.tsx`: `selectedVideoIds`, `setSelectedVideoIds`, compatibilidad con `selectedVideoId` y helper `resolveVideoIdsForSchedule` | 2 |
| **Total Sprint 2** | | **15 horas** |

#### KPIs

| KPI | Meta | Cómo se mide |
|-----|------|--------------|
| Creator Info correcto | 100% de campos mapeados | Comparar respuesta de TikTok con panel mostrado |
| Videos válidos | Solo MP4/H.264 aceptados | Prueba: subir .mov, .avi, .txt → rechazados |
| Miniaturas generadas | Cada video tiene preview | Inspección visual de la lista |

#### Pruebas unitarias

| ID | Qué se prueba | Caso | Resultado esperado |
|----|---------------|------|--------------------|
| UT-2.1 | `creator_info/query` | Mock de respuesta TikTok | Panel muestra privacy_level_options, duet_disabled, etc. |
| UT-2.2 | Validación MP4 | Archivo .mp4 válido vs .txt | Solo .mp4 pasa la validación |
| UT-2.3 | `addVideo` en store | Agregar video simulado | Aparece en `videos` con id, name, size, type, previewUrl |
| UT-2.4 | `indexedDB` (`saveVideo` / `getAllVideos`) | Conversión `Blob`→`ArrayBuffer` previa a transacción | Persiste sin `TransactionInactiveError` y restaura tras recarga |
| UT-2.5 | `SchedulerProvider` + `UploadView` | Recarga con videos, cola pendiente y selección | Restaura `videos`, `pendingFiles`, `selectedVideoId` y `scheduledPosts` |
| UT-2.6 | `MultiSelectSchedule.test.tsx` | "Seleccionar todos" con 3 videos disponibles | Los 3 quedan marcados, aparece "3 videos seleccionados" y la selección se persiste en `localStorage` |

**Definición de Hecho (DoD) Sprint 2:** Panel de Creator Info con datos reales de TikTok; biblioteca de videos con persistencia en IndexedDB, tarjetas arrastrables, selección múltiple (casillas y "Seleccionar todos"), importación CSV y pruebas pasando.

---

### Sprint 3 — Calendario de publicación

**Goal:** Seleccionar días y horas en calendario semanal/mensual/Hoy.

**Duración:** 1 semana · **Puntos:** 10 (US-08, US-09, US-18)

#### Requerimientos / Historias de usuario

| ID | Historia de usuario | Criterios de aceptación |
|----|---------------------|-------------------------|
| US-08 | Como usuario, quiero ver un calendario semanal con días en columnas y horas en filas (08:00 a 22:00). | Grilla 7×15; cada celda es un slot día-hora. |
| US-09 | Como usuario, quiero seleccionar varias horas por día y una hora personalizada. | Chips predefinidos + hora personalizada libre. |
| US-18 | Como usuario, quiero que al soltar o hacer clic en una fecha/hora se programen todos los videos seleccionados en ese mismo slot. | `schedulePosts(ids, publishAt)` crea una publicación por video con idéntico `publishAt`; Mes, Semana y Hoy usan la misma resolución de selección. |

#### Tareas técnicas

| Tarea | Descripción | Horas estimadas |
|-------|-------------|-----------------|
| T-3.1 | Utilidades de fecha en `lib/dates.ts` (getWeekDays, formatHour, getHourKey, isSameDayDate, **getMonthDays, isCurrentMonthDay, formatMonthYear**) | 1.5 |
| T-3.2 | `WeekView.tsx`: grilla días × horas, celdas clickeables y `CalendarDropZone` por slot | 2 |
| T-3.3 | `CalendarView.tsx` (`MonthView`): diseño `SPRINT 3 · CALENDARIO`, tarjetas por día (`01`–`31`), popover flotante de horas (`08:00`–`22:00`) al pasar cursor/arrastrar y toggle Semana/Mes/Hoy | 2.5 |
| T-3.4 | `DayView.tsx`: vista Hoy como agenda del día con soporte clic y drag & drop | 1.5 |
| T-3.5 | `TimeSlotPicker.tsx` y `CalendarDropZone.tsx`: chips predefinidos, hora personalizada y zonas de soltar | 1 |
| T-3.6 | Hook `useCalendarSelection.ts` | 1 |
| T-3.7 | Pruebas unitarias de `dateUtils` y `CalendarView` (`CalendarView.test.tsx`) | 1.5 |
| T-3.8 | `schedulePosts` en `store.tsx` + integración en `CalendarView`, `WeekView` y `DayView`: clic y drop programan todos los videos seleccionados en el mismo slot; corrección de props en `MonthView` | 1.5 |
| **Total Sprint 3** | | **12.5 horas** |

#### Mejora: Vista Mes rediseñada con despliegue de horas por día (hover, clic y drag & drop)
La vista Mes renderiza todos los días del mes actual en tarjetas individuales (`LUN`–`DOM`, `01`–`31`) con navegación entre meses, salto rápido a hoy, estado de conexión con TikTok y contador de publicaciones por día. Al pasar el cursor, hacer clic o arrastrar un video sobre un día se despliega un popover flotante con las horas para programar el video en una hora específica usando formato local (`yyyy-MM-dd'T'HH:00`).

**Mejoras finales (post-Sprint 3 / Sprint 5):**
- **Marcos cuadrados 48×48 px** para cada fecha del calendario mes.
- **Popover de horas simplificado:** solo 4 franjas horarias (08:00, 09:00, 10:00, 11:00) en columna vertical, sin textos de cabecera ("fecha · Horas" / "Elige video"), y el marco se ajusta al contenido (`min-w-fit`).
- **Drag & Drop basado en mouse** (no HTML5 nativo): `VideoDraggable` usa `onMouseDown` + listener global de `mouseup` para ser robusto con elementos `<video>`; `CalendarDropZone` solo gestiona feedback visual; el `mouseup` global en `CalendarView` procesa el drop usando el último `dropTargetSlot`.
- **Promoción de pendientes:** `promotePendingFile(id)` en el store mueve un archivo de "Lista para subir" a "Videos Disponibles" (IndexedDB + estado) y lo selecciona automáticamente, para poder arrastrarlo al calendario.
- **Programación múltiple por slot:** `resolveVideoIdsForSchedule(selectedVideoIds, draggedVideoId)` usa todos los videos marcados al hacer clic o soltar en una hora; si se arrastra un video fuera de la selección se programa solo ese. Cada video genera su propio `ScheduledPost` con el mismo `publishAt` (`yyyy-MM-ddTHH:00`).

#### KPIs

| KPI | Meta | Cómo se mide |
|-----|------|--------------|
| Celdas renderizadas | 7 días × 15 horas = 105 en semana | Conteo DOM |
| Marcos cuadrados | Mes: 48×48 px; Semana: ancho columna | Medición en navegador |
| Cambio de vista | < 500ms entre Semana/Mes/Hoy | React DevTools |
| Drag & Drop robusto | 0 errores al arrastrar desde `<video>` | Pruebas de integración `CalendarView.test.tsx` |


#### KPIs

| KPI | Meta | Cómo se mide |
|-----|------|--------------|
| Celdas renderizadas | 7 días × 15 horas = 105 en semana | Conteo DOM |
| Marcos cuadrados | Mes: 44×44 px; Semana: ancho columna | Medición en navegador |
| Cambio de vista | < 500ms entre Semana/Mes/Hoy | React DevTools |

#### Pruebas unitarias

| ID | Qué se prueba | Caso | Resultado esperado |
|----|---------------|------|--------------------|
| UT-3.1 | `getWeekDays` | Fecha de inicio | 7 fechas (Lunes-Domingo) |
| UT-3.2 | `getHourKey` | ISO string | Clave `YYYY-MM-DDTHH:00` |
| UT-3.3 | `postsBySlot` | Slots repetidos | Objeto con claves de slot y arrays de ids |
| UT-3.4 | `CalendarView` popover de horas | Hover sobre un día y clic en `14:00` | Despliega horas y programa el video en esa hora |
| UT-3.5 | `CalendarView` cambio de vista | Toggle Semana / Mes / Hoy | Alterna entre `WeekView`, `MonthView` y `DayView` |
| UT-3.6 | `MultiSelectSchedule.test.tsx` | Clic en una hora con los 3 videos marcados | Se crean 3 posts con el mismo ISO `YYYY-MM-DDTHH:00` |
| UT-3.7 | `MultiSelectSchedule.test.tsx` | Arrastre de un video seleccionado a vista Semana | Los 3 videos se programan en el slot 08:00; al desmarcar uno se programan solo los 2 restantes |

**Definición de Hecho (DoD) Sprint 3:** Calendario semana/mes/Hoy renderizados, celdas clickeables, programación conjunta de los videos seleccionados en un mismo slot y pruebas de dateUtils pasando.

---

### Sprint 4 — Asignación y publicación en TikTok

**Goal:** Asignar videos a slots y publicar directamente en TikTok vía Content Posting API.

**Duración:** 1 semana · **Puntos:** 14 (US-10, US-11, US-12, US-13)

#### Requerimientos / Historias de usuario

| ID | Historia de usuario | Criterios de aceptación |
|----|---------------------|-------------------------|
| US-10 | Como usuario, quiero asignar video(s) y caption a cada horario. | Selector de video de biblioteca; caption obligatorio. |
| US-11 | Como usuario, quiero elegir nivel de privacidad y opciones duet/comment/stitch. | Selector de privacidad (de privacy_level_options); checkboxes respetando disabled del creador. |
| US-12 | Como usuario, quiero publicar el video en TikTok directamente. | `POST /api/schedule` llama `video/init`; recibe `publish_id`; si FILE_UPLOAD, sube chunks al `upload_url`. |
| US-13 | Como usuario, quiero ver el estado de mi publicación en TikTok. | Polling `status/fetch` hasta `PUBLISH_COMPLETE`; estados mostrados: pending → uploading → processing → published (private). |

#### Tareas técnicas

| Tarea | Descripción | Horas estimadas |
|-------|-------------|-----------------|
| T-4.1 | `SlotAssignment.tsx`: video, caption, privacidad, duet/comment/stitch, cover timestamp | 2.5 |
| T-4.2 | Endpoint `POST /api/schedule`: llama `video/init` de TikTok | 2 |
| T-4.3 | Endpoint `PUT /api/upload/{publish_id}`: enviar chunks al `upload_url` | 1.5 |
| T-4.4 | Endpoint `POST /api/schedule/status`: llama `status/fetch` de TikTok | 1 |
| T-4.5 | `ScheduleReview.tsx`: tabla de programados, resumen, botón "Programar en TikTok" | 1.5 |
| T-4.6 | `PublishProgress.tsx`: barra de progreso por publish_id | 1 |
| T-4.7 | Manejo de errores: token vencido, límite de tasa, video grande, dominio no verificado | 1 |
| T-4.8 | Pruebas unitarias de publicación y estado | 0.5 |
| **Total Sprint 4** | | **11 horas** |

#### KPIs

| KPI | Meta | Cómo se mide |
|-----|------|--------------|
| Publicaciones creadas | Cada confirmación crea 1 post en TikTok | Contar publish_ids generados |
| Estados correctos | 100% de posts pasan por pending→uploading→processing→published | Verificación en consola de TikTok (modo privado) |
| Tokens no expuestos | 0 en bundle | `grep` en `dist/` |

#### Pruebas unitarias

| ID | Qué se prueba | Caso | Resultado esperado |
|----|---------------|------|--------------------|
| UT-4.1 | `video/init` | Mock de TikTok API | Devuelve publish_id y upload_url (si FILE_UPLOAD) |
| UT-4.2 | Subida de chunks | PUT con Content-Range | TikTok acepta el video |
| UT-4.3 | `status/fetch` | publish_id válido | Devuelve status (PUBLISH_COMPLETE cuando termina) |

**Definición de Hecho (DoD) Sprint 4:** Tabla de asignación con privacidad/interacción; flujo end-to-end `video/init` → chunks → `status/fetch` → publicado; pruebas pasando.

> **Nota:** Hasta que la app pase la auditoría de TikTok, todas las publicaciones son de **visualización privada** (solo visible para la cuenta propietaria). Esto debe comunicarse claramente al usuario.

---

### Sprint 5 — Calidad, release y documentación

**Goal:** Dejar la app lista para uso interno con tests, QA y documentación.

**Duración:** 1 semana · **Puntos:** 9 (US-14, US-15, US-16)

#### Requerimientos / Historias de usuario

| ID | Historia de usuario | Criterios de aceptación |
|----|---------------------|-------------------------|
| US-14 | Como equipo, queremos tests unitarios y de integración. | Cobertura ≥ 70%; suites en verde. |
| US-15 | Como usuario, quiero la app responsive y accesible. | QA a 375 px, 768 px, 1440 px; navegación por teclado. |
| US-16 | Como usuario, quiero saber que mis publicaciones son privadas hasta la auditoría. | Aviso claro en la app sobre restricción de visualización privada. |

#### Tareas técnicas

| Tarea | Descripción | Horas estimadas |
|-------|-------------|-----------------|
| T-5.1 | Vitest + RTL: tests de auth, creator info, schedule store | 2 |
| T-5.2 | pytest + requests-mock: tests de backend TikTok API | 1.5 |
| T-5.3 | QA responsive, accesibilidad y unificación visual (`#F4F6FA`, `.dashboard-card`, acentos `#1E3A8A`, `QuickDock`) | 2 |
| T-5.4 | `README.md`: registro de app en TikTok, OAuth, endpoints | 1 |
| T-5.5 | Checklist de release y guía de renovación de token | 1 |
| T-5.6 | `npm run build` y `npm run preview` | 0.5 |
| T-5.7 | Aviso de restricción privada pre-auditoría en UI | 0.5 |
| T-5.8 | Suite de auditoría: pruebas de stress, resiliencia y consistencia con datos de prueba sintéticos (`src/test/audit/`: `consistency.test.ts`, `stress.test.ts`, `resilience.test.ts`, `testData.ts`) | 2 |
| T-5.9 | `OccupiedSlotsView.tsx`: vista que lista slots ocupados (día + hora) agrupando publicaciones, con estados y acciones por publicación | 1 |
| T-5.10 | Pestaña "Slots ocupados" en `Header.tsx` y `App.tsx` (QuickDock + vistas) | 0.5 |
| T-5.11 | `MultiSelectSchedule.test.tsx`: suite de integración de selección múltiple y programación conjunta (4 pruebas) | 1 |
| **Total Sprint 5** | | **13 horas** |

#### KPIs

| KPI | Meta | Cómo se mide |
|-----|------|--------------|
| Cobertura de tests | ≥ 70% | Reporte de cobertura |
| Bugs críticos | 0 | Tablero de defects |
| Secretos en bundle | 0 | `grep` en `dist/assets` |
| Build exitoso | `npm run build` sin errores | Carpeta `dist/` generada |

#### Pruebas unitarias y de integración

| ID | Tipo | Qué se prueba | Caso | Resultado esperado |
|----|------|---------------|------|--------------------|
| UT-5.1 | Unitaria | Validación de token TikTok | Token válido vs expirado | Estado correcto |
| UT-5.2 | Unitaria | Mapeo privacy_level_options | Respuesta de TikTok | Selector muestra opciones correctas |
| IT-5.1 | Integración | `POST /api/schedule` | Mock TikTok `video/init` | Devuelve publish_id |
| IT-5.2 | Integración | `POST /api/schedule/status` | Mock `status/fetch` | Devuelve PUBLISH_COMPLETE |
| AT-5.1 | Auditoría | Consistencia store ↔ IndexedDB ↔ localStorage | 50 videos, eliminación, archivo 50 MB, writes concurrentes | `consistency.test.ts` — 5/5 pasando |
| AT-5.2 | Auditoría | Stress: volumen alto y concurrencia | 500/200/1000 registros, mezcla ops, archivo 50 MB no bloqueante | `stress.test.ts` — 5/5 pasando |
| AT-5.3 | Auditoría | Resiliencia: fallos y recuperación | IndexedDB no disponible, error al abrir, buffer corrupto, store vacío | `resilience.test.ts` — 6/6 pasando |
| IT-5.3 | Integración | Selección múltiple + programación conjunta | "Seleccionar todos" y clic/drop en un slot | `MultiSelectSchedule.test.tsx` — 4/4 pasando |

**Definición de Hecho (DoD) Sprint 5:** Tests pasando (49 pruebas frontend en 12 archivos Vitest), suite de auditoría (stress/resiliencia/consistencia) en verde, QA aprobada, documentación actualizada, build exitoso, aviso de restricción privada visible, vista Slots Ocupados integrada.

---

## 3. Cronograma estimado (5 semanas)

| Semana | Sprint | Entregable principal | Estado |
|--------|--------|----------------------|--------|
| Semana 1 | Sprint 1 | OAuth TikTok + backend base | ✅ Completado |
| Semana 2 | Sprint 2 | Creator Info + biblioteca de videos | ✅ Completado |
| Semana 3 | Sprint 3 | Calendario semana/mes/Hoy | ✅ Completado |
| Semana 4 | Sprint 4 | Asignación y publicación en TikTok | ✅ Completado |
| Semana 5 | Sprint 5 | Calidad, release y documentación | ✅ Completado |

---

## 4. Definición de Hecho (DoD) global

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

## 5. Herramientas y comandos

| Categoría | Herramienta | Uso |
|-----------|-------------|-----|
| Framework | React 18 + Vite | SPA y bundler |
| Estilos | Tailwind CSS | CSS utilitario y responsive |
| Íconos | Lucide React | Íconos limpios |
| Fechas | date-fns | Manipulación de fechas/horas |
| Estado global | Zustand | Token, videos, scheduled posts |
| Pruebas | Vitest + React Testing Library | Componentes y store |
| Backend | FastAPI | Endpoints `/api/*` |
| TikTok API | requests | OAuth, creator_info, video/init, status/fetch |
| Build | Vite | Build estático y preview |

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

## 6. Consideraciones críticas de TikTok Content Posting API

| Punto | Implicación para el desarrollo |
|-------|-------------------------------|
| **Visualización privada** | Hasta aprobar auditoría, todos los posts son privados (solo propietario). La app debe avisar claramente. |
| **Scope `video.publish`** | Obligatorio; el usuario debe autorizarlo explícitamente. |
| **Query Creator Info** | Requerido antes de cada post; define privacidad, duet, comment, stitch disponibles. |
| **FILE_UPLOAD vs PULL_FROM_URL** | FILE_UPLOAD: subir chunks al `upload_url` (válido 1 hora). PULL_FROM_URL: dominio verificado. Usar FILE_UPLOAD por defecto. |
| **Video ≤ 64 MB** | Puede enviarse en un solo chunk (chunk_size = video_size, total_chunk_count = 1). |
| **Estado asíncrono** | `publish_id` se consulta con `status/fetch` hasta `PUBLISH_COMPLETE`. |
| **Access token** | Nunca al frontend; solo backend. Refresh vía Login Kit. |
| **Auditoría** | Requerida para levantar restricción privada; solicitar tras pruebas exitosas. |

---

## 7. Resumen de Sprint Completados

| Sprint | Enfoque | Estado | Pruebas | Build |
|--------|---------|--------|---------|-------|
| Sprint 1 | Autenticación TikTok + backend base | ✅ Completado | 13 backend + 3 frontend | ✅ |
| Sprint 2 | Creator Info + biblioteca de videos + persistencia + selección múltiple | ✅ Completado | 21 backend + 8 frontend | ✅ |
| Sprint 3 | Calendario semana/mes/Hoy + popover de horas + programación conjunta | ✅ Completado | 21 backend + 16 frontend | ✅ |
| Sprint 4 | Asignación y publicación en TikTok | ✅ Completado | 28 backend + 14 frontend | ✅ |
| Sprint 5 | Calidad, rediseño UI, release, documentación y auditoría | ✅ Completado | 35 backend + 49 frontend | ✅ |

**Total:** 5/5 sprints completados · 35 pruebas backend · 49 pruebas frontend (12 archivos Vitest) · 0 errores en resiliencia/consistencia/stress

> **Actualización v2.1:** el rediseño de la sección INSUMOS (Sprint 2), la selección múltiple y la programación de todos los videos marcados en un mismo slot (Sprint 3) quedan documentados en US-17/US-18, T-2.10/T-3.8 y la suite `MultiSelectSchedule.test.tsx` (UT-2.6, UT-3.6, UT-3.7, IT-5.3).

---

*Documento basado en la documentación oficial de TikTok Content Posting API (developers.tiktok.com, actualizada 16 de diciembre de 2026).*
