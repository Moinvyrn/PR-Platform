@echo off
setlocal enabledelayedexpansion

REM ===========================================================================
REM  PR Platform - stop the dev server and the ngrok tunnel.
REM
REM  Closing the two windows by hand works too; this is here for when they have
REM  been minimised, or a previous run left something holding port 3000.
REM ===========================================================================

title PR Platform - stop

echo.
echo  ===========================================================
echo    Stopping PR Platform
echo  ===========================================================
echo.

set STOPPED=0

REM --- Anything listening on port 3000 -------------------------------------

for /f "tokens=5" %%p in ('netstat -aon ^| findstr /r /c:"LISTENING" ^| findstr ":3000 "') do (
    echo   stopping dev server ^(PID %%p^)
    taskkill /PID %%p /F >nul 2>&1
    set STOPPED=1
)

REM --- ngrok ---------------------------------------------------------------

tasklist /fi "imagename eq ngrok.exe" 2>nul | find /i "ngrok.exe" >nul
if not errorlevel 1 (
    echo   stopping ngrok
    taskkill /im ngrok.exe /F >nul 2>&1
    set STOPPED=1
)

echo.
if !STOPPED!==0 (
    echo   Nothing was running.
) else (
    echo   Done - port 3000 is free and the tunnel is closed.
)
echo.

timeout /t 3 /nobreak >nul
endlocal
