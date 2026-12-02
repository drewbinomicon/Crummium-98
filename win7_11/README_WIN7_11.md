# Crummium 98: The Crummiest Browser Ever Made! (Windows 7 SP1 – Windows 11)

Renders full **Facebook.com**, **YouTube.com** (1080p/4K H.264/VP9/AV1 video + full modern JavaScript), and any modern website inside the lightest possible Win32 GUI using **authentic Windows 98 window decorations**, packaged with a **custom pure Win32 C++ installer (`Crummium98Setup.exe`)**.

## What Crummium98Setup.exe Lets Users Choose

- **Crummium 98 Browser (`crummium98.exe`)** + optional **GPU Mode** shortcut (`--enable-gpu`)
- **Win98 SE Companion Proxy Server** (`start_win98_server.bat` to serve a separate Windows 98 SE PC over LAN)
- **Open Windows Firewall Ports 3000 & 8080** (optional UAC prompt)
- **Auto-start Win98 SE Companion Server on Windows Login** (optional)
- **Desktop & Start Menu Shortcuts**

## Compiling Both Browser & Standalone Installer (Visual Studio Community)

1. Install **Visual Studio 2022 Community** with the **Desktop development with C++** workload.
2. Download the **Microsoft.Web.WebView2** NuGet package, rename `.nupkg` to `.zip`, and extract into `./webview2/` (or `../webview2/`).
3. Open **x64 Native Tools Command Prompt for VS 2022** and run `build_win7_11.bat` (builds `crummium98.exe`, embeds it via `rc.exe`, and outputs standalone `Crummium98Setup.exe`).

## Compiling with Open-Source Compilers (MinGW-w64 / GCC & Clang/LLVM)

- **Installer with MSYS2 MinGW-w64 (`windres` + `g++`)**:
  1. `windres crummium98_setup.rc -O coff -o crummium98_setup.res`
  2. `g++ -Os -s -municode -mwindows -DWINVER=0x0601 -D_WIN32_WINNT=0x0601 crummium98_setup.cpp crummium98_setup.res -luser32 -lgdi32 -lcomctl32 -lole32 -lshell32 -luuid -lpsapi -ladvapi32 -static-libgcc -static-libstdc++ -o Crummium98Setup.exe`
- **Browser + Installer with LLVM/Clang (`llvm-rc` + `clang-cl`)**:
  Replace `rc` with `llvm-rc` and `cl` with `clang-cl` in `build_win7_11.bat`.

## License

Licensed under **GNU GPL v3.0 (GPL-3.0-or-later)**.
Copyright (C) 2026 **Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!**
