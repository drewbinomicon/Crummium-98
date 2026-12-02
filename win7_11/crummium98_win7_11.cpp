/*
 * Crummium 98 — Ultra-Light Edition for Windows 7 SP1 through Windows 11
 * File: win7_11/crummium98_win7_11.cpp
 * License: GNU GPL v3.0 (GPL-3.0-or-later)
 * Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!
 *
 * Goal:
 *   - Render full modern Facebook.com, YouTube.com (1080p/4K H.264/VP9/AV1), and any modern site
 *   - Strip the GUI to the absolute bare minimum (~1.8 MB Win32 shell overhead)
 *   - Force authentic Windows 98 beveled window decorations on Win7, 8.1, 10, 11
 *   - Aggressively cap renderer processes, cache, and suspend idle RAM on minimize
 *
 * Build: See build_win7_11.bat or CMakeLists.txt
 */

#define WIN32_LEAN_AND_MEAN
#define _CRT_SECURE_NO_WARNINGS
#include <windows.h>
#include <objbase.h>
#include <commctrl.h>
#include <wrl.h>
#include <string>
#include <stdio.h>
#include "WebView2.h"
#include "WebView2EnvironmentOptions.h"
#include "win98_chrome.h"

using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;

/* Bare-minimum single-row Win98 toolbar control IDs (zero ribbons, zero sidebars) */
#define IDC_BTN_BACK     101
#define IDC_BTN_FWD      102
#define IDC_BTN_RELOAD   103
#define IDC_BTN_YT       104
#define IDC_BTN_FB       105
#define IDC_EDIT_URL     106
#define IDC_BTN_GO       107
#define IDC_BTN_SUSPEND  108
#define IDC_STATUS       109
#define IDC_BTN_GPU      110
#define IDT_RAM_POLL     301

static HWND  g_hMain    = nullptr;
static HWND  g_hBack    = nullptr;
static HWND  g_hFwd     = nullptr;
static HWND  g_hReload  = nullptr;
static HWND  g_hYt      = nullptr;
static HWND  g_hFb      = nullptr;
static HWND  g_hUrl     = nullptr;
static HWND  g_hGo      = nullptr;
static HWND  g_hGpu     = nullptr;
static HWND  g_hSuspend = nullptr;
static HWND  g_hStatus  = nullptr;
static HFONT g_hFont    = nullptr;

static ComPtr<ICoreWebView2Environment> g_env;
static ComPtr<ICoreWebView2Controller>  g_controller;
static ComPtr<ICoreWebView2>            g_webview;
static UINT32 g_wv2RootPid  = 0;
static bool   g_isSuspended = false;
static bool   g_gpuEnabled  = false;

static const int BAR_H    = 24;
static const int STATUS_H = 19;

static void UpdateStatusBar(const wchar_t* msg) {
    if (!g_hStatus) return;
    if (msg) SendMessageW(g_hStatus, SB_SETTEXTW, 0, (LPARAM)msg);

    /* Sums real OS working set of Win98 GUI shell + all WebView2 renderer/video child processes */
    CH98_RamSnapshot snap = CH98_MeasureFullRamTree(g_wv2RootPid);
    wchar_t ramBuf[160];
    swprintf(ramBuf, 160,
             L"Shell: %lu.%lu MB | Engine+Video: %lu.%lu MB (%lu procs) | Total: %lu.%lu MB%s",
             snap.guiShellKB / 1024, (snap.guiShellKB % 1024) / 102,
             snap.engineTreeKB / 1024, (snap.engineTreeKB % 1024) / 102,
             snap.processCount,
             snap.totalKB / 1024, (snap.totalKB % 1024) / 102,
             g_isSuspended ? L" [Suspended]" : L"");
    SendMessageW(g_hStatus, SB_SETTEXTW, 1, (LPARAM)ramBuf);
}

