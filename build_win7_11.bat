@echo off
REM Crummium 98 Convenience Build Launcher
REM Forwards to win7_11\build_win7_11.bat to compile crummium98.exe + Crummium98Setup.exe
cd /d "%~dp0win7_11"
call build_win7_11.bat %*
