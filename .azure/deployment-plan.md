# Deployment Plan

## Status
- Status: Ready for Validation
- Target: Azure Container Apps (Full Stack Python + FastAPI + Static Frontend)

## Architecture
- Backend: FastAPI (`server/`)
- Frontend: Vite SPA (`src/` + `dist/`)
- Hosting: Azure Container Apps (Single container with Nginx/Uvicorn or Container Apps static/app combination)
