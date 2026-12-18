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
├── scripts/
│   ├── generar_pdfs_final.py     Generador vigente de los PDF (markdown → xhtml2pdf)
│   └── historico/                Versiones anteriores del generador (solo referencia)
├── index.html                    Entrada de Vite
├── package.json                  Dependencias y comandos del frontend
├── vite.config.ts                Configuración de Vite
├── tailwind.config.js            Configuración de Tailwind
└── postcss.config.js             Configuración de PostCSS
```

Los archivos de configuración de Vite/Tailwind permanecen en la raíz porque son
requeridos por el build; `src/` se mantiene sin cambios.

## Comandos

```bash
# Instalar dependencias
npm install

# Desarrollo (http://localhost:5174)
npm run dev

# Build y vista previa de producción
npm run build
npm run preview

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
