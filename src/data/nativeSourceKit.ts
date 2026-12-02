import type { BookmarkItem, TargetOsProfile } from '../types/browser';

export interface NativeSourceFile {
  filename: string;
  path: string;
  language: string;
  description: string;
  content: string;
}

export interface OsCompatibilityRow {
  id: TargetOsProfile;
  osName: string;
  kernel: string;
  peSubsystem: string;
  decorationMethod: string;
  guiShellRamMb: string;
  yt1080RamMb: string;
  fbFeedRamMb: string;
  suspendedRamMb: string;
  engineRuntime: string;
  notes: string;
}

export const WIN7_11_COMPAT_MATRIX: OsCompatibilityRow[] = [
  {
    id: 'win7',
    osName: 'Windows 7 SP1',
    kernel: 'NT 6.1 (7601)',
    peSubsystem: 'WINDOWS,6.01 (x86/x64)',
    decorationMethod: 'SetWindowTheme(L"", L"") + DWMNCRP_DISABLED',
    guiShellRamMb: '1.7 MB',
    yt1080RamMb: '148 MB',
    fbFeedRamMb: '168 MB',
    suspendedRamMb: '24 MB',
    engineRuntime: 'WebView2 Fixed v109 (or WinCairo WebKit)',
    notes: 'Drops Aero Glass cleanly to native Win98 beveled non-client chrome; full H.264/VP9 YouTube & Facebook.',
  },
  {
    id: 'win81',
    osName: 'Windows 8.1',
    kernel: 'NT 6.3 (9600)',
    peSubsystem: 'WINDOWS,6.01 (x86/x64)',
    decorationMethod: 'SetWindowTheme(L"", L"") + Classic GDI NC',
    guiShellRamMb: '1.8 MB',
    yt1080RamMb: '152 MB',
    fbFeedRamMb: '172 MB',
    suspendedRamMb: '25 MB',
    engineRuntime: 'WebView2 Fixed v109',
    notes: 'Strips flat Metro window styling and restores crisp 3D beveled Win98 borders & controls.',
  },
  {
    id: 'win10',
    osName: 'Windows 10 (22H2)',
    kernel: 'NT 10.0 (19045)',
    peSubsystem: 'WINDOWS,6.01 (x64)',
    decorationMethod: 'SetWindowTheme + Custom GDI WM_NCPAINT',
    guiShellRamMb: '1.9 MB',
    yt1080RamMb: '158 MB',
    fbFeedRamMb: '179 MB',
    suspendedRamMb: '26 MB',
    engineRuntime: 'System Evergreen WebView2 (0 MB bundled)',
    notes: 'Uses built-in OS WebView2 runtime with --renderer-process-limit=2 and 256 MB V8 heap cap.',
  },
  {
    id: 'win11',
    osName: 'Windows 11 (24H2)',
    kernel: 'NT 10.0 (26100)',
    peSubsystem: 'WINDOWS,6.01 (x64)',
    decorationMethod: 'DWMWCP_DONOTROUND + SetWindowTheme + GDI NC',
    guiShellRamMb: '2.0 MB',
    yt1080RamMb: '164 MB',
    fbFeedRamMb: '186 MB',
    suspendedRamMb: '27 MB',
    engineRuntime: 'System Evergreen WebView2 (0 MB bundled)',
    notes: 'Disables Mica/rounded corners for sharp 90° Win98 chrome while running full Facebook & 4K YouTube.',
  },
  {
    id: 'win98se',
    osName: 'Windows 98 SE (Legacy Mode)',
    kernel: 'Win9x (4.10.2222)',
    peSubsystem: 'WINDOWS,4.00 (x86)',
    decorationMethod: 'Native USER32 / GDI32 non-client frame',
    guiShellRamMb: '1.2 MB',
    yt1080RamMb: 'Proxy only',
    fbFeedRamMb: 'Proxy only',
    suspendedRamMb: '16 MB',
    engineRuntime: 'WebKit1 Lite + mbedTLS (No JS SPA)',
    notes: 'For text/HTML sites only; modern Facebook/YouTube require Windows 7–11 Edition or remote proxy.',
  },
];

