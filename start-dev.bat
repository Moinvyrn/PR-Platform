@echo off
setlocal enabledelayedexpansion

REM ===========================================================================
REM  PR Platform - start the dev server and expose it through ngrok.
REM
REM  Double-click this file. It opens two windows (Next.js and ngrok), waits
REM  for the tunnel, then prints the public URL.
REM
REM  Requires: Node.js, and ngrok on PATH with an authtoken already configured
REM  (ngrok config add-authtoken YOUR_TOKEN).
REM ===========================================================================

title PR Platform - launcher

REM Always run from the folder this script lives in, whatever the caller's cwd.
cd /d "%~dp0"

echo.
echo  ===========================================================
echo    PR Platform - development launcher
echo  ===========================================================
echo.
echo   Project: %CD%
echo.

REM --- Prerequisites -------------------------------------------------------

where node >nul 2>&1
if errorlevel 1 (
    echo   [X] Node.js not found on PATH.
    echo       Install it from https://nodejs.org and try again.
    echo.
    pause
    exit /b 1
)

where ngrok >nul 2>&1
if errorlevel 1 (
    echo   [X] ngrok not found on PATH.
    echo       Install from https://ngrok.com/download, then run:
    echo         ngrok config add-authtoken YOUR_TOKEN
    echo.
    pause
    exit /b 1
)

REM --- Environment file ----------------------------------------------------

if not exist ".env.local" (
    echo   [X] .env.local is missing.
    echo.
    echo       Copy the template and fill in your own values:
    echo         copy .env.local.example .env.local
    echo.
    echo       You need at minimum DATABASE_URL and the two Clerk keys.
    echo.
    pause
    exit /b 1
)

REM --- Dependencies --------------------------------------------------------

if not exist "node_modules\" (
    echo   [i] node_modules missing - installing dependencies.
    echo       This takes a few minutes the first time.
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo   [X] npm install failed. Fix the errors above and re-run.
        pause
        exit /b 1
    )
    echo.
)

REM --- Free port 3000 ------------------------------------------------------

REM A stale dev server would push Next onto 3001 while ngrok still points at
REM 3000, which looks like the tunnel is broken. Clear it first.
for /f "tokens=5" %%p in ('netstat -aon ^| findstr /r /c:"LISTENING" ^| findstr ":3000 "') do (
    echo   [i] Port 3000 in use by PID %%p - stopping it.
    taskkill /PID %%p /F >nul 2>&1
)

REM --- Launch --------------------------------------------------------------

echo   [1/2] Starting Next.js dev server...
REM  dev:tunnel, not dev. Node closes an idle keep-alive connection after five
REM  seconds without telling the peer, and ngrok reuses those connections - so
REM  a request sent about six seconds after the last one gets a TCP reset and
REM  no response, which ngrok shows as ERR_NGROK_3004. Browsers retry a dead
REM  GET, so pages looked fine; POSTs are never retried, so it only ever hit
REM  form submissions. dev:tunnel holds connections open for 75 seconds.
start "PR Platform - dev server" cmd /k "cd /d %~dp0 && npm run dev:tunnel"

echo         waiting for it to come up...
set READY=0
for /l %%i in (1,1,40) do (
    if !READY!==0 (
        timeout /t 1 /nobreak >nul
        powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2; exit 0 } catch { exit 1 }" >nul 2>&1
        if !errorlevel!==0 set READY=1
    )
)

if !READY!==0 (
    echo.
    echo   [!] Dev server did not respond within 40 seconds.
    echo       Check the "PR Platform - dev server" window for errors.
    echo       Starting ngrok anyway.
    echo.
) else (
    echo         dev server is up on http://localhost:3000
)

echo.
echo   [2/2] Opening ngrok tunnel...
start "PR Platform - ngrok" cmd /k "ngrok http 3000"

echo         waiting for the tunnel...
set PUBLIC_URL=
for /l %%i in (1,1,20) do (
    if "!PUBLIC_URL!"=="" (
        timeout /t 1 /nobreak >nul
        for /f "usebackq delims=" %%u in (`powershell -NoProfile -Command "try { ((Invoke-RestMethod -Uri 'http://localhost:4040/api/tunnels' -TimeoutSec 2).tunnels ^| Where-Object { $_.public_url -like 'https*' } ^| Select-Object -First 1).public_url } catch { '' }"`) do (
            set PUBLIC_URL=%%u
        )
    )
)

REM --- Result --------------------------------------------------------------

echo.
echo  ===========================================================
if "!PUBLIC_URL!"=="" (
    echo    Tunnel URL not detected.
    echo.
    echo    Check the ngrok window, or open the inspector at
    echo    http://localhost:4040 to see the URL.
) else (
    echo    Local:    http://localhost:3000
    echo    Public:   !PUBLIC_URL!
    echo.
    echo    Share the public URL to let others test from anywhere.
)
echo  ===========================================================
echo.
echo    Inspector: http://localhost:4040  ^(see every request^)
echo.
echo    To stop everything, run stop-dev.bat or close the two
echo    windows this script opened.
echo.

REM Offer to open the tunnel in the default browser.
if not "!PUBLIC_URL!"=="" (
    choice /c YN /n /m "   Open the public URL in your browser? [Y/N] "
    if !errorlevel!==1 start "" "!PUBLIC_URL!"
)

echo.
pause
endlocal
