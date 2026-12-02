# Crummium 98: The Crummiest Browser Ever Made!

**Author & Credits:** Andrew D. Harris (`andrew2325@gmail.com`) with the help of Gemini!  
**License:** GNU General Public License v3.0 (`GPL-3.0-or-later`) — see [`LICENSE`](./LICENSE).

Crummium 98 is an ultra-lightweight web browser wrapped in authentic **Windows 98 window decorations**, designed to strip away modern browser UI bloat while running modern **Facebook**, **YouTube**, and the open web on **Windows 7 SP1 through Windows 11**, plus a **Companion Server mode** that lets vintage **Windows 98 SE** PCs browse modern HTTPS websites, Facebook, and YouTube through a separate modern PC on your local network.

---

## Project Structure

- **Web Preview & Companion Server (`/server.ts`, `/src/`)**
  - Interactive Windows 98 desktop & browser preview running on Express + Vite (port `3000`).
  - Includes a hardened local proxy (`/api/browse`, `/api/search`, `/api/youtube-info`) that strips scripts/trackers for ultra-light browsing.
- **Native Windows 7–11 C++ Source Kit (viewable & downloadable inside the app at `about:source`)**
  - `win7_11/crummium98_win7_11.cpp` — ~140 KB pure Win32 executable (~1.8 MB GUI shell RAM), classic Windows 98 decorations forced via `SetWindowTheme` + DWM attributes, WebView2 low-RAM flags (`--renderer-process-limit=2`, 256 MB V8 heap cap, 32 MB cache cap), live **GPU:On / GPU:Off** toggle, **Sleep** RAM suspension (`TrySuspend`), and live OS process-tree RAM monitoring.
  - `win7_11/win98_chrome.h` — Windows 98 decoration enforcer and `Toolhelp32` + `PSAPI` full child-process RAM monitor & working-set trimmer.
  - `win7_11/build_win7_11.bat` & `win7_11/CMakeLists.txt` — Ready-to-run build scripts.
- **Legacy Windows 98 SE Source (`legacy_win98/main_win98.cpp`)**
  - Minimal Win32 ANSI shell (`SUBSYSTEM:WINDOWS,4.00`) designed to connect to a companion proxy server running on a modern PC.

---

## Prerequisites for Compiling the Native Windows 7–11 Binary (`crummium98.exe`)

