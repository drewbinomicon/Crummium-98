@echo off
setlocal
cd /d "%~dp0"
REM Crummium 98 (Windows 7 SP1 - Windows 11) Complete Build + Standalone Installer Script
REM Prerequisites:
REM   1. Visual Studio 2022 Community (x64 Native Tools Command Prompt)
REM   2. Microsoft.Web.WebView2 NuGet package extracted to .\webview2\ (or ..\webview2\)

set "WV2_ROOT="
if exist ".\webview2\build\native\include\WebView2.h" set "WV2_ROOT=.\webview2"
if not defined WV2_ROOT if exist "..\webview2\build\native\include\WebView2.h" set "WV2_ROOT=..\webview2"

if not defined WV2_ROOT (
    echo ERROR: WebView2 SDK not found!
    echo Download Microsoft.Web.WebView2 from https://www.nuget.org/packages/Microsoft.Web.WebView2
    echo Rename the .nupkg to .zip and extract it into .\webview2\ or ..\webview2\
    exit /b 1
)

set "WV2_INC=%WV2_ROOT%\build\native\include"
set "WV2_LIB=%WV2_ROOT%\build\native\x64\WebView2LoaderStatic.lib"

echo Using WebView2 SDK from: %WV2_ROOT%
echo [1/4] Compiling browser icon & graphic resources (crummium98.rc)...
rc /nologo /fo crummium98.res crummium98.rc
if %errorlevel% neq 0 (
    echo Resource compilation failed for crummium98.rc. Ensure crummium98.ico and crummium98_ants_cookie.jpg exist here.
    exit /b 1
)

echo [2/4] Compiling crummium98.exe (SUBSYSTEM:WINDOWS,6.01)...
cl /nologo /std:c++17 /O1 /Os /GL /MT /EHsc /DUNICODE /D_UNICODE /D_CRT_SECURE_NO_WARNINGS ^
   /I "%WV2_INC%" ^
   crummium98_win7_11.cpp crummium98.res ^
   /link /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01 ^
   "%WV2_LIB%" user32.lib gdi32.lib comctl32.lib ole32.lib oleaut32.lib shell32.lib shlwapi.lib version.lib uuid.lib psapi.lib advapi32.lib ^
   /OUT:crummium98.exe

if %errorlevel% neq 0 (
    echo Build failed on crummium98.exe. Verify WebView2 SDK path in %WV2_ROOT%
    exit /b 1
)

echo [3/4] Embedding payload into crummium98_setup.res...
rc /nologo /fo crummium98_setup.res crummium98_setup.rc
if %errorlevel% neq 0 (
    echo Resource compilation failed. Ensure crummium98.ico, crummium98.exe, start_win98_server.bat, README_WIN7_11.md, and LICENSE exist here.
    exit /b 1
)

echo [4/4] Compiling standalone Win32 installer Crummium98Setup.exe...
cl /nologo /std:c++17 /O1 /Os /GL /MT /EHsc /DUNICODE /D_UNICODE /D_CRT_SECURE_NO_WARNINGS ^
   crummium98_setup.cpp crummium98_setup.res ^
   /link /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01 ^
   user32.lib gdi32.lib comctl32.lib ole32.lib shell32.lib uuid.lib psapi.lib advapi32.lib ^
   /OUT:Crummium98Setup.exe

if %errorlevel% neq 0 (
    echo Build failed on Crummium98Setup.exe.
    exit /b 1
)

echo.
echo Build succeeded!
echo   - Portable Browser:     crummium98.exe
echo   - Standalone Installer: Crummium98Setup.exe (includes Browser + Win98 SE Server options)