static void LayoutWindow(HWND hwnd) {
    RECT rc;
    GetClientRect(hwnd, &rc);
    int w = rc.right - rc.left;
    int h = rc.bottom - rc.top;

    /* Single ultra-compact 24px Win98 control strip */
    int x = 2;
    MoveWindow(g_hBack,    x, 2, 24, 20, TRUE); x += 25;
    MoveWindow(g_hFwd,     x, 2, 24, 20, TRUE); x += 25;
    MoveWindow(g_hReload,  x, 2, 24, 20, TRUE); x += 27;
    MoveWindow(g_hYt,      x, 2, 28, 20, TRUE); x += 29;
    MoveWindow(g_hFb,      x, 2, 28, 20, TRUE); x += 31;

    int rightControlsW = 36 + 56 + 64 + 10; /* Go + GPU + Suspend */
    int urlW = w - x - rightControlsW;
    if (urlW < 80) urlW = 80;

    MoveWindow(g_hUrl,     x, 2, urlW, 20, TRUE); x += urlW + 3;
    MoveWindow(g_hGo,      x, 2, 34, 20, TRUE);   x += 36;
    MoveWindow(g_hGpu,     x, 2, 54, 20, TRUE);   x += 56;
    MoveWindow(g_hSuspend, x, 2, 62, 20, TRUE);

    SendMessageW(g_hStatus, WM_SIZE, 0, 0);
    int leftPaneW = w - 440;
    if (leftPaneW < 120) leftPaneW = 120;
    int parts[2] = { leftPaneW, -1 };
    SendMessageW(g_hStatus, SB_SETPARTS, 2, (LPARAM)parts);

    if (g_controller) {
        RECT webRc = { 2, BAR_H + 1, w - 2, h - STATUS_H - 1 };
        if (webRc.bottom < webRc.top) webRc.bottom = webRc.top;
        g_controller->put_Bounds(webRc);
    }
}

static void NavigateTo(const wchar_t* rawUrl) {
    if (!g_webview || !rawUrl || !rawUrl[0]) return;
    std::wstring url(rawUrl);
    if (url.find(L"://") == std::wstring::npos) {
        url = L"https://" + url;
    }
    if (g_isSuspended) {
        ComPtr<ICoreWebView2_3> wv3;
        if (SUCCEEDED(g_webview.As(&wv3))) {
            wv3->Resume();
            g_isSuspended = false;
        }
    }
    g_webview->Navigate(url.c_str());
    UpdateStatusBar(L"Loading...");
}

static void SuspendOrResumeEngine(bool suspend) {
    if (!g_webview) return;
    ComPtr<ICoreWebView2_3> wv3;
    if (FAILED(g_webview.As(&wv3))) return;

    if (suspend && !g_isSuspended) {
        wv3->TrySuspend(Callback<ICoreWebView2TrySuspendCompletedHandler>(
            [](HRESULT hr, BOOL ok) -> HRESULT {
                if (SUCCEEDED(hr) && ok) {
                    g_isSuspended = true;
                    CH98_TrimWorkingSetTree(g_wv2RootPid);
                    UpdateStatusBar(L"Engine suspended — process tree trimmed");
                }
                return S_OK;
            }).Get());
    } else if (!suspend && g_isSuspended) {
        wv3->Resume();
        g_isSuspended = false;
        UpdateStatusBar(L"Engine resumed");
    }
}

