@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title PRINTRIX — COMPARE. CREATE. PRINT. (Local Server + Cloudflared Tunnel)

echo ============================================================
echo   PRINTRIX // PRECISION LAB
echo   COMPARE. CREATE. PRINT.
echo   Local SQLite Server + Private Cloudflare Quick Tunnel
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found on PATH.
  echo Install Node.js 22+ from https://nodejs.org and double-click this file again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/4] Installing dependencies (first run)...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed. Check internet connection.
    pause
    exit /b 1
  )
)

if not exist "data\printrix.db" (
  echo [2/4] Initializing SQLite database (data\printrix.db)...
  call npm run seed
)

if not exist "client\dist\index.html" (
  echo [3/4] Building responsive PRINTRIX frontend...
  call npm run build:client
  if errorlevel 1 (
    echo [ERROR] Frontend build failed.
    pause
    exit /b 1
  )
)

echo [4/4] Starting PRINTRIX on http://127.0.0.1:4000 with Private Tunnel...
echo       Your https://...trycloudflare.com link will print below in a few seconds.
echo       Keep this window open while using or sharing PRINTRIX. Press Ctrl+C to stop.
echo.

start "" cmd /c "timeout /t 3 /nobreak >nul && start http://127.0.0.1:4000"
call npm run tunnel

pause
