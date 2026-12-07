@echo off
:: Quick launcher for Robeen Design Studio (Next.js)
title Robeen Design Studio - Next.js Dev Server
cd /d "%~dp0"

set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found. Please install Node.js LTS or check %LOCALAPPDATA%\Programs\nodejs.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies for the first time...
  call npm.cmd install
  if errorlevel 1 (
    echo Failed to install dependencies.
    pause
    exit /b 1
  )
)

echo Starting Robeen Design Studio on http://localhost:3000 ...
start "" cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:3000"
call npm.cmd run dev