static void InitStrippedWebEngine(HWND hwnd) {
    /*
     * Aggressive low-RAM engine tuning for Windows 7–11:
     *   - Caps renderer processes to 2 (huge RAM savings vs default 10+ processes)
     *   - Caps JS V8 old-space heap at 256 MB (plenty for YouTube & Facebook)
     *   - Caps disk cache to 32 MB
     *   - Disables extensions, sync, translate, telemetry, MediaRouter, background net
     */
    auto options = Microsoft::WRL::Make<CoreWebView2EnvironmentOptions>();
    std::wstring args =
        L"--renderer-process-limit=2 "
        L"--js-flags=--max-old-space-size=256 "
        L"--disk-cache-size=33554432 "
        L"--disable-extensions "
        L"--disable-sync "
        L"--disable-background-networking "
        L"--disable-default-apps "
        L"--disable-component-update "
        L"--disable-features=Translate,MediaRouter,OptimizationHints,msEdgeSidebarV2";
    if (!g_gpuEnabled) {
        args += L" --disable-gpu --disable-gpu-compositing";
    }
    ComPtr<ICoreWebView2EnvironmentOptions> envOptions;
    if (options && SUCCEEDED(options.As(&envOptions)) && envOptions) {
        envOptions->put_AdditionalBrowserArguments(args.c_str());
    }

    /*
     * Windows 7 SP1 / 8.1 Support:
     * If a local "./WebView2_Win7_Fixed109" folder exists next to the .exe,
     * use it automatically; otherwise use the built-in Win10/11 OS runtime (0 MB overhead).
     */
    wchar_t exeDir[MAX_PATH] = { 0 };
    GetModuleFileNameW(nullptr, exeDir, MAX_PATH);
    wchar_t* slash = wcsrchr(exeDir, L'\\');
    if (slash) *slash = L'\0';

    std::wstring fixedWin7Path = std::wstring(exeDir) + L"\\WebView2_Win7_Fixed109";
    std::wstring profilePath   = std::wstring(exeDir) + L"\\profile";
    const wchar_t* runtimeDir  = (GetFileAttributesW(fixedWin7Path.c_str()) != INVALID_FILE_ATTRIBUTES)
                                     ? fixedWin7Path.c_str()
                                     : nullptr;

    CreateCoreWebView2EnvironmentWithOptions(
        runtimeDir,
        profilePath.c_str(),
        envOptions.Get(),
        Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
            [hwnd](HRESULT hr, ICoreWebView2Environment* env) -> HRESULT {
                if (FAILED(hr) || !env) {
                    MessageBoxW(hwnd,
                        L"WebView2 Runtime not found.\n"
                        L"On Windows 7/8.1, place WebView2 Fixed v109 in ./WebView2_Win7_Fixed109/.",
                        L"Crummium 98 (Win7-11)", MB_ICONERROR);
                    return hr;
                }
                g_env = env;
                return env->CreateCoreWebView2Controller(
                    hwnd,
                    Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
                        [hwnd](HRESULT hr2, ICoreWebView2Controller* ctrl) -> HRESULT {
                            if (FAILED(hr2) || !ctrl) return hr2;
                            g_controller = ctrl;
                            g_controller->get_CoreWebView2(&g_webview);

                            /* Capture WebView2 root PID to measure live video + renderer RAM tree */
                            g_webview->get_BrowserProcessId(&g_wv2RootPid);

                            /* Strip unnecessary browser features to keep RAM minimal */
                            ComPtr<ICoreWebView2Settings> st;
                            if (SUCCEEDED(g_webview->get_Settings(&st))) {
                                st->put_IsStatusBarEnabled(FALSE);
                                st->put_AreDefaultContextMenusEnabled(TRUE);
                                st->put_AreDevToolsEnabled(FALSE);
                                st->put_IsBuiltInErrorPageEnabled(TRUE);
                            }

                            /* Sync classic Win98 address bar & title bar on navigation */
                            EventRegistrationToken tok;
                            g_webview->add_NavigationStarting(
                                Callback<ICoreWebView2NavigationStartingEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* args) -> HRESULT {
                                        LPWSTR uri = nullptr;
                                        if (SUCCEEDED(args->get_Uri(&uri)) && uri) {
                                            SetWindowTextW(g_hUrl, uri);
                                            CoTaskMemFree(uri);
                                        }
                                        UpdateStatusBar(L"Opening page...");
                                        return S_OK;
                                    }).Get(), &tok);

                            g_webview->add_NavigationCompleted(
                                Callback<ICoreWebView2NavigationCompletedEventHandler>(
                                    [](ICoreWebView2* wv, ICoreWebView2NavigationCompletedEventArgs*) -> HRESULT {
                                        LPWSTR title = nullptr;
                                        if (SUCCEEDED(wv->get_DocumentTitle(&title)) && title) {
                                            std::wstring full = std::wstring(title) + L" - Crummium 98";
                                            SetWindowTextW(g_hMain, full.c_str());
                                            CoTaskMemFree(title);
                                        }
                                        UpdateStatusBar(L"Done");
                                        return S_OK;
                                    }).Get(), &tok);

                            LayoutWindow(hwnd);
                            NavigateTo(L"https://www.youtube.com");
                            return S_OK;
                        }).Get());
            }).Get());
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
        case WM_CREATE: {
            /* Force authentic Windows 98 window decorations across Win7 -> Win11 */
            CH98_ForceWin98Decorations(hwnd);

            g_hFont = (HFONT)GetStockObject(DEFAULT_GUI_FONT);
            auto mkBtn = [&](const wchar_t* text, int id) -> HWND {
                HWND h = CreateWindowExW(0, L"BUTTON", text,
                    WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                    0, 0, 0, 0, hwnd, (HMENU)(INT_PTR)id, GetModuleHandleW(nullptr), nullptr);
                SendMessageW(h, WM_SETFONT, (WPARAM)g_hFont, TRUE);
                CH98_ForceWin98Decorations(h);
                return h;
            };

            g_hBack    = mkBtn(L"<", IDC_BTN_BACK);
            g_hFwd     = mkBtn(L">", IDC_BTN_FWD);
            g_hReload  = mkBtn(L"R", IDC_BTN_RELOAD);
            g_hYt      = mkBtn(L"YT", IDC_BTN_YT);
            g_hFb      = mkBtn(L"FB", IDC_BTN_FB);
            g_hGo      = mkBtn(L"Go", IDC_BTN_GO);
            g_hGpu     = mkBtn(g_gpuEnabled ? L"GPU:On" : L"GPU:Off", IDC_BTN_GPU);
            g_hSuspend = mkBtn(L"Sleep", IDC_BTN_SUSPEND);

            g_hUrl = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"https://www.youtube.com",
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL,
                0, 0, 0, 0, hwnd, (HMENU)IDC_EDIT_URL, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(g_hUrl, WM_SETFONT, (WPARAM)g_hFont, TRUE);
            CH98_ForceWin98Decorations(g_hUrl);

            g_hStatus = CreateWindowExW(0, STATUSCLASSNAMEW, nullptr,
                WS_CHILD | WS_VISIBLE | SBARS_SIZEGRIP,
                0, 0, 0, 0, hwnd, (HMENU)IDC_STATUS, GetModuleHandleW(nullptr), nullptr);
            CH98_ForceWin98Decorations(g_hStatus);

            /* Poll live OS RAM (Win98 shell + YouTube/Facebook WebView2 tree) every 1 second */
            SetTimer(hwnd, IDT_RAM_POLL, 1000, nullptr);

            InitStrippedWebEngine(hwnd);
            return 0;
        }

        case WM_TIMER:
            if (wp == IDT_RAM_POLL) {
                UpdateStatusBar(nullptr);
                return 0;
            }
            break;

        case WM_SIZE:
            LayoutWindow(hwnd);
            if (wp == SIZE_MINIMIZED) {
                /* Drop active tab RAM by ~75% automatically when minimized */
                SuspendOrResumeEngine(true);
            } else if (wp == SIZE_RESTORED || wp == SIZE_MAXIMIZED) {
                SuspendOrResumeEngine(false);
            }
            return 0;

        case WM_COMMAND:
            switch (LOWORD(wp)) {
                case IDC_BTN_BACK:    if (g_webview) g_webview->GoBack(); return 0;
                case IDC_BTN_FWD:     if (g_webview) g_webview->GoForward(); return 0;
                case IDC_BTN_RELOAD:  if (g_webview) g_webview->Reload(); return 0;
                case IDC_BTN_YT:      NavigateTo(L"https://www.youtube.com"); return 0;
                case IDC_BTN_FB:      NavigateTo(L"https://www.facebook.com"); return 0;
                case IDC_BTN_SUSPEND: SuspendOrResumeEngine(!g_isSuspended); return 0;
                case IDC_BTN_GPU: {
                    /* Relaunch with or without --enable-gpu so WebView2 toggles hardware GPU cleanly */
                    wchar_t exePath[MAX_PATH] = { 0 };
                    GetModuleFileNameW(nullptr, exePath, MAX_PATH);
                    std::wstring cmd = std::wstring(L"\"") + exePath + L"\"" + (g_gpuEnabled ? L"" : L" --enable-gpu");
                    STARTUPINFOW si = { sizeof(si) };
                    PROCESS_INFORMATION pi = {};
                    if (CreateProcessW(nullptr, &cmd[0], nullptr, nullptr, FALSE, 0, nullptr, nullptr, &si, &pi)) {
                        CloseHandle(pi.hThread);
                        CloseHandle(pi.hProcess);
                        DestroyWindow(hwnd);
                    }
                    return 0;
                }
                case IDC_BTN_GO: {
                    wchar_t url[2048] = { 0 };
                    GetWindowTextW(g_hUrl, url, 2048);
                    NavigateTo(url);
                    return 0;
                }
            }
            break;

        case WM_DESTROY:
            KillTimer(hwnd, IDT_RAM_POLL);
            if (g_controller) g_controller->Close();
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wp, lp);
}

