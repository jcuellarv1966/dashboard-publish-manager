# Capturas del tutorial de la app

Serie de 9 diapositivas (1280×720, estilo de los adjuntos del tutorial) con
capturas reales de la app en ejecución y anotaciones derivadas de los PDF de
`docs/plan` y `docs/sprints`.

| Imagen | Paso | Requerimiento / prestación | Fuente |
|--------|------|----------------------------|--------|
| `slide01.png` | Portada | Objetivo y alcance: Content Posting API, Direct Post | Plan §1 |
| `slide02.png` | 1 | OAuth Login Kit, scope `video.publish`, estado del token y Creator Info | Plan §2, §6; Sprints US-01..03 |
| `slide03.png` | 2 | Subida MP4/H.264, miniaturas y selección múltiple | Plan §8, Sprints Sprint 2 |
| `slide04.png` | 3 | Calendario Semana/Mes, selección de días y horas | Plan §8, Sprints Sprint 3 |
| `slide05.png` | 4 | Asignación slot ↔ video, caption obligatorio | Plan §8, Sprints Sprint 4 |
| `slide06.png` | 5 | Privacidad y duet/comment/stitch según Creator Info | Plan §6, Sprints US-11 |
| `slide07.png` | 6 | Revisión, `video/init`, `publish_id` y `FILE_UPLOAD` | Plan §6, Sprints Sprint 4 |
| `slide08.png` | 7 | Seguimiento de estados y visualización privada pre-auditoría | Plan §10, Sprints Sprint 4/5 |
| `slide09.png` | Cierre | Seguridad: token solo en backend, dominio verificado, auditoría | Plan §11, §13 |

Las capturas se obtuvieron de `http://localhost:5174/` con Chrome headless
(CDP) y se ensamblaron localmente con Pillow.
