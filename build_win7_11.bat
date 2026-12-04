@echo off
REM Crummium 98 Visual Studio Community Build Launcher
REM Double-click to run win7_11\build_win7_11.ps1 and compile crummium98.exe + Crummium98Setup.exe
cd /d "%~dp0win7_11"
call build_win7_11.bat %*
