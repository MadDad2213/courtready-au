@echo off
title CourtReady AU (Local-First Desktop Web App)
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies.
    pause
    exit /b 1
  )
)

start "" /b cmd /c "timeout /t 2 /nobreak >nul && start "" http://localhost:5173"
call npm run dev
if errorlevel 1 (
  echo CourtReady AU exited with an error.
  pause
)
