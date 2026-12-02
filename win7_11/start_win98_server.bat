@echo off
title Crummium 98 — Win98 SE Companion Server Launcher
echo ====================================================================
echo   Crummium 98: Win98 SE Modern-Web Companion Server
echo   GPL v3.0 — Andrew D. Harris with the help of Gemini!
echo ====================================================================
echo.
echo Your modern PC LAN IPv4 addresses (connect Win98 SE to this IP):
ipconfig | findstr /i "IPv4"
echo.
echo Choose which server mode to launch for your Windows 98 SE PC:
echo   [1] Browservice Server (Port 8080 - Full Interactive Facebook & YouTube)
echo   [2] Crummium 98 Companion Node.js Server (Port 3000 - Strip-Proxy & Web UI)
echo   [3] Quit
echo.
set /p CHOICE="Enter 1, 2, or 3: "

if "%CHOICE%"=="1" goto :BROWSERVICE
if "%CHOICE%"=="2" goto :NODESERVER
exit /b 0

:BROWSERVICE
if exist ".\browservice\browservice.exe" (
    echo Starting Browservice on http://0.0.0.0:8080 ...
    echo On Windows 98 SE, open http://<YOUR-LAN-IP>:8080
    .\browservice\browservice.exe --vice-opt-http-listen-addr=0.0.0.0:8080 --window-limit=4 --initial-quality=75
    pause
    exit /b 0
) else (
    echo browservice.exe not found in .\browservice\
    echo Download Browservice from https://github.com/ttalvitie/browservice/releases
    echo and extract it into .\browservice\ inside this folder.
    pause
    exit /b 1
)

:NODESERVER
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Node.js is not installed. Download Node.js 20 LTS from https://nodejs.org
    pause
    exit /b 1
)
if not exist "package.json" (
    echo Copy the Crummium 98 web server files (package.json, server.ts, src\) here first.
    pause
    exit /b 1
)
echo Starting Crummium 98 Companion Server on http://0.0.0.0:3000 ...
call npm install
call npm run build
call npm start
pause
