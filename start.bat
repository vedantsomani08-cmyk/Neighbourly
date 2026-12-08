@echo off
title Neighbourly server
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js is not installed. Download the LTS version from https://nodejs.org
  echo  then double-click this file again.
  echo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing dependencies ^(first run only^)...
  call npm install --omit=dev
  if errorlevel 1 ( echo npm install failed & pause & exit /b 1 )
)
echo  Neighbourly is starting... keep this window open.
start "" cmd /c "timeout /t 4 >nul & start http://127.0.0.1:3000"
node server\index.js > start-log.txt 2>&1
type start-log.txt
pause
