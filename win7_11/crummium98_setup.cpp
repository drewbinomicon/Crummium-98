/*
 * Crummium 98: The Crummiest Browser Ever Made! — Pure Win32 C++ Setup Wizard
 * File: win7_11/crummium98_setup.cpp
 * License: GNU GPL v3.0 (GPL-3.0-or-later)
 * Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!
 *
 * Compiles with Visual Studio Community (cl.exe), LLVM/Clang (clang-cl), or MinGW-w64 (g++).
 * Embeds crummium98.exe + Win98 SE Companion Server files via crummium98_setup.rc.
 */

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <commctrl.h>
#include <shlobj.h>
#include <shellapi.h>
#include <objbase.h>
#include <string>
#include "win98_chrome.h"

/* Resource IDs matching crummium98_setup.rc */
#define IDR_CRUMMIUM_EXE    1001
#define IDR_SERVER_BAT      1002
#define IDR_README_MD       1003
#define IDR_LICENSE_TXT     1004

/* Setup Wizard Control IDs */
#define IDC_EDIT_DIR        201
#define IDC_BTN_BROWSE      202
#define IDC_CHK_BROWSER     203
#define IDC_CHK_GPU_LINK    204
#define IDC_CHK_SERVER      205
#define IDC_CHK_FIREWALL    206
#define IDC_CHK_AUTOSTART   207
#define IDC_CHK_SHORTCUTS   208
#define IDC_PROGRESS        209
#define IDC_STATUS_TEXT     210
#define IDC_BTN_INSTALL     211
#define IDC_BTN_EXIT        212

static HFONT g_hFont     = nullptr;
static HFONT g_hBoldFont = nullptr;
static HWND  g_hDir      = nullptr;
static HWND  g_hChkBrowser   = nullptr;
static HWND  g_hChkGpuLink   = nullptr;
static HWND  g_hChkServer    = nullptr;
static HWND  g_hChkFirewall  = nullptr;
static HWND  g_hChkAutostart = nullptr;
static HWND  g_hChkShortcuts = nullptr;
static HWND  g_hProgress     = nullptr;
static HWND  g_hStatus       = nullptr;
static HWND  g_hBtnInstall   = nullptr;

static void SetStatus(const wchar_t* text, int pct) {
    if (g_hStatus) SetWindowTextW(g_hStatus, text);
    if (g_hProgress) SendMessageW(g_hProgress, PBM_SETPOS, pct, 0);
}

static bool EnsureDirectoryExists(const std::wstring& dir) {
    int res = SHCreateDirectoryExW(nullptr, dir.c_str(), nullptr);
    return (res == ERROR_SUCCESS || res == ERROR_ALREADY_EXISTS || res == ERROR_FILE_EXISTS);
}