1. Download **Crummium98-Complete-Bundle.zip** (or **Crummium98-Win7-11-Cpp-Bundle.zip**) from inside the app and extract it so you have `C:\crummium98\win7_11\build_win7_11.bat` (note: Windows "Extract All..." may create an extra `Crummium98` subfolder, e.g. `C:\crummium98\Crummium98\win7_11\`).
2. Download the official **Microsoft.Web.WebView2** NuGet package (`https://www.nuget.org/packages/Microsoft.Web.WebView2`):
   - Rename the `.nupkg` file to `.zip` and extract it into `C:\crummium98\webview2\` (or `C:\crummium98\win7_11\webview2\` — `build_win7_11.bat` checks both automatically).
   - Verify these paths exist:
     - `webview2\build\native\include\WebView2.h`
     - `webview2\build\native\x64\WebView2LoaderStatic.lib` (for MSVC)
     - `webview2\build\native\x64\WebView2Loader.dll` (for MinGW-w64 / Clang dynamic linkage)
3. *(Windows 7 SP1 / 8.1 targets only)* Download **WebView2 Fixed Version 109.0.1518.78** and extract it to `./WebView2_Win7_Fixed109/` next to `crummium98.exe`. Windows 10 and Windows 11 already include Evergreen WebView2 built into the OS.

---

## Method 1: Compiling with Visual Studio Community (MSVC — Recommended)

1. Install **Visual Studio 2022 Community** (free) from Microsoft.
2. In the Visual Studio Installer, check the workload:
   - **Desktop development with C++** (ensure **MSVC v143 build tools**, **Windows 10/11 SDK**, and **C++ CMake tools** are selected).
3. Open **x64 Native Tools Command Prompt for VS 2022** from the Start Menu.
4. Change to the `win7_11` folder inside your extracted bundle (`cd C:\crummium98\win7_11`) — or run the root launcher in `C:\crummium98` — and execute:
   ```bat
   build_win7_11.bat
   ```
   Or compile manually from `win7_11\` with `cl.exe`:
   ```bat
   cl /nologo /std:c++17 /O1 /Os /GL /MT /EHsc /DUNICODE /D_UNICODE /D_CRT_SECURE_NO_WARNINGS ^
      /I "..\webview2\build\native\include" ^
      crummium98_win7_11.cpp ^
      /link /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01 ^
      "..\webview2\build\native\x64\WebView2LoaderStatic.lib" ^
      user32.lib gdi32.lib comctl32.lib ole32.lib oleaut32.lib shell32.lib shlwapi.lib version.lib uuid.lib psapi.lib advapi32.lib ^
      /OUT:crummium98.exe
   ```
5. Or build from `win7_11\` via **CMake**:
   ```bat
   cmake -B build -G "Visual Studio 17 2022" -A x64 -DWEBVIEW2_SDK_DIR=C:/crummium98/webview2
   cmake --build build --config MinSizeRel
   ```
   Output: `win7_11\crummium98.exe` (~140 KB, zero MSVC runtime DLL dependencies thanks to `/MT`) and standalone installer `win7_11\Crummium98Setup.exe`.

---

## Method 2: Compiling with Open-Source Compilers (MinGW-w64 / GCC & Clang/LLVM)

Because Microsoft's WRL header (`<wrl.h>`) is MSVC-specific, open-source toolchains compile `crummium98.exe` cleanly using either:
- **Clang-cl + LLD (LLVM on Windows)** with the Windows SDK headers (drop-in replacement for MSVC), OR
- **MSYS2 MinGW-w64 (`g++` / `clang++`)** using plain COM callback structs (or `mingw-w64-x86_64-headers` + `WebView2.h` + `WebView2Loader.dll`).

### Option 2A: MSYS2 MinGW-w64 (GCC `g++` — 100% Open Source)
1. Install **MSYS2** (`https://www.msys2.org`) and open the **MSYS2 UCRT64** shell.
2. Install the open-source toolchain:
   ```bash
   pacman -S --needed mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-cmake mingw-w64-ucrt-x86_64-ninja
   ```
3. Generate an import library for `WebView2Loader.dll` (so GCC can link cleanly without MSVC's `.lib`):
   ```bash
   gendef webview2/build/native/x64/WebView2Loader.dll
   dlltool -d WebView2Loader.def -l libWebView2Loader.dll.a
   ```
4. Compile with `g++` (when using plain COM callbacks instead of MSVC `<wrl.h>`, or with the Windows SDK WRL include path):
   ```bash
   g++ -Os -s -municode -mwindows -DWINVER=0x0601 -D_WIN32_WINNT=0x0601 \
       -I./webview2/build/native/include \
       crummium98_win7_11.cpp \
       -L. -lWebView2Loader -luser32 -lgdi32 -lcomctl32 -lole32 -lpsapi -ladvapi32 \
       -static-libgcc -static-libstdc++ \
       -o crummium98.exe
   ```
   Place `WebView2Loader.dll` in the same folder as `crummium98.exe`.

### Option 2B: Open-Source LLVM / Clang (`clang-cl` + `lld-link`)
1. Install **LLVM** (`https://releases.llvm.org`) or via MSYS2 (`mingw-w64-ucrt-x86_64-clang`).
2. From a Windows SDK environment, run `clang-cl` as a drop-in open-source compiler:
   ```bat
   clang-cl /nologo /O1 /Os /MT /EHsc /DUNICODE /D_UNICODE ^
      /I ".\webview2\build\native\include" ^
      crummium98_win7_11.cpp ^
      /link /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01 ^
      ".\webview2\build\native\x64\WebView2LoaderStatic.lib" ^
      user32.lib gdi32.lib comctl32.lib ole32.lib psapi.lib advapi32.lib ^
      /OUT:crummium98.exe
   ```

### Option 2C: Compiling the Legacy Windows 98 SE Shell with Open Watcom or MinGW-32
- **MinGW-w64 (32-bit `i686-w64-mingw32-g++`)**:
  ```bash
  i686-w64-mingw32-g++ -Os -s -mwindows -DWINVER=0x0410 -D_WIN32_WINNT=0x0410 \
      legacy_win98/main_win98.cpp -luser32 -lgdi32 -lcomctl32 \
      -Wl,--subsystem,windows:4.0 -o crummium98_legacy.exe
  ```
- **Open Watcom C/C++ v2** (open source, native Win98 PE 4.00 target):
  ```bat
  wcl386 -bt=nt -l=nt_win -os -s legacy_win98\main_win98.cpp
  ```

---

## Building the Standalone Pure Win32 C++ Installer (`Crummium98Setup.exe`)

Crummium 98 ships with its own **zero-dependency pure Win32 C++ Setup Wizard** (`crummium98_setup.cpp` + `crummium98_setup.rc` inside `about:source`)—no Inno Setup or NSIS required. Users can choose:

- **Crummium 98 Browser (`crummium98.exe`)** + optional **GPU Mode** shortcut (`--enable-gpu`)
- **Win98 SE Companion Proxy Server** (`start_win98_server.bat` for serving a separate Windows 98 SE PC)
- **Open Windows Firewall Ports 3000 & 8080** (elevated via UAC only if checked)
- **Auto-Start Win98 SE Companion Server on Login**
- **Desktop & Start Menu Shortcuts**

### With Visual Studio 2022 Community (One-Click)
Run `build_win7_11.bat` from the **x64 Native Tools Command Prompt for VS 2022**—it compiles `crummium98.exe`, embeds it via `rc.exe crummium98_setup.rc`, and outputs the standalone `Crummium98Setup.exe`.

### With Open-Source MinGW-w64 (`windres` + `g++`)
```bash
windres crummium98_setup.rc -O coff -o crummium98_setup.res
g++ -Os -s -municode -mwindows -DWINVER=0x0601 -D_WIN32_WINNT=0x0601 \
    crummium98_setup.cpp crummium98_setup.res \
    -luser32 -lgdi32 -lcomctl32 -lole32 -lshell32 -luuid -lpsapi -ladvapi32 \
    -static-libgcc -static-libstdc++ \
    -o Crummium98Setup.exe
```

### With Open-Source LLVM / Clang (`llvm-rc` + `clang-cl`)
```bat
llvm-rc /fo crummium98_setup.res crummium98_setup.rc
clang-cl /nologo /O1 /Os /MT /EHsc /DUNICODE /D_UNICODE ^
   crummium98_setup.cpp crummium98_setup.res ^
   /link /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01 ^
   user32.lib gdi32.lib comctl32.lib ole32.lib shell32.lib uuid.lib psapi.lib advapi32.lib ^
   /OUT:Crummium98Setup.exe
```

---

## Running the Companion Server (for Web Preview & Windows 98 SE Proxy)

To run the Node.js companion server on a modern PC (Windows 10/11, Linux, or Raspberry Pi):

```bash
npm install
npm run build
npm start
```

The server listens on `http://0.0.0.0:3000`. Open `about:win98-server` inside Crummium 98 for the full step-by-step guide to connecting a real Windows 98 SE computer over your LAN (including **Browservice** / **WRP** remote rendering setup for interactive Facebook and YouTube playback on Windows 98 SE).

---

## License

Crummium 98 is free software licensed under the **GNU General Public License v3.0 (GPL-3.0-or-later)**.  
Copyright (C) 2026 **Andrew D. Harris (`andrew2325@gmail.com`) with the help of Gemini!**