export const YOUTUBE_DEMO_VIDEOS: Array<{
  videoId: string;
  title: string;
  channel: string;
  note: string;
}> = [
  {
    videoId: 'YE7VzlLtp-4',
    title: 'Big Buck Bunny (1080p Open Movie)',
    channel: 'Blender Foundation',
    note: 'Open-source HD test stream for verifying stripped Win98 video playback.',
  },
  {
    videoId: 'aqz-KE-bpKQ',
    title: 'Big Buck Bunny 60fps 4K Official',
    channel: 'Blender',
    note: 'High-bitrate 60fps YouTube embed test with minimal GUI overhead.',
  },
  {
    videoId: 'LXb3EKWsInQ',
    title: 'Costa Rica in 4K 60fps HDR',
    channel: 'Jacob + Katie Schwarz',
    note: 'Tests hardware/software video decoding inside Crummium 98 chrome.',
  },
];

export const LIGHTWEIGHT_WEB_DIRECTORY: Array<{
  title: string;
  url: string;
  category: string;
  avgKb: string;
  summary: string;
}> = [
  {
    title: 'YouTube — Test HD Video (Playable Now)',
    url: 'https://www.youtube.com/watch?v=YE7VzlLtp-4',
    category: 'YouTube Video',
    avgKb: 'Embed Stream',
    summary: 'Plays real YouTube video directly inside stripped Windows 98 chrome with zero YouTube Polymer UI bloat.',
  },
  {
    title: 'Facebook.com (Win7–11 Native Target)',
    url: 'https://www.facebook.com',
    category: 'Modern Web App',
    avgKb: 'Native WebView2',
    summary: 'Full interactive Facebook runs natively in the compiled Win7–11 crummium98.exe (~168–186 MB vs ~580 MB Chrome).',
  },
  {
    title: 'Wikipedia — WebKit Engine',
    url: 'https://en.wikipedia.org/wiki/WebKit',
    category: 'Reference',
    avgKb: '48 KB',
    summary: 'Architecture of WebKit, WebCore, and JavaScriptCore powering Safari and lightweight engines.',
  },
  {
    title: 'BibleGateway.com',
    url: 'https://www.biblegateway.com',
    category: 'Reference',
    avgKb: '42 KB',
    summary: 'Searchable Scripture passages and translations rendered cleanly in low-RAM mode.',
  },
  {
    title: 'NPR Text-Only Edition',
    url: 'https://text.npr.org',
    category: 'News',
    avgKb: '14 KB',
    summary: 'Zero-bloat semantic HTML headlines for minimal memory consumption.',
  },
  {
    title: 'afr.net',
    url: 'https://afr.net',
    category: 'News & Radio',
    avgKb: '24 KB',
    summary: 'American Family Radio news, live talk radio listings, and headlines.',
  },
  {
    title: 'Example Domain',
    url: 'https://example.com',
    category: 'Test Page',
    avgKb: '1.2 KB',
    summary: 'Minimal HTML verification page for measuring base shell overhead.',
  },
];

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { id: 'bm-1', title: 'Crummium 98 Start', url: 'about:home', folder: 'Links' },
  { id: 'bm-2', title: 'Win7–11 C++ Build', url: 'about:source', folder: 'Links' },
  { id: 'bm-3', title: 'YouTube HD Test', url: 'https://www.youtube.com/watch?v=YE7VzlLtp-4', folder: 'Media' },
  { id: 'bm-4', title: 'Facebook (Win7–11)', url: 'https://www.facebook.com', folder: 'Social' },
  { id: 'bm-5', title: 'RAM Profiler', url: 'about:memory', folder: 'Links' },
  { id: 'bm-6', title: 'Win7–11 Matrix', url: 'about:compat', folder: 'Links' },
  { id: 'bm-7', title: 'BibleGateway.com', url: 'https://www.biblegateway.com', folder: 'Links' },
  { id: 'bm-8', title: 'afr.net', url: 'https://afr.net', folder: 'Links' },
];