static bool ExtractResourceOrSibling(HINSTANCE hInst, int resId, const wchar_t* siblingName, const std::wstring& destPath) {
    HRSRC hRes = FindResourceW(hInst, MAKEINTRESOURCEW(resId), RT_RCDATA);
    if (hRes) {
        HGLOBAL hMem = LoadResource(hInst, hRes);
        DWORD sz = SizeofResource(hInst, hRes);
        const void* data = hMem ? LockResource(hMem) : nullptr;
        if (data && sz > 0) {
            HANDLE hFile = CreateFileW(destPath.c_str(), GENERIC_WRITE, 0, nullptr,
                                       CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
            if (hFile != INVALID_HANDLE_VALUE) {
                DWORD written = 0;
                BOOL ok = WriteFile(hFile, data, sz, &written, nullptr);
                CloseHandle(hFile);
                if (ok && written == sz) return true;
            }
        }
    }
    /* Fallback: copy from the same folder as Crummium98Setup.exe if built without .rc resources */
    wchar_t exeDir[MAX_PATH] = { 0 };
    GetModuleFileNameW(nullptr, exeDir, MAX_PATH);
    wchar_t* slash = wcsrchr(exeDir, L'\\');
    if (slash) *(slash + 1) = L'\0';
    std::wstring src = std::wstring(exeDir) + siblingName;
    return CopyFileW(src.c_str(), destPath.c_str(), FALSE) != FALSE;
}

static bool CreateShortcut(const std::wstring& lnkPath, const std::wstring& targetPath,
                           const std::wstring& args, const std::wstring& workDir,
                           const std::wstring& desc) {
    IShellLinkW* psl = nullptr;
    HRESULT hr = CoCreateInstance(CLSID_ShellLink, nullptr, CLSCTX_INPROC_SERVER,
                                  IID_IShellLinkW, (void**)&psl);
    if (FAILED(hr) || !psl) return false;

    psl->SetPath(targetPath.c_str());
    if (!args.empty()) psl->SetArguments(args.c_str());
    if (!workDir.empty()) psl->SetWorkingDirectory(workDir.c_str());
    if (!desc.empty()) psl->SetDescription(desc.c_str());

    IPersistFile* ppf = nullptr;
    bool ok = false;
    if (SUCCEEDED(psl->QueryInterface(IID_IPersistFile, (void**)&ppf)) && ppf) {
        ok = SUCCEEDED(ppf->Save(lnkPath.c_str(), TRUE));
        ppf->Release();
    }
    psl->Release();
    return ok;
}

static std::wstring GetSpecialDir(int csidl) {
    wchar_t buf[MAX_PATH] = { 0 };
    if (SUCCEEDED(SHGetFolderPathW(nullptr, csidl, nullptr, SHGFP_TYPE_CURRENT, buf))) {
        return std::wstring(buf);
    }
    return L"";
}

static const wchar_t* UNINSTALL_REG_SUBKEY =
    L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Crummium98";

static void SetRegSz(HKEY hKey, const wchar_t* name, const std::wstring& val) {
    RegSetValueExW(hKey, name, 0, REG_SZ,
                   (const BYTE*)val.c_str(),
                   (DWORD)((val.size() + 1) * sizeof(wchar_t)));
}

static void SetRegDword(HKEY hKey, const wchar_t* name, DWORD val) {
    RegSetValueExW(hKey, name, 0, REG_DWORD, (const BYTE*)&val, sizeof(DWORD));
}

static void RegisterAddRemovePrograms(const std::wstring& installDir,
                                      const std::wstring& uninstallExe,
                                      const std::wstring& iconTarget) {
    HKEY hKey = nullptr;
    if (RegCreateKeyExW(HKEY_CURRENT_USER, UNINSTALL_REG_SUBKEY, 0, nullptr,
                        REG_OPTION_NON_VOLATILE, KEY_WRITE, nullptr, &hKey, nullptr) != ERROR_SUCCESS) {
        return;
    }
    SetRegSz(hKey, L"DisplayName",          L"Crummium 98: The Crummiest Browser Ever Made!");
    SetRegSz(hKey, L"DisplayVersion",       L"1.0.0");
    SetRegSz(hKey, L"Publisher",            L"Andrew D. Harris with the help of Gemini! (GNU GPL v3.0)");
    SetRegSz(hKey, L"DisplayIcon",          iconTarget + L",0");
    SetRegSz(hKey, L"InstallLocation",      installDir);
    SetRegSz(hKey, L"UninstallString",      L"\"" + uninstallExe + L"\" --uninstall");
    SetRegSz(hKey, L"QuietUninstallString", L"\"" + uninstallExe + L"\" --uninstall --quiet");
    SetRegDword(hKey, L"NoModify",      1);
    SetRegDword(hKey, L"NoRepair",      1);
    SetRegDword(hKey, L"EstimatedSize", 1024);
    RegCloseKey(hKey);
}

static void DeleteDirectoryRecursive(const std::wstring& path) {
    if (path.size() < 4) return; /* Safety guard against root paths */
    std::wstring dblNull = path;
    dblNull.push_back(L'\0');
    dblNull.push_back(L'\0');

    SHFILEOPSTRUCTW op = {};
    op.wFunc  = FO_DELETE;
    op.pFrom  = dblNull.c_str();
    op.fFlags = FOF_SILENT | FOF_NOCONFIRMATION | FOF_NOERRORUI;
    SHFileOperationW(&op);
}

static int RunUninstaller(bool quiet) {
    /* Locate install folder from registry or fallback to folder of uninstall.exe */
    std::wstring installDir;
    HKEY hKey = nullptr;
    if (RegOpenKeyExW(HKEY_CURRENT_USER, UNINSTALL_REG_SUBKEY, 0, KEY_READ, &hKey) == ERROR_SUCCESS) {
        wchar_t buf[MAX_PATH] = { 0 };
        DWORD cb = sizeof(buf);
        DWORD type = 0;
        if (RegQueryValueExW(hKey, L"InstallLocation", nullptr, &type, (LPBYTE)buf, &cb) == ERROR_SUCCESS &&
            type == REG_SZ && buf[0]) {
            installDir = buf;
        }
        RegCloseKey(hKey);
    }

    wchar_t selfExe[MAX_PATH] = { 0 };
    GetModuleFileNameW(nullptr, selfExe, MAX_PATH);
    if (installDir.empty()) {
        installDir = selfExe;
        size_t pos = installDir.find_last_of(L"\\/");
        if (pos != std::wstring::npos) installDir.resize(pos);
    }

    if (!quiet) {
        std::wstring prompt =
            L"Are you sure you want to completely uninstall Crummium 98?\n\n"
            L"Folder to remove:\n" + installDir + L"\n\n"
            L"All Crummium 98 files, shortcuts, and Add or Remove Programs entries will be deleted.";
        if (MessageBoxW(nullptr, prompt.c_str(), L"Uninstall Crummium 98",
                        MB_YESNO | MB_ICONQUESTION) != IDYES) {
            return 0;
        }
    }

    /* 1. Remove Desktop, Start Menu, and Startup shortcuts */
    std::wstring desktop = GetSpecialDir(CSIDL_DESKTOPDIRECTORY);
    if (!desktop.empty()) {
        DeleteFileW((desktop + L"\\Crummium 98.lnk").c_str());
        DeleteFileW((desktop + L"\\Crummium Win98 SE Server.lnk").c_str());
    }
    std::wstring startMenu = GetSpecialDir(CSIDL_PROGRAMS);
    if (!startMenu.empty()) {
        DeleteDirectoryRecursive(startMenu + L"\\Crummium 98");
    }
    std::wstring startup = GetSpecialDir(CSIDL_STARTUP);
    if (!startup.empty()) {
        DeleteFileW((startup + L"\\Crummium Win98 SE Server.lnk").c_str());
    }

    /* 2. Remove installed files and WebView2 profile cache */
    if (installDir.size() >= 4) {
        DeleteFileW((installDir + L"\\crummium98.exe").c_str());
        DeleteFileW((installDir + L"\\start_win98_server.bat").c_str());
        DeleteFileW((installDir + L"\\README.md").c_str());
        DeleteFileW((installDir + L"\\LICENSE.txt").c_str());
        DeleteFileW((installDir + L"\\links.ini").c_str());
        DeleteDirectoryRecursive(installDir + L"\\profile");
    }

    /* 3. Remove Windows Add or Remove Programs registry entry */
    RegDeleteKeyW(HKEY_CURRENT_USER, UNINSTALL_REG_SUBKEY);

    /* 4. Schedule self-deletion of uninstall.exe and empty install folder after exit */
    std::wstring uninstExe = installDir + L"\\uninstall.exe";
    std::wstring cmd =
        L"cmd.exe /c \"ping 127.0.0.1 -n 3 >nul & del /f /q \"" + uninstExe +
        L"\" & rmdir \"" + installDir + L"\"\"";
    STARTUPINFOW si = { sizeof(si) };
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    PROCESS_INFORMATION pi = {};
    if (CreateProcessW(nullptr, &cmd[0], nullptr, nullptr, FALSE, CREATE_NO_WINDOW,
                       nullptr, nullptr, &si, &pi)) {
        CloseHandle(pi.hThread);
        CloseHandle(pi.hProcess);
    }

    if (!quiet) {
        MessageBoxW(nullptr,
            L"Crummium 98 has been completely uninstalled.",
            L"Crummium 98 Uninstalled", MB_OK | MB_ICONINFORMATION);
    }
    return 0;
}

static void SyncCheckboxStates() {
    bool browserOn = (SendMessageW(g_hChkBrowser, BM_GETCHECK, 0, 0) == BST_CHECKED);
    bool serverOn  = (SendMessageW(g_hChkServer,  BM_GETCHECK, 0, 0) == BST_CHECKED);
    EnableWindow(g_hChkGpuLink,   browserOn ? TRUE : FALSE);
    EnableWindow(g_hChkFirewall,  serverOn  ? TRUE : FALSE);
    EnableWindow(g_hChkAutostart, serverOn  ? TRUE : FALSE);
}

static void RunInstallation(HWND hwnd) {
    bool wantBrowser   = (SendMessageW(g_hChkBrowser,   BM_GETCHECK, 0, 0) == BST_CHECKED);
    bool wantGpuLink   = (SendMessageW(g_hChkGpuLink,   BM_GETCHECK, 0, 0) == BST_CHECKED) && wantBrowser;
    bool wantServer    = (SendMessageW(g_hChkServer,    BM_GETCHECK, 0, 0) == BST_CHECKED);
    bool wantFirewall  = (SendMessageW(g_hChkFirewall,  BM_GETCHECK, 0, 0) == BST_CHECKED) && wantServer;
    bool wantAutostart = (SendMessageW(g_hChkAutostart, BM_GETCHECK, 0, 0) == BST_CHECKED) && wantServer;
    bool wantShortcuts = (SendMessageW(g_hChkShortcuts, BM_GETCHECK, 0, 0) == BST_CHECKED);

    if (!wantBrowser && !wantServer) {
        MessageBoxW(hwnd, L"Please select at least one component to install.",
                    L"Crummium 98 Setup", MB_ICONWARNING);
        return;
    }

    wchar_t dirBuf[MAX_PATH] = { 0 };
    GetWindowTextW(g_hDir, dirBuf, MAX_PATH);
    std::wstring installDir(dirBuf);
    while (!installDir.empty() && (installDir.back() == L'\\' || installDir.back() == L'/')) {
        installDir.pop_back();
    }
    if (installDir.size() < 3) {
        MessageBoxW(hwnd, L"Please choose a valid installation directory.",
                    L"Crummium 98 Setup", MB_ICONWARNING);
        return;
    }

    EnableWindow(g_hBtnInstall, FALSE);
    HINSTANCE hInst = GetModuleHandleW(nullptr);

    SetStatus(L"Creating installation folder...", 10);
    if (!EnsureDirectoryExists(installDir)) {
        MessageBoxW(hwnd,
            L"Could not create the selected folder.\nChoose a user-writable folder (or run Setup as Administrator).",
            L"Crummium 98 Setup", MB_ICONERROR);
        EnableWindow(g_hBtnInstall, TRUE);
        return;
    }

    std::wstring browserExe = installDir + L"\\crummium98.exe";
    std::wstring serverBat  = installDir + L"\\start_win98_server.bat";

    if (wantBrowser) {
        SetStatus(L"Installing Crummium 98 Browser (crummium98.exe)...", 30);
        if (!ExtractResourceOrSibling(hInst, IDR_CRUMMIUM_EXE, L"crummium98.exe", browserExe)) {
            MessageBoxW(hwnd,
                L"Could not extract crummium98.exe.\nEnsure crummium98_setup.rc was linked or place crummium98.exe next to Setup.",
                L"Crummium 98 Setup", MB_ICONERROR);
            EnableWindow(g_hBtnInstall, TRUE);
            return;
        }
    }

    if (wantServer) {
        SetStatus(L"Installing Win98 SE Companion Server launcher...", 50);
        ExtractResourceOrSibling(hInst, IDR_SERVER_BAT, L"start_win98_server.bat", serverBat);
    }

    SetStatus(L"Writing README, GNU GPL v3.0 LICENSE, and Uninstaller...", 65);
    ExtractResourceOrSibling(hInst, IDR_README_MD,   L"README_WIN7_11.md", installDir + L"\\README.md");
    ExtractResourceOrSibling(hInst, IDR_LICENSE_TXT, L"LICENSE",           installDir + L"\\LICENSE.txt");

    /* Copy self as uninstall.exe and register in Windows Add or Remove Programs */
    wchar_t selfExe[MAX_PATH] = { 0 };
    GetModuleFileNameW(nullptr, selfExe, MAX_PATH);
    std::wstring uninstallExe = installDir + L"\\uninstall.exe";
    CopyFileW(selfExe, uninstallExe.c_str(), FALSE);
    RegisterAddRemovePrograms(installDir, uninstallExe, wantBrowser ? browserExe : uninstallExe);

    if (wantShortcuts) {
        SetStatus(L"Creating Desktop and Start Menu shortcuts...", 80);
        std::wstring desktop = GetSpecialDir(CSIDL_DESKTOPDIRECTORY);
        std::wstring startMenu = GetSpecialDir(CSIDL_PROGRAMS) + L"\\Crummium 98";
        EnsureDirectoryExists(startMenu);

        if (wantBrowser) {
            if (!desktop.empty()) {
                CreateShortcut(desktop + L"\\Crummium 98.lnk", browserExe, L"", installDir,
                               L"Crummium 98: The Crummiest Browser Ever Made!");
            }
            CreateShortcut(startMenu + L"\\Crummium 98.lnk", browserExe, L"", installDir,
                           L"Crummium 98: The Crummiest Browser Ever Made!");
            if (wantGpuLink) {
                CreateShortcut(startMenu + L"\\Crummium 98 (GPU Mode).lnk", browserExe, L"--enable-gpu",
                               installDir, L"Crummium 98 with Hardware GPU Acceleration Enabled");
            }
        }
        if (wantServer) {
            if (!desktop.empty()) {
                CreateShortcut(desktop + L"\\Crummium Win98 SE Server.lnk", serverBat, L"", installDir,
                               L"Start Win98 SE Companion Server (Browservice / Node.js Proxy)");
            }
            CreateShortcut(startMenu + L"\\Start Win98 SE Companion Server.lnk", serverBat, L"", installDir,
                           L"Start Win98 SE Companion Server on this PC");
        }
        CreateShortcut(startMenu + L"\\Uninstall Crummium 98.lnk", uninstallExe, L"--uninstall", installDir,
                       L"Uninstall Crummium 98 from this computer");
    }

    if (wantAutostart) {
        std::wstring startup = GetSpecialDir(CSIDL_STARTUP);
        if (!startup.empty()) {
            CreateShortcut(startup + L"\\Crummium Win98 SE Server.lnk", serverBat, L"", installDir,
                           L"Auto-start Crummium 98 Win98 SE Companion Server");
        }
    }

    if (wantFirewall) {
        SetStatus(L"Requesting elevation to open LAN Firewall ports 3000 & 8080...", 90);
        ShellExecuteW(hwnd, L"runas", L"netsh.exe",
            L"advfirewall firewall add rule name=\"Crummium 98 Win98SE Server (3000)\" dir=in action=allow protocol=TCP localport=3000",
            nullptr, SW_HIDE);
        ShellExecuteW(hwnd, L"runas", L"netsh.exe",
            L"advfirewall firewall add rule name=\"Crummium 98 Browservice (8080)\" dir=in action=allow protocol=TCP localport=8080",
            nullptr, SW_HIDE);
    }

    SetStatus(L"Installation complete!", 100);
    EnableWindow(g_hBtnInstall, TRUE);

    if (wantBrowser) {
        int ans = MessageBoxW(hwnd,
            L"Crummium 98 was installed successfully!\n\nLaunch Crummium 98 now?",
            L"Crummium 98 Setup Complete", MB_YESNO | MB_ICONINFORMATION);
        if (ans == IDYES) {
            ShellExecuteW(nullptr, L"open", browserExe.c_str(), nullptr, installDir.c_str(), SW_SHOWNORMAL);
        }
    } else {
        MessageBoxW(hwnd,
            L"Crummium 98 Win98 SE Companion Server files were installed successfully!\n"
            L"Run start_win98_server.bat on this PC to serve your Windows 98 SE machine over LAN.",
            L"Crummium 98 Setup Complete", MB_OK | MB_ICONINFORMATION);
    }
}

static LRESULT CALLBACK SetupWndProc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
        case WM_CREATE: {
            CH98_ForceWin98Decorations(hwnd);
            g_hFont = (HFONT)GetStockObject(DEFAULT_GUI_FONT);
            LOGFONTW lf = {};
            GetObjectW(g_hFont, sizeof(lf), &lf);
            lf.lfWeight = FW_BOLD;
            g_hBoldFont = CreateFontIndirectW(&lf);

            auto mkCtrl = [&](const wchar_t* cls, const wchar_t* text, DWORD style, DWORD exStyle,
                              int x, int y, int w, int h, int id, bool bold = false) -> HWND {
                HWND c = CreateWindowExW(exStyle, cls, text, WS_CHILD | WS_VISIBLE | style,
                                         x, y, w, h, hwnd, (HMENU)(INT_PTR)id, GetModuleHandleW(nullptr), nullptr);
                SendMessageW(c, WM_SETFONT, (WPARAM)(bold ? g_hBoldFont : g_hFont), TRUE);
                CH98_ForceWin98Decorations(c);
                return c;
            };

            /* Install Folder Group */
            mkCtrl(L"BUTTON", L"Installation Folder", BS_GROUPBOX, 0, 14, 64, 476, 56, 0, true);
            std::wstring defaultDir = GetSpecialDir(CSIDL_LOCAL_APPDATA);
            defaultDir = defaultDir.empty() ? L"C:\\Crummium98" : (defaultDir + L"\\Crummium98");
            g_hDir = mkCtrl(L"EDIT", defaultDir.c_str(), ES_AUTOHSCROLL, WS_EX_CLIENTEDGE, 26, 86, 372, 22, IDC_EDIT_DIR);
            mkCtrl(L"BUTTON", L"Browse...", BS_PUSHBUTTON, 0, 406, 85, 72, 24, IDC_BTN_BROWSE);

            /* Select Components Group */
            mkCtrl(L"BUTTON", L"Select Components to Install", BS_GROUPBOX, 0, 14, 128, 476, 166, 0, true);
            g_hChkBrowser   = mkCtrl(L"BUTTON", L"Crummium 98 Browser (crummium98.exe for Windows 7-11)", BS_AUTOCHECKBOX, 0, 28, 150, 448, 20, IDC_CHK_BROWSER, true);
            g_hChkGpuLink   = mkCtrl(L"BUTTON", L"Also add Start Menu shortcut with GPU acceleration (--enable-gpu)", BS_AUTOCHECKBOX, 0, 46, 172, 430, 18, IDC_CHK_GPU_LINK);
            g_hChkServer    = mkCtrl(L"BUTTON", L"Install Win98 SE Companion Proxy Server (for serving a separate Win98 SE PC)", BS_AUTOCHECKBOX, 0, 28, 198, 448, 20, IDC_CHK_SERVER, true);
            g_hChkFirewall  = mkCtrl(L"BUTTON", L"Open Windows Firewall TCP ports 3000 & 8080 for LAN Win98 SE access (UAC)", BS_AUTOCHECKBOX, 0, 46, 220, 430, 18, IDC_CHK_FIREWALL);
            g_hChkAutostart = mkCtrl(L"BUTTON", L"Auto-start Win98 SE Companion Server on Windows login", BS_AUTOCHECKBOX, 0, 46, 240, 430, 18, IDC_CHK_AUTOSTART);
            g_hChkShortcuts = mkCtrl(L"BUTTON", L"Create Desktop and Start Menu shortcuts", BS_AUTOCHECKBOX, 0, 28, 266, 448, 20, IDC_CHK_SHORTCUTS);

            SendMessageW(g_hChkBrowser,   BM_SETCHECK, BST_CHECKED, 0);
            SendMessageW(g_hChkShortcuts, BM_SETCHECK, BST_CHECKED, 0);
            SyncCheckboxStates();

            /* Progress & Status */
            g_hStatus = mkCtrl(L"STATIC", L"Ready to install Crummium 98 (GNU GPL v3.0 — Andrew D. Harris with Gemini!)",
                               SS_LEFT, 0, 16, 304, 472, 18, IDC_STATUS_TEXT);
            g_hProgress = CreateWindowExW(0, PROGRESS_CLASSW, nullptr, WS_CHILD | WS_VISIBLE | PBS_SMOOTH,
                                          14, 324, 476, 18, hwnd, (HMENU)IDC_PROGRESS, GetModuleHandleW(nullptr), nullptr);
            CH98_ForceWin98Decorations(g_hProgress);
            SendMessageW(g_hProgress, PBM_SETRANGE, 0, MAKELPARAM(0, 100));

            /* Action Buttons */
            g_hBtnInstall = mkCtrl(L"BUTTON", L"Install Now", BS_DEFPUSHBUTTON, 0, 296, 354, 100, 26, IDC_BTN_INSTALL, true);
            mkCtrl(L"BUTTON", L"Exit", BS_PUSHBUTTON, 0, 404, 354, 86, 26, IDC_BTN_EXIT);
            return 0;
        }

        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC hdc = BeginPaint(hwnd, &ps);
            /* Classic Win98 Navy Header Banner */
            RECT hdr = { 0, 0, 520, 52 };
            HBRUSH hNavy = CreateSolidBrush(RGB(0, 0, 128));
            FillRect(hdc, &hdr, hNavy);
            DeleteObject(hNavy);

            SetBkMode(hdc, TRANSPARENT);
            SetTextColor(hdc, RGB(255, 255, 255));
            SelectObject(hdc, g_hBoldFont);
            RECT t1 = { 16, 8, 496, 28 };
            DrawTextW(hdc, L"Crummium 98 Setup Wizard", -1, &t1, DT_LEFT | DT_SINGLELINE);

            SelectObject(hdc, g_hFont);
            SetTextColor(hdc, RGB(220, 232, 255));
            RECT t2 = { 16, 28, 496, 46 };
            DrawTextW(hdc, L"The Crummiest Browser Ever Made!  |  Win7-11 Browser & Win98 SE Server", -1, &t2, DT_LEFT | DT_SINGLELINE);
            EndPaint(hwnd, &ps);
            return 0;
        }

        case WM_COMMAND:
            switch (LOWORD(wp)) {
                case IDC_CHK_BROWSER:
                case IDC_CHK_SERVER:
                    SyncCheckboxStates();
                    return 0;

                case IDC_BTN_BROWSE: {
                    BROWSEINFOW bi = {};
                    bi.hwndOwner = hwnd;
                    bi.lpszTitle = L"Choose Installation Folder for Crummium 98:";
                    bi.ulFlags   = BIF_RETURNONLYFSDIRS | BIF_NEWDIALOGSTYLE;
                    PIDLIST_ABSOLUTE pidl = SHBrowseForFolderW(&bi);
                    if (pidl) {
                        wchar_t path[MAX_PATH] = { 0 };
                        if (SHGetPathFromIDListW(pidl, path)) {
                            SetWindowTextW(g_hDir, path);
                        }
                        CoTaskMemFree(pidl);
                    }
                    return 0;
                }

                case IDC_BTN_INSTALL:
                    RunInstallation(hwnd);
                    return 0;

                case IDC_BTN_EXIT:
                    DestroyWindow(hwnd);
                    return 0;
            }
            break;

        case WM_DESTROY:
            if (g_hBoldFont) DeleteObject(g_hBoldFont);
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wp, lp);
}