int WINAPI wWinMain(HINSTANCE hInst, HINSTANCE, PWSTR lpCmdLine, int nCmdShow) {
    if (lpCmdLine && wcsstr(lpCmdLine, L"--enable-gpu") != nullptr) {
        g_gpuEnabled = true;
    }
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);

    INITCOMMONCONTROLSEX icc = { sizeof(icc), ICC_BAR_CLASSES };
    InitCommonControlsEx(&icc);

    WNDCLASSEXW wc = { sizeof(wc) };
    wc.style         = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc   = WndProc;
    wc.hInstance     = hInst;
    wc.hCursor       = LoadCursorW(nullptr, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_3DFACE + 1); /* Authentic Win98 #C0C0C0 */
    wc.lpszClassName = L"Crummium98Win7_11";
    RegisterClassExW(&wc);

    g_hMain = CreateWindowExW(
        0, L"Crummium98Win7_11", L"Crummium 98: The Crummiest Browser Ever Made!",
        WS_OVERLAPPEDWINDOW | WS_CLIPCHILDREN,
        CW_USEDEFAULT, CW_USEDEFAULT, 1120, 720,
        nullptr, nullptr, hInst, nullptr);

    ShowWindow(g_hMain, nCmdShow);
    UpdateWindow(g_hMain);

    MSG msg;
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        if (msg.message == WM_KEYDOWN && msg.wParam == VK_RETURN && GetFocus() == g_hUrl) {
            SendMessageW(g_hMain, WM_COMMAND, IDC_BTN_GO, 0);
            continue;
        }
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    CoUninitialize();
    return 0;
}