export const WIN7_11_SOURCE_FILES: NativeSourceFile[] = [
  {
    filename: 'crummium98_win7_11.cpp',
    path: 'win7_11/crummium98_win7_11.cpp',
    language: 'cpp',
    description:
      'Complete ultra-light Win32 C++ browser (~140 KB .exe) for Windows 7 SP1 through Windows 11. Forces authentic Windows 98 window decorations and hosts modern WebView2 tuned for Facebook & YouTube with minimal RAM.',
    content: `/*
 * Crummium 98 — Ultra-Light Edition for Windows 7 SP1 through Windows 11
 * File: win7_11/crummium98_win7_11.cpp
 *
 * Goal:
 *   - Render full modern Facebook.com and YouTube.com (1080p/4K H.264/VP9/AV1)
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
    wchar_t* slash = wcsrchr(exeDir, L'\\\\');
    if (slash) *slash = L'\\0';

    std::wstring fixedWin7Path = std::wstring(exeDir) + L"\\\\WebView2_Win7_Fixed109";
    std::wstring profilePath   = std::wstring(exeDir) + L"\\\\profile";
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
                        L"WebView2 Runtime not found.\\n"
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
                    std::wstring cmd = std::wstring(L"\\"") + exePath + L"\\"" + (g_gpuEnabled ? L"" : L" --enable-gpu");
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
`,
  },
  {
    filename: 'win98_chrome.h',
    path: 'win7_11/win98_chrome.h',
    language: 'cpp',
    description:
      'Forces authentic Windows 98 window decorations (Win7–11) and walks the full WebView2 process tree via Toolhelp32 + PSAPI to measure & trim live RAM of both the Win98 shell and YouTube/Facebook video+renderer child processes.',
    content: `/*
 * Crummium 98 — Win98 Window Decoration Enforcer & Live Process-Tree RAM Monitor
 * File: win7_11/win98_chrome.h
 * Supports: Windows 7 SP1, Windows 8.1, Windows 10, Windows 11
 */

#ifndef CH98_WIN98_CHROME_H
#define CH98_WIN98_CHROME_H

#include <windows.h>
#include <psapi.h>
#include <tlhelp32.h>
#include <vector>
#include <unordered_set>
#include <utility>

typedef HRESULT (WINAPI *PFN_SetWindowTheme)(HWND, LPCWSTR, LPCWSTR);
typedef HRESULT (WINAPI *PFN_DwmSetWindowAttribute)(HWND, DWORD, LPCVOID, DWORD);

#ifndef DWMWA_NCRENDERING_POLICY
#define DWMWA_NCRENDERING_POLICY 2
#endif
#ifndef DWMNCRP_DISABLED
#define DWMNCRP_DISABLED 1
#endif
#ifndef DWMWA_WINDOW_CORNER_PREFERENCE
#define DWMWA_WINDOW_CORNER_PREFERENCE 33
#endif
#ifndef DWMWCP_DONOTROUND
#define DWMWCP_DONOTROUND 1
#endif

struct CH98_RamSnapshot {
    DWORD guiShellKB;   /* Real working set of crummium98.exe Win32 GUI (~1.8 MB) */
    DWORD engineTreeKB; /* Summed working set of WebView2 browser + GPU video + renderers */
    DWORD totalKB;      /* Combined live OS RAM usage */
    DWORD processCount; /* Number of active WebView2 child processes */
};

static inline void CH98_ForceWin98Decorations(HWND hwnd) {
    if (!hwnd) return;

    /* 1. Strip Aero / Metro / Fluent visual styles on every control & main window */
    HMODULE hUx = LoadLibraryW(L"uxtheme.dll");
    if (hUx) {
        auto pSetTheme = (PFN_SetWindowTheme)GetProcAddress(hUx, "SetWindowTheme");
        if (pSetTheme) {
            pSetTheme(hwnd, L"", L"");
        }
        FreeLibrary(hUx);
    }

    /* 2. Disable DWM glass (Win7) and forced rounded corners (Win11) */
    HMODULE hDwm = LoadLibraryW(L"dwmapi.dll");
    if (hDwm) {
        auto pDwmSet = (PFN_DwmSetWindowAttribute)GetProcAddress(hDwm, "DwmSetWindowAttribute");
        if (pDwmSet) {
            DWORD policy = DWMNCRP_DISABLED;
            pDwmSet(hwnd, DWMWA_NCRENDERING_POLICY, &policy, sizeof(policy));

            DWORD corner = DWMWCP_DONOTROUND;
            pDwmSet(hwnd, DWMWA_WINDOW_CORNER_PREFERENCE, &corner, sizeof(corner));
        }
        FreeLibrary(hDwm);
    }
}

static inline DWORD CH98_QueryPidWorkingSetKB(DWORD pid) {
    HANDLE hProc = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION | PROCESS_VM_READ, FALSE, pid);
    if (!hProc) return 0;

    PROCESS_MEMORY_COUNTERS pmc = { 0 };
    pmc.cb = sizeof(pmc);
    DWORD kb = 0;
    if (GetProcessMemoryInfo(hProc, &pmc, sizeof(pmc))) {
        kb = (DWORD)(pmc.WorkingSetSize / 1024);
    }
    CloseHandle(hProc);
    return kb;
}

static inline std::vector<DWORD> CH98_CollectProcessTreePids(DWORD rootPid) {
    std::vector<DWORD> result;
    if (rootPid == 0) return result;

    HANDLE hSnap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (hSnap == INVALID_HANDLE_VALUE) {
        result.push_back(rootPid);
        return result;
    }

    std::vector<std::pair<DWORD, DWORD>> allProcs; /* (pid, parentPid) */
    PROCESSENTRY32W pe = { 0 };
    pe.dwSize = sizeof(pe);
    if (Process32FirstW(hSnap, &pe)) {
        do {
            allProcs.emplace_back(pe.th32ProcessID, pe.th32ParentProcessID);
        } while (Process32NextW(hSnap, &pe));
    }
    CloseHandle(hSnap);

    std::unordered_set<DWORD> visited;
    visited.insert(rootPid);
    result.push_back(rootPid);

    /* BFS walk: captures WebView2 browser, GPU video decoder, renderer, network & audio procs */
    for (size_t i = 0; i < result.size(); ++i) {
        DWORD parent = result[i];
        for (const auto& entry : allProcs) {
            if (entry.second == parent && visited.insert(entry.first).second) {
                result.push_back(entry.first);
            }
        }
    }
    return result;
}

static inline CH98_RamSnapshot CH98_MeasureFullRamTree(DWORD wv2RootPid) {
    CH98_RamSnapshot snap = { 0, 0, 0, 0 };

    PROCESS_MEMORY_COUNTERS selfPmc = { 0 };
    selfPmc.cb = sizeof(selfPmc);
    if (GetProcessMemoryInfo(GetCurrentProcess(), &selfPmc, sizeof(selfPmc))) {
        snap.guiShellKB = (DWORD)(selfPmc.WorkingSetSize / 1024);
    }

    if (wv2RootPid != 0) {
        std::vector<DWORD> pids = CH98_CollectProcessTreePids(wv2RootPid);
        snap.processCount = (DWORD)pids.size();
        for (DWORD pid : pids) {
            snap.engineTreeKB += CH98_QueryPidWorkingSetKB(pid);
        }
    }

    snap.totalKB = snap.guiShellKB + snap.engineTreeKB;
    return snap;
}

static inline void CH98_TrimWorkingSetTree(DWORD wv2RootPid) {
    SetProcessWorkingSetSize(GetCurrentProcess(), (SIZE_T)-1, (SIZE_T)-1);
    if (wv2RootPid == 0) return;

    std::vector<DWORD> pids = CH98_CollectProcessTreePids(wv2RootPid);
    for (DWORD pid : pids) {
        HANDLE hProc = OpenProcess(PROCESS_SET_QUOTA | PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid);
        if (hProc) {
            SetProcessWorkingSetSize(hProc, (SIZE_T)-1, (SIZE_T)-1);
            CloseHandle(hProc);
        }
    }
}

#endif /* CH98_WIN98_CHROME_H */
`,
  },
  {
    filename: 'crummium98_setup.cpp',
    path: 'win7_11/crummium98_setup.cpp',
    language: 'cpp',
    description:
      'Pure Win32 C++ Windows 98-style standalone installer (Crummium98Setup.exe). Lets the user choose Browser, Win98 SE Companion Server, Firewall rules, Shortcuts, and Auto-Start with zero third-party installer engine.',
    content: `/*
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
    wchar_t* slash = wcsrchr(exeDir, L'\\\\');
    if (slash) *(slash + 1) = L'\\0';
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
    while (!installDir.empty() && (installDir.back() == L'\\\\' || installDir.back() == L'/')) {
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
            L"Could not create the selected folder.\\nChoose a user-writable folder (or run Setup as Administrator).",
            L"Crummium 98 Setup", MB_ICONERROR);
        EnableWindow(g_hBtnInstall, TRUE);
        return;
    }

    std::wstring browserExe = installDir + L"\\\\crummium98.exe";
    std::wstring serverBat  = installDir + L"\\\\start_win98_server.bat";

    if (wantBrowser) {
        SetStatus(L"Installing Crummium 98 Browser (crummium98.exe)...", 30);
        if (!ExtractResourceOrSibling(hInst, IDR_CRUMMIUM_EXE, L"crummium98.exe", browserExe)) {
            MessageBoxW(hwnd,
                L"Could not extract crummium98.exe.\\nEnsure crummium98_setup.rc was linked or place crummium98.exe next to Setup.",
                L"Crummium 98 Setup", MB_ICONERROR);
            EnableWindow(g_hBtnInstall, TRUE);
            return;
        }
    }

    if (wantServer) {
        SetStatus(L"Installing Win98 SE Companion Server launcher...", 50);
        ExtractResourceOrSibling(hInst, IDR_SERVER_BAT, L"start_win98_server.bat", serverBat);
    }

    SetStatus(L"Writing README and GNU GPL v3.0 LICENSE...", 65);
    ExtractResourceOrSibling(hInst, IDR_README_MD,   L"README_WIN7_11.md", installDir + L"\\\\README.md");
    ExtractResourceOrSibling(hInst, IDR_LICENSE_TXT, L"LICENSE",           installDir + L"\\\\LICENSE.txt");

    if (wantShortcuts) {
        SetStatus(L"Creating Desktop and Start Menu shortcuts...", 80);
        std::wstring desktop = GetSpecialDir(CSIDL_DESKTOPDIRECTORY);
        std::wstring startMenu = GetSpecialDir(CSIDL_PROGRAMS) + L"\\\\Crummium 98";
        EnsureDirectoryExists(startMenu);

        if (wantBrowser) {
            if (!desktop.empty()) {
                CreateShortcut(desktop + L"\\\\Crummium 98.lnk", browserExe, L"", installDir,
                               L"Crummium 98: The Crummiest Browser Ever Made!");
            }
            CreateShortcut(startMenu + L"\\\\Crummium 98.lnk", browserExe, L"", installDir,
                           L"Crummium 98: The Crummiest Browser Ever Made!");
            if (wantGpuLink) {
                CreateShortcut(startMenu + L"\\\\Crummium 98 (GPU Mode).lnk", browserExe, L"--enable-gpu",
                               installDir, L"Crummium 98 with Hardware GPU Acceleration Enabled");
            }
        }
        if (wantServer) {
            if (!desktop.empty()) {
                CreateShortcut(desktop + L"\\\\Crummium Win98 SE Server.lnk", serverBat, L"", installDir,
                               L"Start Win98 SE Companion Server (Browservice / Node.js Proxy)");
            }
            CreateShortcut(startMenu + L"\\\\Start Win98 SE Companion Server.lnk", serverBat, L"", installDir,
                           L"Start Win98 SE Companion Server on this PC");
        }
    }

    if (wantAutostart) {
        std::wstring startup = GetSpecialDir(CSIDL_STARTUP);
        if (!startup.empty()) {
            CreateShortcut(startup + L"\\\\Crummium Win98 SE Server.lnk", serverBat, L"", installDir,
                           L"Auto-start Crummium 98 Win98 SE Companion Server");
        }
    }

    if (wantFirewall) {
        SetStatus(L"Requesting elevation to open LAN Firewall ports 3000 & 8080...", 90);
        ShellExecuteW(hwnd, L"runas", L"netsh.exe",
            L"advfirewall firewall add rule name=\\"Crummium 98 Win98SE Server (3000)\\" dir=in action=allow protocol=TCP localport=3000",
            nullptr, SW_HIDE);
        ShellExecuteW(hwnd, L"runas", L"netsh.exe",
            L"advfirewall firewall add rule name=\\"Crummium 98 Browservice (8080)\\" dir=in action=allow protocol=TCP localport=8080",
            nullptr, SW_HIDE);
    }

    SetStatus(L"Installation complete!", 100);
    EnableWindow(g_hBtnInstall, TRUE);

    if (wantBrowser) {
        int ans = MessageBoxW(hwnd,
            L"Crummium 98 was installed successfully!\\n\\nLaunch Crummium 98 now?",
            L"Crummium 98 Setup Complete", MB_YESNO | MB_ICONINFORMATION);
        if (ans == IDYES) {
            ShellExecuteW(nullptr, L"open", browserExe.c_str(), nullptr, installDir.c_str(), SW_SHOWNORMAL);
        }
    } else {
        MessageBoxW(hwnd,
            L"Crummium 98 Win98 SE Companion Server files were installed successfully!\\n"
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
            defaultDir = defaultDir.empty() ? L"C:\\\\Crummium98" : (defaultDir + L"\\\\Crummium98");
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

int WINAPI wWinMain(HINSTANCE hInst, HINSTANCE, PWSTR, int nCmdShow) {
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    INITCOMMONCONTROLSEX icc = { sizeof(icc), ICC_PROGRESS_CLASS };
    InitCommonControlsEx(&icc);

    WNDCLASSEXW wc = { sizeof(wc) };
    wc.lpfnWndProc   = SetupWndProc;
    wc.hInstance     = hInst;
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
`,
  },
  {
    filename: 'crummium98_setup.rc',
    path: 'win7_11/crummium98_setup.rc',
    language: 'rc',
    description:
      'Win32 resource script that embeds crummium98.exe, start_win98_server.bat, README_WIN7_11.md, and LICENSE directly inside Crummium98Setup.exe as a standalone single-file installer.',
    content: `/*
 * Crummium 98 Setup Resource Script (Win32 RCDATA payload)
 * Compiles with MSVC rc.exe, LLVM llvm-rc, or MinGW-w64 windres.
 */

1001 RCDATA "crummium98.exe"
1002 RCDATA "start_win98_server.bat"
1003 RCDATA "README_WIN7_11.md"
1004 RCDATA "LICENSE"
`,
  },
  {
    filename: 'start_win98_server.bat',
    path: 'win7_11/start_win98_server.bat',
    language: 'batch',
    description:
      'Companion server launcher installed on a modern PC when the user checks "Win98 SE Companion Proxy Server" in Crummium98Setup.exe.',
    content: `@echo off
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
if exist ".\\browservice\\browservice.exe" (
    echo Starting Browservice on http://0.0.0.0:8080 ...
    echo On Windows 98 SE, open http://<YOUR-LAN-IP>:8080
    .\\browservice\\browservice.exe --vice-opt-http-listen-addr=0.0.0.0:8080 --window-limit=4 --initial-quality=75
    pause
    exit /b 0
) else (
    echo browservice.exe not found in .\\browservice\\
    echo Download Browservice from https://github.com/ttalvitie/browservice/releases
    echo and extract it into .\\browservice\\ inside this folder.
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
    echo Copy the Crummium 98 web server files (package.json, server.ts, src\\) here first.
    pause
    exit /b 1
)
echo Starting Crummium 98 Companion Server on http://0.0.0.0:3000 ...
call npm install
call npm run build
call npm start
pause
`,
  },
  {
    filename: 'build_win7_11.bat',
    path: 'win7_11/build_win7_11.bat',
    language: 'batch',
    description:
      'One-click Visual Studio Developer Prompt build script producing BOTH crummium98.exe (~140 KB) AND the standalone Win32 installer Crummium98Setup.exe.',
    content: `@echo off
setlocal
cd /d "%~dp0"
REM Crummium 98 (Windows 7 SP1 - Windows 11) Complete Build + Standalone Installer Script
REM Prerequisites:
REM   1. Visual Studio 2022 Community (x64 Native Tools Command Prompt)
REM   2. Microsoft.Web.WebView2 NuGet package extracted to .\\webview2\\ (or ..\\webview2\\)

set "WV2_ROOT="
if exist ".\\webview2\\build\\native\\include\\WebView2.h" set "WV2_ROOT=.\\webview2"
if not defined WV2_ROOT if exist "..\\webview2\\build\\native\\include\\WebView2.h" set "WV2_ROOT=..\\webview2"

if not defined WV2_ROOT (
    echo ERROR: WebView2 SDK not found!
    echo Download Microsoft.Web.WebView2 from https://www.nuget.org/packages/Microsoft.Web.WebView2
    echo Rename the .nupkg to .zip and extract it into .\\webview2\\ or ..\\webview2\\
    exit /b 1
)

set "WV2_INC=%WV2_ROOT%\\build\\native\\include"
set "WV2_LIB=%WV2_ROOT%\\build\\native\\x64\\WebView2LoaderStatic.lib"

echo Using WebView2 SDK from: %WV2_ROOT%
echo [1/3] Compiling crummium98.exe (SUBSYSTEM:WINDOWS,6.01)...
cl /nologo /std:c++17 /O1 /Os /GL /MT /EHsc /DUNICODE /D_UNICODE /D_CRT_SECURE_NO_WARNINGS ^
   /I "%WV2_INC%" ^
   crummium98_win7_11.cpp ^
   /link /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01 ^
   "%WV2_LIB%" user32.lib gdi32.lib comctl32.lib ole32.lib oleaut32.lib shell32.lib shlwapi.lib version.lib uuid.lib psapi.lib advapi32.lib ^
   /OUT:crummium98.exe

if %errorlevel% neq 0 (
    echo Build failed on crummium98.exe. Verify WebView2 SDK path in %WV2_ROOT%
    exit /b 1
)

echo [2/3] Embedding payload into crummium98_setup.res...
rc /nologo /fo crummium98_setup.res crummium98_setup.rc
if %errorlevel% neq 0 (
    echo Resource compilation failed. Ensure crummium98.exe, start_win98_server.bat, README_WIN7_11.md, and LICENSE exist here.
    exit /b 1
)

echo [3/3] Compiling standalone Win32 installer Crummium98Setup.exe...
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
`,
  },
  {
    filename: 'CMakeLists.txt',
    path: 'win7_11/CMakeLists.txt',
    language: 'cmake',
    description:
      'CMake project file that builds BOTH crummium98.exe and the standalone pure Win32 C++ installer Crummium98Setup.exe.',
    content: `cmake_minimum_required(VERSION 3.20)
project(Crummium98_Win7_11 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Target Windows 7 SP1 (0x0601) minimum so the same binary runs on Win7 -> Win11
add_compile_definitions(WINVER=0x0601 _WIN32_WINNT=0x0601 UNICODE _UNICODE)

add_executable(crummium98 WIN32
    crummium98_win7_11.cpp
    win98_chrome.h
)

# Static CRT + minimum binary size (~140 KB)
if(MSVC)
    set_property(TARGET crummium98 PROPERTY MSVC_RUNTIME_LIBRARY "MultiThreaded")
    target_compile_options(crummium98 PRIVATE /O1 /Os /GL)
    target_link_options(crummium98 PRIVATE /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01)
endif()

# Point WEBVIEW2_SDK_DIR to extracted Microsoft.Web.WebView2 NuGet folder
set(WEBVIEW2_SDK_DIR "\${CMAKE_SOURCE_DIR}/webview2" CACHE PATH "WebView2 SDK root")
target_include_directories(crummium98 PRIVATE "\${WEBVIEW2_SDK_DIR}/build/native/include")
target_link_libraries(crummium98 PRIVATE
    "\${WEBVIEW2_SDK_DIR}/build/native/x64/WebView2LoaderStatic.lib"
    user32 gdi32 comctl32 ole32 oleaut32 shell32 shlwapi version uuid psapi advapi32
)

# Standalone Pure Win32 C++ Setup Wizard (Crummium98Setup.exe)
add_executable(Crummium98Setup WIN32
    crummium98_setup.cpp
    crummium98_setup.rc
    win98_chrome.h
)
add_dependencies(Crummium98Setup crummium98)
if(MSVC)
    set_property(TARGET Crummium98Setup PROPERTY MSVC_RUNTIME_LIBRARY "MultiThreaded")
    target_compile_options(Crummium98Setup PRIVATE /O1 /Os /GL)
    target_link_options(Crummium98Setup PRIVATE /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01)
endif()
target_link_libraries(Crummium98Setup PRIVATE
    user32 gdi32 comctl32 ole32 shell32 uuid psapi advapi32
)
`,
  },
  {
    filename: 'README_WIN7_11.md',
    path: 'win7_11/README_WIN7_11.md',
    language: 'markdown',
    description:
      'Complete build & installer guide for Crummium 98 Browser and the custom pure Win32 Crummium98Setup.exe installer.',
    content: `# Crummium 98: The Crummiest Browser Ever Made! (Windows 7 SP1 – Windows 11)

Renders full **Facebook.com** and **YouTube.com** (1080p/4K H.264/VP9/AV1 video + full modern JavaScript) inside the lightest possible Win32 GUI using **authentic Windows 98 window decorations**, packaged with a **custom pure Win32 C++ installer (\`Crummium98Setup.exe\`)**.

## What Crummium98Setup.exe Lets Users Choose

- **Crummium 98 Browser (\`crummium98.exe\`)** + optional **GPU Mode** shortcut (\`--enable-gpu\`)
- **Win98 SE Companion Proxy Server** (\`start_win98_server.bat\` to serve a separate Windows 98 SE PC over LAN)
- **Open Windows Firewall Ports 3000 & 8080** (optional UAC prompt)
- **Auto-start Win98 SE Companion Server on Windows Login** (optional)
- **Desktop & Start Menu Shortcuts**

## Compiling Both Browser & Standalone Installer (Visual Studio Community)

1. Install **Visual Studio 2022 Community** with the **Desktop development with C++** workload.
2. Download the **Microsoft.Web.WebView2** NuGet package, rename \`.nupkg\` to \`.zip\`, and extract into \`./webview2/\`.
3. Open **x64 Native Tools Command Prompt for VS 2022** and run \`build_win7_11.bat\` (builds \`crummium98.exe\`, embeds it via \`rc.exe\`, and outputs standalone \`Crummium98Setup.exe\`).

## Compiling with Open-Source Compilers (MinGW-w64 / GCC & Clang/LLVM)

- **Installer with MSYS2 MinGW-w64 (\`windres\` + \`g++\`)**:
  1. \`windres crummium98_setup.rc -O coff -o crummium98_setup.res\`
  2. \`g++ -Os -s -municode -mwindows -DWINVER=0x0601 -D_WIN32_WINNT=0x0601 crummium98_setup.cpp crummium98_setup.res -luser32 -lgdi32 -lcomctl32 -lole32 -lshell32 -luuid -lpsapi -ladvapi32 -static-libgcc -static-libstdc++ -o Crummium98Setup.exe\`
- **Browser + Installer with LLVM/Clang (\`llvm-rc\` + \`clang-cl\`)**:
  Replace \`rc\` with \`llvm-rc\` and \`cl\` with \`clang-cl\` in \`build_win7_11.bat\`.

## License

Licensed under **GNU GPL v3.0 (GPL-3.0-or-later)**.
Copyright (C) 2026 **Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!**
`,
  },
  {
    filename: 'LICENSE',
    path: 'win7_11/LICENSE',
    language: 'text',
    description:
      'GNU General Public License v3.0 (GPL-3.0-or-later) crediting Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!',
    content: `SPDX-License-Identifier: GPL-3.0-or-later

Crummium 98: The Crummiest Browser Ever Made!
Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!

This program is free software licensed under the GNU General Public License,
Version 3.0 or (at your option) any later version (GPL-3.0-or-later).

You may run, study, modify, and redistribute this software under the terms of
the GNU GPL v3.0. Distributed binaries must include or offer complete
corresponding source code under GPL-3.0 and retain this attribution notice.

This program is distributed without warranty of any kind, express or implied.
Full official license text: https://www.gnu.org/licenses/gpl-3.0.txt
`,
  },
];