int WINAPI wWinMain(HINSTANCE hInst, HINSTANCE, PWSTR lpCmdLine, int nCmdShow) {
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);

    if (lpCmdLine && wcsstr(lpCmdLine, L"--uninstall") != nullptr) {
        bool quiet = (wcsstr(lpCmdLine, L"--quiet") != nullptr);
        int code = RunUninstaller(quiet);
        CoUninitialize();
        return code;
    }

    INITCOMMONCONTROLSEX icc = { sizeof(icc), ICC_PROGRESS_CLASS };
    InitCommonControlsEx(&icc);

    WNDCLASSEXW wc = { sizeof(wc) };
    wc.lpfnWndProc   = SetupWndProc;
    wc.hInstance     = hInst;
    wc.hIcon         = (HICON)LoadImageW(hInst, MAKEINTRESOURCEW(101), IMAGE_ICON, 32, 32, LR_DEFAULTCOLOR);
    wc.hIconSm       = (HICON)LoadImageW(hInst, MAKEINTRESOURCEW(101), IMAGE_ICON, 16, 16, LR_DEFAULTCOLOR);
    wc.hCursor       = LoadCursorW(nullptr, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_3DFACE + 1);
    wc.lpszClassName = L"Crummium98SetupWizard";
    RegisterClassExW(&wc);

    DWORD style = WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX;
    RECT rc = { 0, 0, 504, 394 };
    AdjustWindowRect(&rc, style, FALSE);

    HWND hwnd = CreateWindowExW(
        0, L"Crummium98SetupWizard",
        L"Crummium 98 Setup — The Crummiest Browser Ever Made!",
        style, CW_USEDEFAULT, CW_USEDEFAULT,
        rc.right - rc.left, rc.bottom - rc.top,
        nullptr, nullptr, hInst, nullptr);

    ShowWindow(hwnd, nCmdShow);
    UpdateWindow(hwnd);

    MSG msg;
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
    CoUninitialize();
    return 0;
}
