@echo off
title EquiLens Local Launcher
echo ===================================================
echo   Menyalakan EquiLens (Backend 8000 + Frontend 3000)
echo ===================================================

start "EquiLens Backend (FastAPI :8000)" cmd /k "cd /d "%~dp0backend" && "%~dp0backend\.venv\Scripts\uvicorn.exe" main:app --reload --host 127.0.0.1 --port 8000"
timeout /t 3 /nobreak >nul
start "EquiLens Frontend (Next.js :3000)" cmd /k "cd /d "%~dp0frontend" && npm run dev"
timeout /t 4 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo Kedua server sedang berjalan di jendela terminal masing-masing.
echo Jangan tutup kedua jendela tersebut selama membuka EquiLens.
