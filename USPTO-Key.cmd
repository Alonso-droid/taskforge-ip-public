@echo off
setlocal
cd /d "%~dp0"
echo TaskForge IP - USPTO API key
echo.
echo Get a free key at https://data.uspto.gov/ first.
echo Windows will ask for the key in a private prompt. It is stored encrypted
echo for your Windows account only and never saved in your workspace.
echo.
set "NODE=node"
if exist "%~dp0node\node.exe" set "NODE=%~dp0node\node.exe"
choice /c SRQ /m "S = save a key, R = remove the saved key, Q = quit"
if errorlevel 3 exit /b 0
if errorlevel 2 ("%NODE%" tools\key.mjs remove) else ("%NODE%" tools\key.mjs set)
pause
