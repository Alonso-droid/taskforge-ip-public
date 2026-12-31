@echo off
setlocal
cd /d "%~dp0"
title TaskForge IP - close this window to stop
rem The "Node.js included" download carries its own Node.js in node\.
if exist "%~dp0node\node.exe" (
  "%~dp0node\node.exe" tools\start.mjs
  if errorlevel 1 pause
  exit /b
)
where node >nul 2>nul
if errorlevel 1 (
  echo TaskForge IP needs Node.js 24.14 or later.
  echo Your browser will open the Node.js download page. Install the LTS version, then double-click Start-TaskForge again.
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)
node tools\start.mjs
if errorlevel 1 pause