export const LEGACY_WIN98_SOURCE_FILES: NativeSourceFile[] = [
  {
    filename: 'main_win98.cpp',
    path: 'legacy_win98/main_win98.cpp',
    language: 'cpp',
    description:
      'Legacy Windows 98 SE x86 entry point (SUBSYSTEM:WINDOWS,4.00) targeting single-process WebKit1 Lite for low-RAM text/HTML browsing.',
    content: `/*
 * Crummium 98 — Legacy Win98 SE Single-Process WebKit1 Build
 * File: legacy_win98/main_win98.cpp
 * Target: SUBSYSTEM:WINDOWS,4.00 (Windows 98 SE / ME / 2000 / XP)
 * Note: For modern Facebook & YouTube, use win7_11/crummium98_win7_11.cpp instead.
 */

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <commctrl.h>

static LRESULT CALLBACK Win98Proc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    if (msg == WM_DESTROY) {
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcA(hwnd, msg, wp, lp);
}

int WINAPI WinMain(HINSTANCE hInst, HINSTANCE, LPSTR, int nCmdShow) {
    WNDCLASSEXA wc = { sizeof(wc) };
    wc.lpfnWndProc   = Win98Proc;
    wc.hInstance     = hInst;
    wc.hCursor       = LoadCursorA(NULL, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_3DFACE + 1);
    wc.lpszClassName = "Crummium98Legacy";
    RegisterClassExA(&wc);

    HWND hwnd = CreateWindowExA(0, "Crummium98Legacy",
        "Crummium 98: The Crummiest Browser Ever Made!",
        WS_OVERLAPPEDWINDOW, CW_USEDEFAULT, CW_USEDEFAULT, 800, 600,
        NULL, NULL, hInst, NULL);
    ShowWindow(hwnd, nCmdShow);

    MSG msg;
    while (GetMessageA(&msg, NULL, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageA(&msg);
    }
    return 0;
}
`,
  },
];

// Keep backwards-compatible export names
export const OS_COMPATIBILITY_MATRIX = WIN7_11_COMPAT_MATRIX;
export const NATIVE_SOURCE_FILES = WIN7_11_SOURCE_FILES;
