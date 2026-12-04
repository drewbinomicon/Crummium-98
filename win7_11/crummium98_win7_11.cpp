/*
 * Crummium 98: The Crummiest Browser Ever Made!
 * Ultra-Light Tabbed Edition for Windows 7 SP1 through Windows 11
 * File: win7_11/crummium98_win7_11.cpp
 * License: GNU GPL v3.0 (GPL-3.0-or-later)
 * Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!
 *
 * Features:
 *   - Authentic Windows 98 Menu Bar (File, Edit, View, Favorites, Tools, Help)
 *   - Classic Windows 98 Graphical Icon Toolbar (Back, Forward, Stop, Refresh, Home, Favorites, GPU, Sleep)
 *   - Classic Windows 98 Tab Bar with Automatic Background-Tab Sleeping (zero-bloat RAM saver)
 *   - Smart Audio Guard: background tabs playing audio (Twitch/YouTube) stay awake automatically
 *   - Embedded 2-Ants & Cookie Crumbs App Icon (crummium98.ico) + Start Page Pixel-Art Graphic
 *   - Editable Links Bar under the Address Bar (persisted in links.ini)
 *   - Full modern web rendering (YouTube, Twitch, Facebook, Fox News, etc.) via single shared WebView2 core
 *   - Live Hardware GPU toggle (--enable-gpu), Sleep RAM suspension, and OS RAM monitor
 *
 * Build: See build_win7_11.bat or CMakeLists.txt
 */

#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0601
#endif
#define WIN32_LEAN_AND_MEAN
#define _CRT_SECURE_NO_WARNINGS
#include <windows.h>
#include <objbase.h>
#include <commctrl.h>
#include <shellapi.h>
#include <wrl.h>
#include <fstream>
#include <memory>
#include <string>
#include <vector>
#include <stdint.h>
#include <stdio.h>
#include "WebView2.h"
#include "WebView2EnvironmentOptions.h"
#include "win98_chrome.h"
#include "crummy_search.h"

using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;

/* Embedded Win32 resource IDs (crummium98.rc) */
#define IDI_APP_ICON        101
#define IDR_ANTS_JPG        102

/* Toolbar & control IDs */
#define IDC_BTN_BACK        101
#define IDC_BTN_FWD         102
#define IDC_BTN_STOP        103
#define IDC_BTN_RELOAD      104
#define IDC_BTN_HOME        105
#define IDC_BTN_FAV         106
#define IDC_BTN_GPU         107
#define IDC_BTN_SUSPEND     108
#define IDC_COMBO_ADDR_MODE 109
#define IDC_EDIT_URL        110
#define IDC_BTN_GO          111
#define IDC_STATUS          112
#define WM_APP_CRUMMY_SEARCH_DONE (WM_APP + 1)
#define IDC_LBL_LINKS       113
#define IDC_BTN_ADD_LINK    114
#define IDC_BTN_EDIT_LINKS  115
#define IDC_BTN_PROFILES    116
#define IDC_BTN_TRIMRAM     117
#define IDC_LINK_BASE       1200

/* Classic Win98 Menu Bar Command IDs */
#define IDM_FILE_NEW_TAB    2000
#define IDM_FILE_CLOSE_TAB  2005
#define IDM_FILE_NEXT_TAB   2006
#define IDM_FILE_PREV_TAB   2007
#define IDM_FILE_OPEN_LOC   2001
#define IDM_FILE_NEW_WIN    2002
#define IDM_FILE_PRINT      2003
#define IDM_FILE_EXIT       2004

#define IDM_EDIT_CUT        2101
#define IDM_EDIT_COPY       2102
#define IDM_EDIT_PASTE      2103
#define IDM_EDIT_SELECTALL  2104

#define IDM_VIEW_BACK       2201
#define IDM_VIEW_FWD        2202
#define IDM_VIEW_REFRESH    2203
#define IDM_VIEW_STOP       2204
#define IDM_VIEW_STDBAR     2205
#define IDM_VIEW_LINKSBAR   2206
#define IDM_VIEW_STATUSBAR  2207
#define IDM_VIEW_BAREGUI    2208
#define IDM_VIEW_ZOOMIN     2209
#define IDM_VIEW_ZOOMOUT    2210
#define IDM_VIEW_ZOOMRESET  2211
#define IDM_VIEW_SOURCE     2212

#define IDM_FAV_ADD         2301
#define IDM_FAV_EDIT_FILE   2302
#define IDM_FAV_RELOAD      2303
#define IDM_FAV_BASE        2400

#define IDM_TOOLS_GPU       2501
#define IDM_TOOLS_SUSPEND   2502
#define IDM_TOOLS_AUTOSLEEP 2505
#define IDM_TOOLS_SLEEPBG   2506
#define IDM_TOOLS_TRIMRAM   2503
#define IDM_TOOLS_PREFS     2504

#define IDM_HELP_START      2601
#define IDM_HELP_WIN98SRV   2602
#define IDM_HELP_LICENSE    2603
#define IDM_HELP_ABOUT      2604

#define IDM_PROF_NEW        2701
#define IDM_PROF_OPEN_DIR   2702
#define IDM_PROF_DEL_CUR    2703
#define IDM_PROF_BASE       2800
#define IDM_PROF_WIN_BASE   2900

#define IDC_DLG_PROF_EDIT   3001
#define IDC_DLG_PROF_OK     3002
#define IDC_DLG_PROF_CANCEL 3003

#define IDT_RAM_POLL        301

static const int       STD_BAR_H           = 38;
static const int       ADDR_H              = 24;
static const int       LINKS_H             = 22;
static const int       TAB_BAR_H           = 25;
static const int       STATUS_H            = 19;
static const int       MAX_TABS            = 24;
static const ULONGLONG AUTO_SLEEP_DELAY_MS = 10000ULL; /* Auto-sleep silent background tabs after 10s */

struct LinkEntry {
    std::wstring label;
    std::wstring url;
};

struct BrowserTab {
    uint64_t id = 0;
    ComPtr<ICoreWebView2Controller> controller;
    ComPtr<ICoreWebView2>           webview;
    std::wstring title          = L"Crummium 98 Start";
    std::wstring url            = L"about:home";
    std::wstring pendingUrl     = L"about:home";
    bool         isSuspended    = false;
    bool         suspendPending = false;
    bool         isPlayingAudio = false;
    double       zoomFactor     = 1.0;
    ULONGLONG    lastActiveTick = 0;
    uint64_t     searchSeq      = 0;
};

struct TabVisualRect {
    RECT tabRc;
    RECT closeRc;
};

static HWND  g_hMain      = nullptr;
static HWND  g_hBack      = nullptr;
static HWND  g_hFwd       = nullptr;
static HWND  g_hStop      = nullptr;
static HWND  g_hReload    = nullptr;
static HWND  g_hHome      = nullptr;
static HWND  g_hFav       = nullptr;
static HWND  g_hProfiles  = nullptr;
static HWND  g_hGpu       = nullptr;
static HWND  g_hTrimRam   = nullptr;
static HWND  g_hSuspend   = nullptr;
static HWND  g_hAddrMode  = nullptr;
static HWND  g_hUrl       = nullptr;
static HWND  g_hGo        = nullptr;
static HWND  g_hLinksLbl  = nullptr;
static HWND  g_hAddLink   = nullptr;
static HWND  g_hEditLinks = nullptr;
static HWND  g_hStatus    = nullptr;
static HFONT g_hFont      = nullptr;
static HFONT g_hBoldFont  = nullptr;
static HMENU g_hMenu      = nullptr;
static HMENU g_hViewMenu  = nullptr;
static HMENU g_hFavMenu   = nullptr;
static HMENU g_hProfMenu  = nullptr;
static HMENU g_hToolsMenu = nullptr;
static HICON g_hAppIconSm = nullptr;

static std::vector<LinkEntry>                   g_links;
static std::vector<HWND>                        g_linkButtons;
static std::vector<std::unique_ptr<BrowserTab>> g_tabs;
static std::vector<std::wstring>                g_profileNames;
static int          g_activeTab     = -1;
static uint64_t     g_nextTabId     = 0;
static uint64_t     g_nextSearchSeq = 0;
static int          g_addrMode      = 0; /* 0 = Address, 1 = CrummySearch */
static int          g_crummyEngine  = 0; /* 0..7 matching CH98_CS_ENGINE_LABELS */
static std::wstring g_profileName   = L"Default";
static std::wstring g_startupUrl;

static ComPtr<ICoreWebView2Environment> g_env;
static UINT32 g_wv2RootPid    = 0;
static bool   g_gpuEnabled    = false;
static bool   g_autoSleepTabs = true;
static bool   g_showStdBar    = true;
static bool   g_showLinksBar  = true;
static bool   g_showStatus    = true;
static int    g_tabBarY       = 0;
static int    g_webTopY       = 0;

/* Forward declarations */
static void LayoutWindow(HWND hwnd);
static void UpdateStatusBar(const wchar_t* msg);
static void UpdateMenuChecks();
static void SwitchToTab(HWND hwnd, int idx);
static void CreateNewTab(HWND hwnd, const std::wstring& initialUrl, bool activate);
static void CloseTab(HWND hwnd, int idx);
static void NavigateTab(BrowserTab* tab, const wchar_t* rawUrl);
static void StartCrummySearchForTab(BrowserTab* tab, const std::wstring& query, int engineIndex, int page);
static void ShowBuiltInStartPageForTab(BrowserTab* tab);
static void ShowWin98ServerGuideForTab(BrowserTab* tab);
static void SuspendTab(BrowserTab* tab, bool manualActive);
static void ResumeTab(BrowserTab* tab, bool makeVisible);
static void RelaunchApp(HWND hwnd, bool enableGpu, const std::wstring& profileName, bool closeCurrent);

static std::wstring GetExeDir() {
    wchar_t exeDir[MAX_PATH] = { 0 };
    GetModuleFileNameW(nullptr, exeDir, MAX_PATH);
    wchar_t* slash = wcsrchr(exeDir, L'\\');
    if (slash) *slash = L'\0';
    return std::wstring(exeDir);
}

static std::wstring TrimW(const std::wstring& s) {
    size_t a = s.find_first_not_of(L" \t\r\n");
    if (a == std::wstring::npos) return L"";
    size_t b = s.find_last_not_of(L" \t\r\n");
    return s.substr(a, b - a + 1);
}

static std::wstring SanitizeProfileName(const std::wstring& raw) {
    std::wstring clean;
    for (wchar_t ch : raw) {
        if ((ch >= L'a' && ch <= L'z') || (ch >= L'A' && ch <= L'Z') ||
            (ch >= L'0' && ch <= L'9') || ch == L'-' || ch == L'_' || ch == L' ') {
            clean.push_back(ch);
        }
        if (clean.size() >= 32) break;
    }
    clean = TrimW(clean);
    if (clean.empty() || clean == L"." || clean == L"..") return L"";
    return clean;
}

static std::wstring GetProfilesRootDir() {
    return GetExeDir() + L"\\profiles";
}

static std::wstring GetActiveProfileDir() {
    if (_wcsicmp(g_profileName.c_str(), L"Default") == 0) {
        return GetExeDir() + L"\\profile";
    }
    return GetProfilesRootDir() + L"\\" + g_profileName;
}

static std::wstring GetLinksIniPath() {
    if (_wcsicmp(g_profileName.c_str(), L"Default") == 0) {
        return GetExeDir() + L"\\links.ini";
    }
    CreateDirectoryW(GetProfilesRootDir().c_str(), nullptr);
    CreateDirectoryW(GetActiveProfileDir().c_str(), nullptr);
    return GetActiveProfileDir() + L"\\links.ini";
}

static void ParseCommandLineProfile(const wchar_t* cmdLine) {
    if (!cmdLine) return;
    const wchar_t* p = wcsstr(cmdLine, L"--profile=");
    if (!p) return;
    p += 10;
    std::wstring val;
    if (*p == L'"') {
        ++p;
        while (*p && *p != L'"') val.push_back(*p++);
    } else {
        while (*p && *p != L' ' && *p != L'\t') val.push_back(*p++);
    }
    val = SanitizeProfileName(val);
    if (!val.empty() && _wcsicmp(val.c_str(), L"Default") != 0) {
        g_profileName = val;
    }
}

static void ParseCommandLineStartupUrl(const wchar_t* cmdLine) {
    if (!cmdLine) return;
    const wchar_t* p = cmdLine;
    while (*p) {
        while (*p == L' ' || *p == L'\t') ++p;
        if (!*p) break;
        std::wstring tok;
        if (*p == L'"') {
            ++p;
            while (*p && *p != L'"') tok.push_back(*p++);
            if (*p == L'"') ++p;
        } else {
            while (*p && *p != L' ' && *p != L'\t') tok.push_back(*p++);
        }
        if (!tok.empty() && tok.rfind(L"--", 0) != 0) {
            g_startupUrl = tok;
            break;
        }
    }
}

static void DiscoverProfiles() {
    g_profileNames.clear();
    g_profileNames.push_back(L"Default");

    std::wstring pattern = GetProfilesRootDir() + L"\\*";
    WIN32_FIND_DATAW fd = {};
    HANDLE hFind = FindFirstFileW(pattern.c_str(), &fd);
    if (hFind != INVALID_HANDLE_VALUE) {
        do {
            if ((fd.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY) != 0) {
                std::wstring name = fd.cFileName;
                if (name != L"." && name != L".." && _wcsicmp(name.c_str(), L"Default") != 0) {
                    std::wstring safe = SanitizeProfileName(name);
                    if (!safe.empty()) g_profileNames.push_back(safe);
                }
            }
        } while (FindNextFileW(hFind, &fd) && g_profileNames.size() < 32);
        FindClose(hFind);
    }

    bool foundActive = false;
    for (const auto& n : g_profileNames) {
        if (_wcsicmp(n.c_str(), g_profileName.c_str()) == 0) {
            foundActive = true;
            break;
        }
    }
    if (!foundActive && !g_profileName.empty()) {
        g_profileNames.push_back(g_profileName);
    }
}

static BrowserTab* GetActiveTab() {
    if (g_activeTab >= 0 && g_activeTab < (int)g_tabs.size()) {
        return g_tabs[g_activeTab].get();
    }
    return nullptr;
}

static BrowserTab* FindTabById(uint64_t id, int* outIdx = nullptr) {
    for (size_t i = 0; i < g_tabs.size(); ++i) {
        if (g_tabs[i]->id == id) {
            if (outIdx) *outIdx = (int)i;
            return g_tabs[i].get();
        }
    }
    return nullptr;
}

static bool IsTabPlayingAudio(BrowserTab* tab) {
    if (!tab || !tab->webview) return false;
#ifdef __ICoreWebView2_8_INTERFACE_DEFINED__
    ComPtr<ICoreWebView2_8> wv8;
    if (SUCCEEDED(tab->webview.As(&wv8)) && wv8) {
        BOOL playing = FALSE;
        if (SUCCEEDED(wv8->get_IsDocumentPlayingAudio(&playing))) {
            return playing != FALSE;
        }
    }
#endif
    return false;
}

static RECT GetWebViewportRect(HWND hwnd) {
    RECT rc;
    GetClientRect(hwnd, &rc);
    int w = rc.right - rc.left;
    int h = rc.bottom - rc.top;
    int bottomOffset = g_showStatus ? (STATUS_H + 1) : 1;
    RECT webRc = { 2, g_webTopY, w - 2, h - bottomOffset };
    if (webRc.right < webRc.left) webRc.right = webRc.left;
    if (webRc.bottom < webRc.top) webRc.bottom = webRc.top;
    return webRc;
}

static void InvalidateTabBar(HWND hwnd) {
    if (!hwnd) return;
    RECT rc;
    GetClientRect(hwnd, &rc);
    RECT bar = { 0, g_tabBarY, rc.right, g_tabBarY + TAB_BAR_H + 2 };
    InvalidateRect(hwnd, &bar, FALSE);
}

static void SyncActiveTabChrome() {
    BrowserTab* tab = GetActiveTab();
    if (!tab) return;

    if (g_addrMode == 1 && tab->url.rfind(L"crummysearch:", 0) == 0) {
        SetWindowTextW(g_hUrl, tab->url.substr(13).c_str());
    } else {
        SetWindowTextW(g_hUrl, tab->url.c_str());
    }

    std::wstring winTitle = tab->title.empty() ? L"Crummium 98" : tab->title;
    if (winTitle.find(L"Crummium 98") == std::wstring::npos) {
        winTitle += L" - Crummium 98";
    }
    if (_wcsicmp(g_profileName.c_str(), L"Default") != 0) {
        winTitle = L"[" + g_profileName + L"] " + winTitle;
    }
    SetWindowTextW(g_hMain, winTitle.c_str());

    if (g_hSuspend) {
        SetWindowTextW(g_hSuspend, tab->isSuspended ? L"Wake" : L"Sleep");
        InvalidateRect(g_hSuspend, nullptr, TRUE);
    }
    UpdateMenuChecks();
}

static void ComputeTabLayout(HWND hwnd, std::vector<TabVisualRect>& outTabs, RECT& outPlusRc) {
    outTabs.clear();
    RECT rc;
    GetClientRect(hwnd, &rc);
    int w = rc.right - rc.left;

    int count = (int)g_tabs.size();
    int plusW = 24;
    int availW = w - 10 - plusW;
    if (availW < 80) availW = 80;

    int tabW = (count > 0) ? (availW / count) : 170;
    if (tabW > 185) tabW = 185;
    if (tabW < 74)  tabW = 74;

    int x = 4;
    for (int i = 0; i < count; ++i) {
        bool isAct = (i == g_activeTab);
        int top = isAct ? (g_tabBarY + 1) : (g_tabBarY + 3);
        int bot = g_tabBarY + TAB_BAR_H - (isAct ? 0 : 1);

        TabVisualRect tvr;
        tvr.tabRc   = { x, top, x + tabW, bot };
        tvr.closeRc = { x + tabW - 17, top + 4, x + tabW - 4, top + 17 };
        outTabs.push_back(tvr);
        x += tabW + 1;
    }

    int plusX = x + 2;
    if (plusX + plusW > w - 3) plusX = w - 3 - plusW;
    if (plusX < 4) plusX = 4;
    outPlusRc = { plusX, g_tabBarY + 3, plusX + plusW, g_tabBarY + TAB_BAR_H - 2 };
}

static void DrawWin98TabBar(HWND hwnd, HDC hdc) {
    RECT rc;
    GetClientRect(hwnd, &rc);
    int w = rc.right - rc.left;

    /* Fill tab strip background with classic Win98 gray */
    RECT stripRc = { 0, g_tabBarY, w, g_tabBarY + TAB_BAR_H + 1 };
    FillRect(hdc, &stripRc, GetSysColorBrush(COLOR_3DFACE));

    /* Bottom horizontal 3D highlight separating tab bar from web viewport */
    HPEN whitePen  = CreatePen(PS_SOLID, 1, RGB(255, 255, 255));
    HPEN dkGrayPen = CreatePen(PS_SOLID, 1, RGB(128, 128, 128));
    HPEN blackPen  = CreatePen(PS_SOLID, 1, RGB(0, 0, 0));

    HGDIOBJ oldPen = SelectObject(hdc, whitePen);
    MoveToEx(hdc, 0, g_tabBarY + TAB_BAR_H - 1, nullptr);
    LineTo(hdc, w, g_tabBarY + TAB_BAR_H - 1);

    std::vector<TabVisualRect> rects;
    RECT plusRc;
    ComputeTabLayout(hwnd, rects, plusRc);

    HBRUSH inactiveBr = CreateSolidBrush(RGB(184, 180, 172));
    HBRUSH activeBr   = GetSysColorBrush(COLOR_3DFACE);
    HBRUSH sleepBr    = CreateSolidBrush(RGB(172, 174, 180));

    auto drawOneTab = [&](int i, bool active) {
        const BrowserTab* tab = g_tabs[i].get();
        const RECT& tr = rects[i].tabRc;
        const RECT& cr = rects[i].closeRc;

        HBRUSH fillBr = active ? activeBr : (tab->isSuspended ? sleepBr : inactiveBr);
        FillRect(hdc, &tr, fillBr);

        /* Left & Top white highlight bevel */
        SelectObject(hdc, whitePen);
        MoveToEx(hdc, tr.left, tr.bottom - 1, nullptr);
        LineTo(hdc, tr.left, tr.top + 1);
        LineTo(hdc, tr.left + 1, tr.top);
        LineTo(hdc, tr.right - 2, tr.top);

        /* Right dark shadow bevel */
        SelectObject(hdc, dkGrayPen);
        MoveToEx(hdc, tr.right - 2, tr.top + 1, nullptr);
        LineTo(hdc, tr.right - 2, tr.bottom);
        SelectObject(hdc, blackPen);
        MoveToEx(hdc, tr.right - 1, tr.top + 2, nullptr);
        LineTo(hdc, tr.right - 1, tr.bottom);

        /* Active tab seamlessly erases bottom border line */
        if (active) {
            RECT merge = { tr.left + 1, g_tabBarY + TAB_BAR_H - 1, tr.right - 2, g_tabBarY + TAB_BAR_H + 1 };
            FillRect(hdc, &merge, activeBr);
        }

        /* Build tab label with sleeping or audio prefix */
        std::wstring label;
        if (tab->isSuspended) {
            label = L"[zZ] ";
        } else if (!active && tab->isPlayingAudio) {
            label = L"\x266A ";
        }
        label += tab->title.empty() ? L"New Tab" : tab->title;

        SetBkMode(hdc, TRANSPARENT);
        SetTextColor(hdc, tab->isSuspended ? RGB(72, 76, 88) : RGB(0, 0, 0));
        HGDIOBJ oldFont = SelectObject(hdc, active ? g_hBoldFont : g_hFont);
        RECT txtRc = { tr.left + 6, tr.top + 2, cr.left - 2, tr.bottom - 1 };
        DrawTextW(hdc, label.c_str(), -1, &txtRc, DT_LEFT | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS | DT_NOPREFIX);
        SelectObject(hdc, oldFont);

        /* Crisp Win98 close 'x' box */
        RECT closeBox = cr;
        DrawEdge(hdc, &closeBox, EDGE_RAISED, BF_RECT);
        HPEN xPen = CreatePen(PS_SOLID, 1, active ? RGB(0, 0, 0) : RGB(64, 64, 64));
        SelectObject(hdc, xPen);
        MoveToEx(hdc, cr.left + 3, cr.top + 3, nullptr);
        LineTo(hdc, cr.right - 3, cr.bottom - 3);
        MoveToEx(hdc, cr.right - 4, cr.top + 3, nullptr);
        LineTo(hdc, cr.left + 2, cr.bottom - 3);
        SelectObject(hdc, whitePen);
        DeleteObject(xPen);
    };

    /* Draw inactive tabs first, then active tab on top */
    for (int i = 0; i < (int)rects.size(); ++i) {
        if (i != g_activeTab) drawOneTab(i, false);
    }
    if (g_activeTab >= 0 && g_activeTab < (int)rects.size()) {
        drawOneTab(g_activeTab, true);
    }

    /* Draw classic raised '+' New Tab button */
    FillRect(hdc, &plusRc, activeBr);
    DrawEdge(hdc, &plusRc, EDGE_RAISED, BF_RECT);
    SetBkMode(hdc, TRANSPARENT);
    SetTextColor(hdc, RGB(0, 0, 0));
    HGDIOBJ oldF = SelectObject(hdc, g_hBoldFont);
    DrawTextW(hdc, L"+", -1, &plusRc, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
    SelectObject(hdc, oldF);

    SelectObject(hdc, oldPen);
    DeleteObject(whitePen);
    DeleteObject(dkGrayPen);
    DeleteObject(blackPen);
    DeleteObject(inactiveBr);
    DeleteObject(sleepBr);
}

static std::wstring Base64EncodeW(const unsigned char* data, size_t len) {
    static const wchar_t* B64 = L"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    std::wstring out;
    out.reserve(((len + 2) / 3) * 4);
    for (size_t i = 0; i < len; i += 3) {
        unsigned int n = ((unsigned int)data[i]) << 16;
        if (i + 1 < len) n |= ((unsigned int)data[i + 1]) << 8;
        if (i + 2 < len) n |= ((unsigned int)data[i + 2]);
        out.push_back(B64[(n >> 18) & 63]);
        out.push_back(B64[(n >> 12) & 63]);
        out.push_back((i + 1 < len) ? B64[(n >> 6) & 63] : L'=');
        out.push_back((i + 2 < len) ? B64[n & 63] : L'=');
    }
    return out;
}

static std::wstring LoadEmbeddedAntsImgDataUri() {
    HINSTANCE hInst = GetModuleHandleW(nullptr);
    HRSRC hRes = FindResourceW(hInst, MAKEINTRESOURCEW(IDR_ANTS_JPG), RT_RCDATA);
    if (hRes) {
        HGLOBAL hMem = LoadResource(hInst, hRes);
        DWORD sz = SizeofResource(hInst, hRes);
        const unsigned char* ptr = hMem ? (const unsigned char*)LockResource(hMem) : nullptr;
        if (ptr && sz > 0) {
            return L"data:image/jpeg;base64," + Base64EncodeW(ptr, sz);
        }
    }
    return L"";
}

/* Draw authentic 16x16 Windows 98 pixel-art toolbar icons using GDI */
static void DrawToolbarIconGdi(HDC hdc, int id, int x, int y) {
    auto fillRectColor = [&](int rx, int ry, int rw, int rh, COLORREF col) {
        RECT r = { rx, ry, rx + rw, ry + rh };
        HBRUSH b = CreateSolidBrush(col);
        FillRect(hdc, &r, b);
        DeleteObject(b);
    };

    if (id == IDC_BTN_BACK) {
        HPEN pen = CreatePen(PS_SOLID, 1, RGB(0, 80, 0));
        HBRUSH br = CreateSolidBrush(RGB(0, 176, 64));
        HGDIOBJ op = SelectObject(hdc, pen), ob = SelectObject(hdc, br);
        POINT pts[7] = {
            { x + 1,  y + 7 }, { x + 7,  y + 1 }, { x + 7,  y + 5 },
            { x + 14, y + 5 }, { x + 14, y + 10 }, { x + 7, y + 10 },
            { x + 7,  y + 14 }
        };
        Polygon(hdc, pts, 7);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(pen); DeleteObject(br);
    } else if (id == IDC_BTN_FWD) {
        HPEN pen = CreatePen(PS_SOLID, 1, RGB(0, 80, 0));
        HBRUSH br = CreateSolidBrush(RGB(0, 176, 64));
        HGDIOBJ op = SelectObject(hdc, pen), ob = SelectObject(hdc, br);
        POINT pts[7] = {
            { x + 14, y + 7 }, { x + 8,  y + 1 }, { x + 8,  y + 5 },
            { x + 1,  y + 5 }, { x + 1,  y + 10 }, { x + 8, y + 10 },
            { x + 8,  y + 14 }
        };
        Polygon(hdc, pts, 7);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(pen); DeleteObject(br);
    } else if (id == IDC_BTN_STOP) {
        HPEN pen = CreatePen(PS_SOLID, 1, RGB(128, 0, 0));
        HBRUSH br = CreateSolidBrush(RGB(216, 24, 24));
        HGDIOBJ op = SelectObject(hdc, pen), ob = SelectObject(hdc, br);
        POINT pts[8] = {
            { x + 5, y + 1 }, { x + 10, y + 1 }, { x + 14, y + 5 }, { x + 14, y + 10 },
            { x + 10, y + 14 }, { x + 5, y + 14 }, { x + 1, y + 10 }, { x + 1, y + 5 }
        };
        Polygon(hdc, pts, 8);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(pen); DeleteObject(br);

        HPEN wp = CreatePen(PS_SOLID, 2, RGB(255, 255, 255));
        HGDIOBJ ow = SelectObject(hdc, wp);
        MoveToEx(hdc, x + 5, y + 5, nullptr); LineTo(hdc, x + 11, y + 11);
        MoveToEx(hdc, x + 10, y + 5, nullptr); LineTo(hdc, x + 4, y + 11);
        SelectObject(hdc, ow);
        DeleteObject(wp);
    } else if (id == IDC_BTN_RELOAD) {
        HPEN pen = CreatePen(PS_SOLID, 2, RGB(0, 128, 128));
        HGDIOBJ op = SelectObject(hdc, pen);
        HGDIOBJ ob = SelectObject(hdc, GetStockObject(NULL_BRUSH));
        Ellipse(hdc, x + 2, y + 2, x + 14, y + 14);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(pen);
        fillRectColor(x + 10, y + 2, 5, 5, RGB(0, 160, 80));
        fillRectColor(x + 1,  y + 9, 5, 5, RGB(0, 160, 80));
    } else if (id == IDC_BTN_HOME) {
        fillRectColor(x + 3, y + 7, 10, 8, RGB(236, 220, 172));
        HPEN bp = CreatePen(PS_SOLID, 1, RGB(64, 48, 32));
        HGDIOBJ op = SelectObject(hdc, bp);
        HGDIOBJ ob = SelectObject(hdc, GetStockObject(NULL_BRUSH));
        Rectangle(hdc, x + 3, y + 7, x + 13, y + 15);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(bp);

        HPEN rp = CreatePen(PS_SOLID, 1, RGB(128, 0, 0));
        HBRUSH rb = CreateSolidBrush(RGB(204, 32, 32));
        HGDIOBJ orp = SelectObject(hdc, rp), orb = SelectObject(hdc, rb);
        POINT roof[3] = { { x + 8, y + 1 }, { x + 15, y + 8 }, { x + 1, y + 8 } };
        Polygon(hdc, roof, 3);
        SelectObject(hdc, orp); SelectObject(hdc, orb);
        DeleteObject(rp); DeleteObject(rb);

        fillRectColor(x + 6, y + 10, 4, 5, RGB(0, 64, 160));
    } else if (id == IDC_BTN_FAV) {
        HPEN pen = CreatePen(PS_SOLID, 1, RGB(144, 96, 0));
        HBRUSH br = CreateSolidBrush(RGB(255, 212, 32));
        HGDIOBJ op = SelectObject(hdc, pen), ob = SelectObject(hdc, br);
        POINT star[10] = {
            { x + 8,  y + 1 }, { x + 10, y + 5 }, { x + 15, y + 6 }, { x + 11, y + 9 },
            { x + 12, y + 14 }, { x + 8, y + 11 }, { x + 4, y + 14 }, { x + 5, y + 9 },
            { x + 1,  y + 6 }, { x + 6,  y + 5 }
        };
        Polygon(hdc, star, 10);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(pen); DeleteObject(br);
    } else if (id == IDC_BTN_PROFILES) {
        /* Classic Win98 User Profile silhouette (zero-bloat folder-isolated profile) */
        HPEN pen = CreatePen(PS_SOLID, 1, RGB(0, 48, 112));
        HBRUSH headBr = CreateSolidBrush(RGB(248, 208, 168));
        HBRUSH bodyBr = CreateSolidBrush(_wcsicmp(g_profileName.c_str(), L"Default") == 0
                                             ? RGB(32, 96, 184)
                                             : RGB(0, 144, 128));
        HGDIOBJ op = SelectObject(hdc, pen);
        HGDIOBJ ob = SelectObject(hdc, bodyBr);
        POINT torso[5] = {
            { x + 2, y + 14 }, { x + 3, y + 9 }, { x + 13, y + 9 },
            { x + 14, y + 14 }, { x + 2, y + 14 }
        };
        Polygon(hdc, torso, 5);
        SelectObject(hdc, headBr);
        Ellipse(hdc, x + 5, y + 1, x + 11, y + 8);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(pen); DeleteObject(headBr); DeleteObject(bodyBr);
        if (_wcsicmp(g_profileName.c_str(), L"Default") != 0) {
            fillRectColor(x + 11, y + 2, 4, 4, RGB(255, 212, 32));
        }
    } else if (id == IDC_BTN_GPU) {
        for (int p = 3; p <= 11; p += 3) {
            fillRectColor(x + p, y + 1, 2, 2, RGB(128, 128, 128));
            fillRectColor(x + p, y + 13, 2, 2, RGB(128, 128, 128));
            fillRectColor(x + 1, y + p, 2, 2, RGB(128, 128, 128));
            fillRectColor(x + 13, y + p, 2, 2, RGB(128, 128, 128));
        }
        fillRectColor(x + 3, y + 3, 10, 10, g_gpuEnabled ? RGB(0, 160, 48) : RGB(64, 72, 80));
        fillRectColor(x + 5, y + 5, 6, 6, g_gpuEnabled ? RGB(144, 255, 144) : RGB(192, 192, 160));
    } else if (id == IDC_BTN_TRIMRAM) {
        /* Classic Win98 RAM Stick with gold contact pins + cyan/gold trim sparkle */
        fillRectColor(x + 1, y + 4, 14, 7, RGB(0, 136, 56));
        HPEN bp = CreatePen(PS_SOLID, 1, RGB(0, 64, 24));
        HGDIOBJ op = SelectObject(hdc, bp);
        HGDIOBJ ob = SelectObject(hdc, GetStockObject(NULL_BRUSH));
        Rectangle(hdc, x + 1, y + 4, x + 15, y + 11);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(bp);
        /* Two dark DRAM chips */
        fillRectColor(x + 3, y + 5, 4, 4, RGB(36, 40, 48));
        fillRectColor(x + 9, y + 5, 4, 4, RGB(36, 40, 48));
        /* Gold edge connector pins */
        for (int px = 2; px <= 12; px += 2) {
            fillRectColor(x + px, y + 11, 1, 3, RGB(224, 184, 32));
        }
        /* Crisp down-trim sparkle arrow above stick */
        fillRectColor(x + 7, y + 0, 2, 3, RGB(0, 168, 243));
        fillRectColor(x + 6, y + 2, 4, 1, RGB(0, 168, 243));
    } else if (id == IDC_BTN_SUSPEND) {
        BrowserTab* act = GetActiveTab();
        bool activeSuspended = act && act->isSuspended;
        HPEN pen = CreatePen(PS_SOLID, 1, RGB(0, 0, 128));
        HBRUSH br = CreateSolidBrush(activeSuspended ? RGB(255, 224, 64) : RGB(64, 96, 200));
        HGDIOBJ op = SelectObject(hdc, pen), ob = SelectObject(hdc, br);
        Ellipse(hdc, x + 2, y + 2, x + 14, y + 14);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(pen); DeleteObject(br);

        HBRUSH face = GetSysColorBrush(COLOR_3DFACE);
        HPEN np = (HPEN)GetStockObject(NULL_PEN);
        HGDIOBJ onp = SelectObject(hdc, np), ofb = SelectObject(hdc, face);
        Ellipse(hdc, x + 6, y + 1, x + 16, y + 12);
        SelectObject(hdc, onp); SelectObject(hdc, ofb);
    }
}

static void DrawWin98OwnerButton(const DRAWITEMSTRUCT* dis) {
    HDC hdc = dis->hDC;
    RECT rc = dis->rcItem;
    bool pressed = (dis->itemState & ODS_SELECTED) != 0;

    FillRect(hdc, &rc, GetSysColorBrush(COLOR_3DFACE));
    DrawEdge(hdc, &rc, pressed ? EDGE_SUNKEN : EDGE_RAISED, BF_RECT);

    int shift = pressed ? 1 : 0;
    int iconX = (rc.left + rc.right - 16) / 2 + shift;
    int iconY = rc.top + 4 + shift;
    DrawToolbarIconGdi(hdc, (int)dis->CtlID, iconX, iconY);

    wchar_t text[64] = { 0 };
    GetWindowTextW(dis->hwndItem, text, 64);

    SetBkMode(hdc, TRANSPARENT);
    SetTextColor(hdc, RGB(0, 0, 0));
    HGDIOBJ oldFont = SelectObject(hdc, g_hFont);
    RECT txtRc = { rc.left + 1 + shift, rc.top + 20 + shift, rc.right - 1 + shift, rc.bottom - 2 + shift };
    DrawTextW(hdc, text, -1, &txtRc, DT_CENTER | DT_BOTTOM | DT_SINGLELINE);
    SelectObject(hdc, oldFont);
}

static void SaveLinksToDisk() {
    std::wofstream out(GetLinksIniPath());
    if (!out.is_open()) return;
    out << L"# Crummium 98 Links & Favorites (format: Label|URL)\n";
    for (const auto& item : g_links) {
        out << item.label << L"|" << item.url << L"\n";
    }
}

static void LoadLinksFromDisk() {
    g_links.clear();
    std::wifstream in(GetLinksIniPath());
    if (in.is_open()) {
        std::wstring line;
        while (std::getline(in, line)) {
            line = TrimW(line);
            if (line.empty() || line[0] == L'#' || line[0] == L';') continue;
            size_t sep = line.find(L'|');
            if (sep == std::wstring::npos) continue;
            std::wstring label = TrimW(line.substr(0, sep));
            std::wstring url   = TrimW(line.substr(sep + 1));
            if (!label.empty() && !url.empty()) {
                g_links.push_back({ label, url });
            }
        }
    }
    if (g_links.empty()) {
        g_links = {
            { L"Crummium 98 Start", L"about:home" },
            { L"YouTube",           L"https://www.youtube.com" },
            { L"Facebook",          L"https://www.facebook.com" },
            { L"BibleGateway.com",  L"https://www.biblegateway.com" },
            { L"afr.net",           L"https://afr.net" },
            { L"Fox News",          L"https://www.foxnews.com" },
            { L"Beard Cage",        L"https://www.youtube.com/watch?v=wYi24D9lHqc" },
            { L"Win98 SE Server",   L"about:win98-server" }
        };
        SaveLinksToDisk();
    }
}

static void UpdateMenuChecks() {
    BrowserTab* act = GetActiveTab();
    bool actSuspended = act && act->isSuspended;

    if (g_hViewMenu) {
        CheckMenuItem(g_hViewMenu, IDM_VIEW_STDBAR,    MF_BYCOMMAND | (g_showStdBar   ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hViewMenu, IDM_VIEW_LINKSBAR,  MF_BYCOMMAND | (g_showLinksBar ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hViewMenu, IDM_VIEW_STATUSBAR, MF_BYCOMMAND | (g_showStatus   ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hViewMenu, IDM_VIEW_BAREGUI,   MF_BYCOMMAND | ((!g_showStdBar && !g_showLinksBar && !g_showStatus) ? MF_CHECKED : MF_UNCHECKED));
    }
    if (g_hToolsMenu) {
        CheckMenuItem(g_hToolsMenu, IDM_TOOLS_GPU,       MF_BYCOMMAND | (g_gpuEnabled    ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hToolsMenu, IDM_TOOLS_SUSPEND,   MF_BYCOMMAND | (actSuspended    ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hToolsMenu, IDM_TOOLS_AUTOSLEEP, MF_BYCOMMAND | (g_autoSleepTabs ? MF_CHECKED : MF_UNCHECKED));
    }
}

static void RebuildProfilesMenu() {
    if (!g_hProfMenu) return;
    DiscoverProfiles();
    while (GetMenuItemCount(g_hProfMenu) > 0) {
        DeleteMenu(g_hProfMenu, 0, MF_BYPOSITION);
    }

    std::wstring hdr = L"Active Profile: " + g_profileName + L" (1 in RAM)";
    AppendMenuW(g_hProfMenu, MF_STRING | MF_DISABLED | MF_GRAYED, 0, hdr.c_str());
    AppendMenuW(g_hProfMenu, MF_SEPARATOR, 0, nullptr);

    for (size_t i = 0; i < g_profileNames.size() && i < 32; ++i) {
        bool isCur = (_wcsicmp(g_profileNames[i].c_str(), g_profileName.c_str()) == 0);
        std::wstring label = g_profileNames[i];
        if (!isCur) label += L"  (Switch)";
        AppendMenuW(g_hProfMenu, MF_STRING | (isCur ? MF_CHECKED : MF_UNCHECKED),
                    IDM_PROF_BASE + (UINT)i, label.c_str());
    }

    HMENU hSubWin = CreatePopupMenu();
    for (size_t i = 0; i < g_profileNames.size() && i < 32; ++i) {
        AppendMenuW(hSubWin, MF_STRING, IDM_PROF_WIN_BASE + (UINT)i, g_profileNames[i].c_str());
    }

    AppendMenuW(g_hProfMenu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(g_hProfMenu, MF_STRING, IDM_PROF_NEW, L"&Create New Profile...");
    AppendMenuW(g_hProfMenu, MF_POPUP, (UINT_PTR)hSubWin, L"Open Profile in &New Window");
    AppendMenuW(g_hProfMenu, MF_STRING, IDM_PROF_OPEN_DIR, L"&Open Current Profile Folder");
    bool canDelete = (_wcsicmp(g_profileName.c_str(), L"Default") != 0);
    AppendMenuW(g_hProfMenu, MF_STRING | (canDelete ? MF_ENABLED : (MF_DISABLED | MF_GRAYED)),
                IDM_PROF_DEL_CUR, L"&Delete Current Profile...");
}

static void RebuildFavoritesMenu() {
    if (!g_hFavMenu) return;
    while (GetMenuItemCount(g_hFavMenu) > 0) {
        DeleteMenu(g_hFavMenu, 0, MF_BYPOSITION);
    }
    AppendMenuW(g_hFavMenu, MF_STRING, IDM_FAV_ADD,       L"&Add Current Page to Favorites...");
    AppendMenuW(g_hFavMenu, MF_STRING, IDM_FAV_EDIT_FILE, L"&Edit Links (links.ini)...");
    AppendMenuW(g_hFavMenu, MF_STRING, IDM_FAV_RELOAD,    L"&Reload Links from Disk");
    AppendMenuW(g_hFavMenu, MF_SEPARATOR, 0, nullptr);
    for (size_t i = 0; i < g_links.size() && i < 64; ++i) {
        AppendMenuW(g_hFavMenu, MF_STRING, IDM_FAV_BASE + (UINT)i, g_links[i].label.c_str());
    }
    if (g_hMain) DrawMenuBar(g_hMain);
}

static void RebuildLinkButtons(HWND hwnd) {
    for (HWND hBtn : g_linkButtons) {
        if (hBtn) DestroyWindow(hBtn);
    }
    g_linkButtons.clear();

    for (size_t i = 0; i < g_links.size() && i < 16; ++i) {
        HWND h = CreateWindowExW(0, L"BUTTON", g_links[i].label.c_str(),
            WS_CHILD | (g_showLinksBar ? WS_VISIBLE : 0) | BS_PUSHBUTTON,
            0, 0, 0, 0, hwnd, (HMENU)(INT_PTR)(IDC_LINK_BASE + (int)i), GetModuleHandleW(nullptr), nullptr);
        SendMessageW(h, WM_SETFONT, (WPARAM)g_hFont, TRUE);
        CH98_ForceWin98Decorations(h);
        g_linkButtons.push_back(h);
    }
    RebuildFavoritesMenu();
}

static void BuildMainMenuBar(HWND hwnd) {
    g_hMenu = CreateMenu();

    HMENU hFile = CreatePopupMenu();
    AppendMenuW(hFile, MF_STRING, IDM_FILE_NEW_TAB,   L"New &Tab\tCtrl+T");
    AppendMenuW(hFile, MF_STRING, IDM_FILE_CLOSE_TAB, L"&Close Tab\tCtrl+W");
    AppendMenuW(hFile, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(hFile, MF_STRING, IDM_FILE_OPEN_LOC,  L"Open &Location...\tCtrl+L");
    AppendMenuW(hFile, MF_STRING, IDM_FILE_NEW_WIN,   L"&New Window");
    AppendMenuW(hFile, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(hFile, MF_STRING, IDM_FILE_PRINT,     L"&Print...\tCtrl+P");
    AppendMenuW(hFile, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(hFile, MF_STRING, IDM_FILE_EXIT,      L"E&xit\tAlt+F4");

    HMENU hEdit = CreatePopupMenu();
    AppendMenuW(hEdit, MF_STRING, IDM_EDIT_CUT,       L"Cu&t\tCtrl+X");
    AppendMenuW(hEdit, MF_STRING, IDM_EDIT_COPY,      L"&Copy\tCtrl+C");
    AppendMenuW(hEdit, MF_STRING, IDM_EDIT_PASTE,     L"&Paste\tCtrl+V");
    AppendMenuW(hEdit, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(hEdit, MF_STRING, IDM_EDIT_SELECTALL, L"Select &All\tCtrl+A");

    g_hViewMenu = CreatePopupMenu();
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_BACK,      L"&Back");
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_FWD,       L"&Forward");
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_REFRESH,   L"&Refresh\tF5");
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_STOP,      L"&Stop");
    AppendMenuW(g_hViewMenu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_STDBAR,    L"Standard &Icon Buttons");
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_LINKSBAR,  L"&Links Bar");
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_STATUSBAR, L"&Status Bar");
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_BAREGUI,   L"Bare &98 GUI Mode");
    AppendMenuW(g_hViewMenu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_ZOOMIN,    L"Zoom &In");
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_ZOOMOUT,   L"Zoom &Out");
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_ZOOMRESET, L"&Reset Zoom (100%)");
    AppendMenuW(g_hViewMenu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(g_hViewMenu, MF_STRING, IDM_VIEW_SOURCE,    L"View Page &Source");

    g_hFavMenu  = CreatePopupMenu();
    g_hProfMenu = CreatePopupMenu();
    RebuildProfilesMenu();

    g_hToolsMenu = CreatePopupMenu();
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_GPU,       L"&Enable Hardware GPU (Relaunch)");
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_SUSPEND,   L"&Sleep / Wake Active Tab");
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_AUTOSLEEP, L"&Auto-Sleep Background Tabs (10s)");
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_SLEEPBG,   L"Sleep All &Background Tabs Now");
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_TRIMRAM,   L"&Trim RAM Working Set Now");
    AppendMenuW(g_hToolsMenu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_PREFS,     L"&Preferences...");

    HMENU hHelp = CreatePopupMenu();
    AppendMenuW(hHelp, MF_STRING, IDM_HELP_START,    L"Crummium 98 &Start Page");
    AppendMenuW(hHelp, MF_STRING, IDM_HELP_WIN98SRV, L"&Win98 SE Companion Server Guide");
    AppendMenuW(hHelp, MF_STRING, IDM_HELP_LICENSE,  L"&GNU GPL v3.0 License");
    AppendMenuW(hHelp, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(hHelp, MF_STRING, IDM_HELP_ABOUT,    L"&About Crummium 98...");

    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)hFile,        L"&File");
    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)hEdit,        L"&Edit");
    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)g_hViewMenu,  L"&View");
    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)g_hFavMenu,   L"F&avorites");
    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)g_hProfMenu,  L"&Profiles");
    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)g_hToolsMenu, L"&Tools");
    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)hHelp,        L"&Help");

    SetMenu(hwnd, g_hMenu);
    UpdateMenuChecks();
}

static void UpdateStatusBar(const wchar_t* msg) {
    if (!g_hStatus) return;
    if (msg) SendMessageW(g_hStatus, SB_SETTEXTW, 0, (LPARAM)msg);

    int sleepingCount = 0;
    for (const auto& t : g_tabs) {
        if (t->isSuspended) ++sleepingCount;
    }

    CH98_RamSnapshot snap = CH98_MeasureFullRamTree(g_wv2RootPid);
    wchar_t ramBuf[240];
    if (_wcsicmp(g_profileName.c_str(), L"Default") != 0) {
        swprintf(ramBuf, 240,
                 L"Profile: %ls | Tabs: %zu (%d zZ) | Shell: %lu.%lu MB | Engine: %lu.%lu MB (%lu) | Total: %lu.%lu MB",
                 g_profileName.c_str(),
                 g_tabs.size(), sleepingCount,
                 snap.guiShellKB / 1024, (snap.guiShellKB % 1024) / 102,
                 snap.engineTreeKB / 1024, (snap.engineTreeKB % 1024) / 102,
                 snap.processCount,
                 snap.totalKB / 1024, (snap.totalKB % 1024) / 102);
    } else {
        swprintf(ramBuf, 240,
                 L"Tabs: %zu (%d sleeping) | Shell: %lu.%lu MB | Engine: %lu.%lu MB (%lu procs) | Total: %lu.%lu MB",
                 g_tabs.size(), sleepingCount,
                 snap.guiShellKB / 1024, (snap.guiShellKB % 1024) / 102,
                 snap.engineTreeKB / 1024, (snap.engineTreeKB % 1024) / 102,
                 snap.processCount,
                 snap.totalKB / 1024, (snap.totalKB % 1024) / 102);
    }
    SendMessageW(g_hStatus, SB_SETTEXTW, 1, (LPARAM)ramBuf);
}

static void LayoutWindow(HWND hwnd) {
    RECT rc;
    GetClientRect(hwnd, &rc);
    int w = rc.right - rc.left;

    int y = 2;

    /* Row 1: Classic Windows 98 Standard Graphical Icon Buttons */
    HWND stdBtns[10] = {
        g_hBack, g_hFwd, g_hStop, g_hReload, g_hHome,
        g_hFav, g_hProfiles, g_hGpu, g_hTrimRam, g_hSuspend
    };
    for (int i = 0; i < 10; ++i) {
        ShowWindow(stdBtns[i], g_showStdBar ? SW_SHOW : SW_HIDE);
    }
    if (g_showStdBar) {
        int x = 3;
        int widths[10] = { 46, 50, 44, 50, 46, 56, 54, 54, 58, 46 };
        for (int i = 0; i < 10; ++i) {
            MoveWindow(stdBtns[i], x, y, widths[i], 34, TRUE);
            x += widths[i] + 2;
            if (i == 4 || i == 6) x += 6; /* Classic visual separator gaps */
        }
        y += STD_BAR_H;
    }

    /* Row 2: Address / CrummySearch Bar */
    int ax = 4;
    MoveWindow(g_hAddrMode, ax, y + 1, 104, 120, TRUE); ax += 108;
    int urlW = w - ax - 60;
    if (urlW < 80) urlW = 80;
    MoveWindow(g_hUrl, ax, y + 2, urlW, 20, TRUE); ax += urlW + 3;
    MoveWindow(g_hGo,  ax, y + 2, 54,   20, TRUE);
    y += ADDR_H;

    /* Row 3: Optional Links Bar under the Address Bar */
    ShowWindow(g_hLinksLbl,  g_showLinksBar ? SW_SHOW : SW_HIDE);
    ShowWindow(g_hAddLink,   g_showLinksBar ? SW_SHOW : SW_HIDE);
    ShowWindow(g_hEditLinks, g_showLinksBar ? SW_SHOW : SW_HIDE);

    if (g_showLinksBar) {
        int lx = 4;
        MoveWindow(g_hLinksLbl, lx, y + 3, 36, 16, TRUE);
        lx += 38;

        int reservedRight = 108;
        HDC hdc = GetDC(hwnd);
        HGDIOBJ oldFont = SelectObject(hdc, g_hFont);

        for (size_t i = 0; i < g_linkButtons.size(); ++i) {
            SIZE sz = { 70, 18 };
            GetTextExtentPoint32W(hdc, g_links[i].label.c_str(), (int)g_links[i].label.size(), &sz);
            int btnW = sz.cx + 16;
            if (btnW < 44) btnW = 44;
            if (btnW > 140) btnW = 140;

            if (lx + btnW < w - reservedRight) {
                ShowWindow(g_linkButtons[i], SW_SHOW);
                MoveWindow(g_linkButtons[i], lx, y + 1, btnW, 19, TRUE);
                lx += btnW + 2;
            } else {
                ShowWindow(g_linkButtons[i], SW_HIDE);
            }
        }
        SelectObject(hdc, oldFont);
        ReleaseDC(hwnd, hdc);

        MoveWindow(g_hAddLink,   w - 104, y + 1, 46, 19, TRUE);
        MoveWindow(g_hEditLinks, w - 56,  y + 1, 52, 19, TRUE);
        y += LINKS_H;
    } else {
        for (HWND hBtn : g_linkButtons) {
            ShowWindow(hBtn, SW_HIDE);
        }
    }

    /* Row 4: Classic Windows 98 Tab Bar */
    g_tabBarY = y + 1;
    g_webTopY = g_tabBarY + TAB_BAR_H + 1;

    /* Bottom Status Bar */
    ShowWindow(g_hStatus, g_showStatus ? SW_SHOW : SW_HIDE);
    if (g_showStatus) {
        SendMessageW(g_hStatus, WM_SIZE, 0, 0);
        int leftPaneW = w - 520;
        if (leftPaneW < 110) leftPaneW = 110;
        int parts[2] = { leftPaneW, -1 };
        SendMessageW(g_hStatus, SB_SETPARTS, 2, (LPARAM)parts);
    }

    /* Resize active tab WebView2 controller */
    RECT webRc = GetWebViewportRect(hwnd);
    BrowserTab* act = GetActiveTab();
    if (act && act->controller) {
        act->controller->put_Bounds(webRc);
    }
    InvalidateRect(hwnd, nullptr, FALSE);
}

static void ShowBuiltInStartPageForTab(BrowserTab* tab) {
    if (!tab) return;
    tab->url   = L"about:home";
    tab->title = L"Crummium 98 Start";

    if (tab == GetActiveTab()) {
        SyncActiveTabChrome();
    }
    InvalidateTabBar(g_hMain);

    if (!tab->webview) return;

    std::wstring imgUri = LoadEmbeddedAntsImgDataUri();
    std::wstring imgTag = imgUri.empty()
        ? L""
        : (L"<div class='hero'><img src='" + imgUri +
           L"' alt='Two ants crawling toward cookie crumbs and a half-eaten cookie' />"
           L"<div><b>Zero Bloat. Maximum Crumbs.</b><br>"
           L"Renders full modern YouTube, Twitch, Facebook, and Fox News inside a ~2 MB Windows 98 shell with automatic background-tab sleeping.</div></div>");

    std::wstring html =
        L"<!doctype html><html><head><meta charset='utf-8'>"
        L"<title>Crummium 98 Start</title>"
        L"<style>"
        L"body{font-family:Tahoma,Arial,sans-serif;background:#ffffff;color:#111;margin:20px;max-width:880px;}"
        L"h1{color:#000080;font-size:21px;border-bottom:2px solid #000080;padding-bottom:6px;margin-top:0;}"
        L".hero{display:flex;gap:14px;align-items:center;background:#f4f0e0;border:2px inset #808080;padding:10px;margin:12px 0;font-size:13px;}"
        L".hero img{width:280px;height:140px;object-fit:contain;border:1px solid #808080;image-rendering:pixelated;background:#f4f0e0;}"
        L".box{background:#d4d0c8;border:2px outset #fff;padding:12px;margin:14px 0;}"
        L"a{color:#0000cc;margin-right:14px;font-weight:bold;}"
        L"input{padding:4px 6px;width:72%;border:2px inset #808080;font-size:13px;}"
        L"button{padding:4px 12px;background:#d4d0c8;border:2px outset #fff;font-weight:bold;cursor:pointer;}"
        L".foot{margin-top:18px;font-size:12px;color:#444;border-top:1px solid #bbb;padding-top:10px;}"
        L"</style></head><body>"
        L"<h1>Crummium 98: The Crummiest Browser Ever Made!</h1>" +
        imgTag +
        L"<div class='box'>"
        L"<form onsubmit=\"var u=document.getElementById('q').value.trim();if(!u)return false;if(u.indexOf('://')<0)u='https://'+u;location.href=u;return false;\">"
        L"<input id='q' type='text' placeholder='Type any website (e.g. twitch.tv, foxnews.com, youtube.com)...' /> "
        L"<button type='submit'>Go</button></form>"
        L"<p style='margin:10px 0 0 0;font-size:13px;'>Quick Links: "
        L"<a href='https://www.youtube.com'>YouTube</a>"
        L"<a href='https://www.facebook.com'>Facebook</a>"
        L"<a href='https://www.biblegateway.com'>BibleGateway.com</a>"
        L"<a href='https://afr.net'>afr.net</a>"
        L"<a href='https://www.foxnews.com'>Fox News</a>"
        L"<a href='https://www.youtube.com/watch?v=wYi24D9lHqc'>Beard Cage</a>"
        L"</p></div>"
        L"<p style='font-size:13px;'><b>Zero-Bloat Tabs:</b> Press <b>Ctrl+T</b> (or click <b>+</b>) for a new tab, <b>Ctrl+W</b> or middle-click to close. Silent background tabs automatically go to sleep (<b>[zZ]</b>) after 10 seconds to free RAM &amp; CPU while tabs playing audio stay awake.</p>"
        L"<div class='foot'>Licensed under <b>GNU GPL v3.0 (GPL-3.0-or-later)</b> &mdash; Copyright (C) 2026 Andrew D. Harris &lt;andrew2325@gmail.com&gt; with the help of Gemini!</div>"
        L"</body></html>";

    tab->webview->NavigateToString(html.c_str());
    UpdateStatusBar(L"Ready");
}

static void ShowWin98ServerGuideForTab(BrowserTab* tab) {
    if (!tab) return;
    tab->url   = L"about:win98-server";
    tab->title = L"Win98 SE Server Guide";

    if (tab == GetActiveTab()) {
        SyncActiveTabChrome();
    }
    InvalidateTabBar(g_hMain);

    if (!tab->webview) return;

    const wchar_t* html =
        L"<!doctype html><html><head><meta charset='utf-8'><title>Win98 SE Companion Server Guide</title>"
        L"<style>body{font-family:Tahoma,Arial,sans-serif;margin:24px;max-width:860px;line-height:1.5;}"
        L"h1,h2{color:#000080;}pre{background:#f0f0ea;border:1px solid #808080;padding:10px;overflow:auto;}</style></head><body>"
        L"<h1>Windows 98 SE Companion Server Setup Guide</h1>"
        L"<p>To browse modern HTTPS websites (Facebook, YouTube, Fox News) from a real Windows 98 SE computer, run a companion server on a separate modern PC on the same LAN:</p>"
        L"<h2>Option 1: Browservice (Full Interactive Facebook &amp; YouTube on Win98 SE)</h2>"
        L"<ol><li>Download Browservice on your modern PC and extract it to <code>.\\browservice\\</code> next to <code>start_win98_server.bat</code>.</li>"
        L"<li>Run <code>start_win98_server.bat</code> and select <b>[1] Browservice Server (Port 8080)</b>.</li>"
        L"<li>On your Windows 98 SE PC, open Internet Explorer 6 / Opera 9 / RetroZilla and visit <code>http://&lt;MODERN-PC-IP&gt;:8080</code>.</li></ol>"
        L"<h2>Option 2: Crummium 98 Node.js Strip-Proxy Server (Port 3000)</h2>"
        L"<pre>npm install\nnpm run build\nnpm start</pre>"
        L"<p>Connect your Windows 98 SE browser to <code>http://&lt;MODERN-PC-IP&gt;:3000</code> (allow TCP ports 3000 &amp; 8080 in Windows Firewall on your private LAN).</p>"
        L"</body></html>";

    tab->webview->NavigateToString(html);
    UpdateStatusBar(L"Viewing Win98 SE Companion Server Guide");
}

static void ResumeTab(BrowserTab* tab, bool makeVisible) {
    if (!tab) return;
    if (tab->controller && makeVisible) {
        tab->controller->put_Bounds(GetWebViewportRect(g_hMain));
        tab->controller->put_IsVisible(TRUE);
    }
    if (tab->isSuspended && tab->webview) {
        ComPtr<ICoreWebView2_3> wv3;
        if (SUCCEEDED(tab->webview.As(&wv3)) && wv3) {
            wv3->Resume();
        }
        tab->isSuspended    = false;
        tab->suspendPending = false;
    }
    if (tab == GetActiveTab()) {
        SyncActiveTabChrome();
        InvalidateRect(g_hMain, nullptr, FALSE);
    } else {
        InvalidateTabBar(g_hMain);
    }
}

static void SuspendTab(BrowserTab* tab, bool manualActive) {
    if (!tab || !tab->webview || !tab->controller) return;
    if (tab->isSuspended || tab->suspendPending) return;

    ComPtr<ICoreWebView2_3> wv3;
    if (FAILED(tab->webview.As(&wv3)) || !wv3) return;

    /* WebView2 requires IsVisible == FALSE before TrySuspend() can succeed */
    tab->controller->put_IsVisible(FALSE);
    tab->suspendPending = true;

    uint64_t tabId = tab->id;
    wv3->TrySuspend(Callback<ICoreWebView2TrySuspendCompletedHandler>(
        [tabId, manualActive](HRESULT hr, BOOL ok) -> HRESULT {
            BrowserTab* t = FindTabById(tabId);
            if (!t) return S_OK;
            t->suspendPending = false;

            if (SUCCEEDED(hr) && ok) {
                t->isSuspended = true;
                CH98_TrimWorkingSetTree(g_wv2RootPid);
                if (t == GetActiveTab()) {
                    SyncActiveTabChrome();
                    InvalidateRect(g_hMain, nullptr, FALSE);
                } else {
                    InvalidateTabBar(g_hMain);
                }
                UpdateStatusBar(manualActive
                    ? L"Active tab put to sleep - RAM trimmed"
                    : L"Background tab auto-slept to save RAM");
            } else if (manualActive && t == GetActiveTab() && t->controller) {
                t->controller->put_IsVisible(TRUE);
            }
            return S_OK;
        }).Get());
}

static void CheckAutoSleepBackgroundTabs() {
    ULONGLONG now = GetTickCount64();
    bool needTabRepaint = false;

    for (size_t i = 0; i < g_tabs.size(); ++i) {
        if ((int)i == g_activeTab) continue;
        BrowserTab* t = g_tabs[i].get();
        if (!t->webview || !t->controller || t->isSuspended || t->suspendPending) continue;

        bool audio = IsTabPlayingAudio(t);
        if (audio != t->isPlayingAudio) {
            t->isPlayingAudio = audio;
            needTabRepaint = true;
        }
        if (!g_autoSleepTabs) continue;
        if (audio) continue; /* Keep background audio tabs (e.g., Twitch/YouTube music) awake */

        if (now >= t->lastActiveTick && (now - t->lastActiveTick) >= AUTO_SLEEP_DELAY_MS) {
            SuspendTab(t, false);
        }
    }

    if (needTabRepaint) {
        InvalidateTabBar(g_hMain);
    }
}

static void SleepAllBackgroundTabsNow() {
    int count = 0;
    for (size_t i = 0; i < g_tabs.size(); ++i) {
        if ((int)i == g_activeTab) continue;
        BrowserTab* t = g_tabs[i].get();
        if (t->webview && t->controller && !t->isSuspended && !t->suspendPending) {
            SuspendTab(t, false);
            ++count;
        }
    }
    CH98_TrimWorkingSetTree(g_wv2RootPid);
    if (count > 0) {
        UpdateStatusBar(L"Sleeping all background tabs and trimming RAM...");
    } else {
        UpdateStatusBar(L"All background tabs are already asleep");
    }
}

struct CrummySearchJob {
    uint64_t          tabId       = 0;
    uint64_t          searchSeq   = 0;
    std::string       queryUtf8;
    int               engineIndex = 0;
    int               page        = 1;
    CH98_SearchResult result;
};

static DWORD WINAPI CrummySearchWorkerProc(LPVOID param) {
    CrummySearchJob* job = (CrummySearchJob*)param;
    if (!job) return 0;
    CH98_RunCrummySearch(job->queryUtf8, job->engineIndex, job->page, job->result);
    if (!g_hMain || !PostMessageW(g_hMain, WM_APP_CRUMMY_SEARCH_DONE, 0, (LPARAM)job)) {
        delete job;
    }
    return 0;
}

static void StartCrummySearchForTab(BrowserTab* tab, const std::wstring& query, int engineIndex, int page) {
    if (!tab) return;
    std::wstring cleanQuery = TrimW(query);
    if (cleanQuery.empty()) return;

    if (engineIndex < 0 || engineIndex >= CH98_CS_ENGINE_COUNT) engineIndex = 0;
    if (page < 1) page = 1;
    g_crummyEngine = engineIndex;

    if (tab == GetActiveTab() && tab->isSuspended) {
        ResumeTab(tab, true);
    }

    tab->searchSeq = ++g_nextSearchSeq;
    tab->url       = L"crummysearch:" + cleanQuery;
    tab->title     = L"CrummySearch: " + cleanQuery;

    if (!tab->webview) {
        tab->pendingUrl = tab->url;
        return;
    }

    std::wstring engW = CH98_Utf8ToWide(CH98_CS_ENGINE_LABELS[engineIndex]);
    std::wstring qEsc = CH98_Utf8ToWide(CH98_HtmlEscapeUtf8(CH98_WideToUtf8(cleanQuery)));
    std::wstring loadingHtml =
        L"<!doctype html><html><head><meta charset='utf-8'><title>CrummySearch...</title>"
        L"<style>body{font-family:Tahoma,Arial,sans-serif;background:#c0c0c0;margin:28px;font-size:12px;}"
        L".box{max-width:520px;margin:40px auto;background:#ffffff;border:2px outset #fff;padding:16px;}"
        L".hdr{background:#000080;color:#fff;padding:6px 10px;font-weight:bold;margin:-16px -16px 12px -16px;}"
        L"</style></head><body><div class='box'>"
        L"<div class='hdr'>CrummySearch &mdash; Direct WinINet Search</div>"
        L"<p><b>Query:</b> " + qEsc + L"</p>"
        L"<p><b>Engine:</b> " + engW + L" (Page " + std::to_wstring(page) + L")</p>"
        L"<p style='color:#444;'>Contacting engines directly over WinINet HTTPS (zero backend server, ~5.2 KB grid)...</p>"
        L"</div></body></html>";
    tab->webview->NavigateToString(loadingHtml.c_str());

    if (tab == GetActiveTab()) {
        SyncActiveTabChrome();
        std::wstring st = L"CrummySearch (" + engW + L"): Searching \"" + cleanQuery + L"\"...";
        UpdateStatusBar(st.c_str());
    }
    InvalidateTabBar(g_hMain);

    CrummySearchJob* job = new CrummySearchJob();
    job->tabId       = tab->id;
    job->searchSeq   = tab->searchSeq;
    job->queryUtf8   = CH98_WideToUtf8(cleanQuery);
    job->engineIndex = engineIndex;
    job->page        = page;

    HANDLE hThread = CreateThread(nullptr, 0, CrummySearchWorkerProc, job, 0, nullptr);
    if (hThread) {
        CloseHandle(hThread);
    } else {
        delete job;
        UpdateStatusBar(L"CrummySearch failed to start worker thread");
    }
}

static bool TryHandleCrummySearchUrl(BrowserTab* tab, const std::wstring& uri) {
    static const wchar_t* kPrefix = L"https://crummysearch.local/search";
    if (uri.rfind(kPrefix, 0) != 0) return false;

    std::string utf8 = CH98_WideToUtf8(uri);
    size_t qPos = utf8.find('?');
    if (qPos == std::string::npos) return true;

    std::string qs = utf8.substr(qPos + 1);
    std::string queryVal;
    int engineVal = g_crummyEngine;
    int pageVal   = 1;

    size_t start = 0;
    while (start <= qs.size()) {
        size_t amp = qs.find('&', start);
        std::string pair = (amp == std::string::npos) ? qs.substr(start) : qs.substr(start, amp - start);
        size_t eq = pair.find('=');
        if (eq != std::string::npos) {
            std::string k = pair.substr(0, eq);
            std::string v = CH98_CsUrlDecode(pair.substr(eq + 1));
            if (k == "q") queryVal = v;
            else if (k == "engine") engineVal = atoi(v.c_str());
            else if (k == "page") pageVal = atoi(v.c_str());
        }
        if (amp == std::string::npos) break;
        start = amp + 1;
    }

    if (!queryVal.empty()) {
        StartCrummySearchForTab(tab, CH98_Utf8ToWide(queryVal), engineVal, pageVal);
    }
    return true;
}

static void NavigateTab(BrowserTab* tab, const wchar_t* rawUrl) {
    if (!tab || !rawUrl || !rawUrl[0]) return;
    std::wstring url = TrimW(rawUrl);
    if (url.empty()) return;

    if (tab == GetActiveTab() && tab->isSuspended) {
        ResumeTab(tab, true);
    }

    if (url.rfind(L"crummysearch:", 0) == 0) {
        StartCrummySearchForTab(tab, url.substr(13), g_crummyEngine, 1);
        return;
    }

    /* Cancel any pending CrummySearch result when navigating away */
    tab->searchSeq = ++g_nextSearchSeq;

    if (url == L"about:home") {
        ShowBuiltInStartPageForTab(tab);
        return;
    }
    if (url == L"about:win98-server") {
        ShowWin98ServerGuideForTab(tab);
        return;
    }
    if (url.find(L"://") == std::wstring::npos &&
        url.rfind(L"about:", 0) != 0 &&
        url.rfind(L"view-source:", 0) != 0) {
        url = L"https://" + url;
    }

    tab->url = url;
    if (!tab->webview) {
        tab->pendingUrl = url;
        return;
    }
    tab->webview->Navigate(url.c_str());
    if (tab == GetActiveTab()) {
        SetWindowTextW(g_hUrl, url.c_str());
        UpdateStatusBar(L"Loading...");
    }
}

static void SwitchToTab(HWND hwnd, int idx) {
    if (idx < 0 || idx >= (int)g_tabs.size()) return;
    if (idx == g_activeTab) {
        BrowserTab* cur = GetActiveTab();
        if (cur && cur->isSuspended) {
            ResumeTab(cur, true);
            UpdateStatusBar(L"Tab woke up");
        }
        return;
    }

    /* Hide previously active tab and stamp its idle timer */
    BrowserTab* prev = GetActiveTab();
    if (prev) {
        prev->lastActiveTick = GetTickCount64();
        prev->isPlayingAudio = IsTabPlayingAudio(prev);
        if (prev->controller) {
            prev->controller->put_IsVisible(FALSE);
        }
    }

    g_activeTab = idx;
    BrowserTab* next = GetActiveTab();
    if (next) {
        next->lastActiveTick = GetTickCount64();
        if (next->isSuspended) {
            ResumeTab(next, true);
            UpdateStatusBar(L"Woke sleeping tab");
        } else if (next->controller) {
            next->controller->put_Bounds(GetWebViewportRect(hwnd));
            next->controller->put_ZoomFactor(next->zoomFactor);
            next->controller->put_IsVisible(TRUE);
        }
        SyncActiveTabChrome();
    }
    InvalidateTabBar(hwnd);
}

static void CreateNewTab(HWND hwnd, const std::wstring& initialUrl, bool activate) {
    if (!g_env) return;
    if ((int)g_tabs.size() >= MAX_TABS) {
        UpdateStatusBar(L"Maximum tab limit (24) reached - close a tab first");
        return;
    }

    auto tab = std::make_unique<BrowserTab>();
    tab->id             = ++g_nextTabId;
    tab->url            = initialUrl.empty() ? L"about:home" : initialUrl;
    tab->pendingUrl     = tab->url;
    tab->title          = (tab->url == L"about:home") ? L"Crummium 98 Start" : L"Loading...";
    tab->lastActiveTick = GetTickCount64();

    uint64_t tabId = tab->id;
    g_tabs.push_back(std::move(tab));
    int newIdx = (int)g_tabs.size() - 1;

    if (activate || g_activeTab < 0) {
        SwitchToTab(hwnd, newIdx);
    } else {
        InvalidateTabBar(hwnd);
    }

    g_env->CreateCoreWebView2Controller(
        hwnd,
        Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
            [hwnd, tabId](HRESULT hr, ICoreWebView2Controller* ctrl) -> HRESULT {
                if (FAILED(hr) || !ctrl) return hr;

                int idx = -1;
                BrowserTab* t = FindTabById(tabId, &idx);
                if (!t) {
                    /* Tab was closed before controller finished creating */
                    ctrl->Close();
                    return S_OK;
                }

                t->controller = ctrl;
                t->controller->get_CoreWebView2(&t->webview);
                if (g_wv2RootPid == 0 && t->webview) {
                    t->webview->get_BrowserProcessId(&g_wv2RootPid);
                }

                ComPtr<ICoreWebView2Settings> st;
                if (t->webview && SUCCEEDED(t->webview->get_Settings(&st)) && st) {
                    st->put_IsStatusBarEnabled(FALSE);
                    st->put_AreDefaultContextMenusEnabled(TRUE);
                    st->put_AreDevToolsEnabled(FALSE);
                    st->put_IsBuiltInErrorPageEnabled(TRUE);
                }

                EventRegistrationToken tok;
                t->webview->add_NavigationStarting(
                    Callback<ICoreWebView2NavigationStartingEventHandler>(
                        [tabId](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* args) -> HRESULT {
                            BrowserTab* cur = FindTabById(tabId);
                            if (!cur) return S_OK;
                            LPWSTR uri = nullptr;
                            if (SUCCEEDED(args->get_Uri(&uri)) && uri) {
                                std::wstring u(uri);
                                CoTaskMemFree(uri);
                                if (u.rfind(L"https://crummysearch.local/search", 0) == 0) {
                                    args->put_Cancel(TRUE);
                                    TryHandleCrummySearchUrl(cur, u);
                                    return S_OK;
                                }
                                if (u.rfind(L"data:", 0) != 0 && u != L"about:blank") {
                                    cur->searchSeq = ++g_nextSearchSeq;
                                    cur->url = u;
                                    if (cur == GetActiveTab()) {
                                        SetWindowTextW(g_hUrl, u.c_str());
                                    }
                                }
                            }
                            if (cur == GetActiveTab()) UpdateStatusBar(L"Opening page...");
                            return S_OK;
                        }).Get(), &tok);

                t->webview->add_NavigationCompleted(
                    Callback<ICoreWebView2NavigationCompletedEventHandler>(
                        [tabId](ICoreWebView2* wv, ICoreWebView2NavigationCompletedEventArgs*) -> HRESULT {
                            BrowserTab* cur = FindTabById(tabId);
                            if (!cur) return S_OK;
                            LPWSTR title = nullptr;
                            if (SUCCEEDED(wv->get_DocumentTitle(&title)) && title && title[0]) {
                                cur->title = title;
                                CoTaskMemFree(title);
                            }
                            if (cur == GetActiveTab()) {
                                SyncActiveTabChrome();
                                UpdateStatusBar(L"Done");
                            }
                            InvalidateTabBar(g_hMain);
                            return S_OK;
                        }).Get(), &tok);

                t->webview->add_DocumentTitleChanged(
                    Callback<ICoreWebView2DocumentTitleChangedEventHandler>(
                        [tabId](ICoreWebView2* wv, IUnknown*) -> HRESULT {
                            BrowserTab* cur = FindTabById(tabId);
                            if (!cur) return S_OK;
                            LPWSTR title = nullptr;
                            if (SUCCEEDED(wv->get_DocumentTitle(&title)) && title && title[0]) {
                                cur->title = title;
                                CoTaskMemFree(title);
                            }
                            if (cur == GetActiveTab()) {
                                SyncActiveTabChrome();
                            }
                            InvalidateTabBar(g_hMain);
                            return S_OK;
                        }).Get(), &tok);

                /* Open target="_blank" & middle-clicked links in a new Crummium 98 tab */
                t->webview->add_NewWindowRequested(
                    Callback<ICoreWebView2NewWindowRequestedEventHandler>(
                        [](ICoreWebView2*, ICoreWebView2NewWindowRequestedEventArgs* args) -> HRESULT {
                            LPWSTR uri = nullptr;
                            if (SUCCEEDED(args->get_Uri(&uri)) && uri && uri[0]) {
                                std::wstring targetUrl(uri);
                                CoTaskMemFree(uri);
                                args->put_Handled(TRUE);
                                CreateNewTab(g_hMain, targetUrl, true);
                            }
                            return S_OK;
                        }).Get(), &tok);

                /* Forward browser shortcuts (Ctrl+T, Ctrl+W, Ctrl+Tab, Ctrl+L, Ctrl+P, F5) when WebView2 has focus */
                t->controller->add_AcceleratorKeyPressed(
                    Callback<ICoreWebView2AcceleratorKeyPressedEventHandler>(
                        [](ICoreWebView2Controller*, ICoreWebView2AcceleratorKeyPressedEventArgs* args) -> HRESULT {
                            COREWEBVIEW2_KEY_EVENT_KIND kind;
                            if (FAILED(args->get_KeyEventKind(&kind))) return S_OK;
                            if (kind != COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN &&
                                kind != COREWEBVIEW2_KEY_EVENT_KIND_SYSTEM_KEY_DOWN) {
                                return S_OK;
                            }
                            UINT key = 0;
                            if (FAILED(args->get_VirtualKey(&key))) return S_OK;

                            bool ctrl  = (GetKeyState(VK_CONTROL) & 0x8000) != 0;
                            bool shift = (GetKeyState(VK_SHIFT) & 0x8000) != 0;

                            if (key == VK_F5) {
                                args->put_Handled(TRUE);
                                PostMessageW(g_hMain, WM_COMMAND, IDM_VIEW_REFRESH, 0);
                            } else if (ctrl && key == 'T') {
                                args->put_Handled(TRUE);
                                PostMessageW(g_hMain, WM_COMMAND, IDM_FILE_NEW_TAB, 0);
                            } else if (ctrl && key == 'W') {
                                args->put_Handled(TRUE);
                                PostMessageW(g_hMain, WM_COMMAND, IDM_FILE_CLOSE_TAB, 0);
                            } else if (ctrl && key == 'L') {
                                args->put_Handled(TRUE);
                                PostMessageW(g_hMain, WM_COMMAND, IDM_FILE_OPEN_LOC, 0);
                            } else if (ctrl && key == 'P') {
                                args->put_Handled(TRUE);
                                PostMessageW(g_hMain, WM_COMMAND, IDM_FILE_PRINT, 0);
                            } else if (ctrl && key == VK_TAB && !g_tabs.empty()) {
                                args->put_Handled(TRUE);
                                PostMessageW(g_hMain, WM_COMMAND, shift ? IDM_FILE_PREV_TAB : IDM_FILE_NEXT_TAB, 0);
                            }
                            return S_OK;
                        }).Get(), &tok);

                bool isActive = (idx == g_activeTab);
                t->controller->put_Bounds(GetWebViewportRect(hwnd));
                t->controller->put_ZoomFactor(t->zoomFactor);
                t->controller->put_IsVisible(isActive ? TRUE : FALSE);

                std::wstring startTarget = t->pendingUrl;
                t->pendingUrl.clear();
                NavigateTab(t, startTarget.c_str());
                return S_OK;
            }).Get());
}

static void CloseTab(HWND hwnd, int idx) {
    if (idx < 0 || idx >= (int)g_tabs.size()) return;

    /* Closing the last remaining tab resets it cleanly to Start Page */
    if (g_tabs.size() == 1) {
        ShowBuiltInStartPageForTab(g_tabs[0].get());
        return;
    }

    if (g_tabs[idx]->controller) {
        g_tabs[idx]->controller->Close();
    }
    g_tabs.erase(g_tabs.begin() + idx);

    if (idx < g_activeTab) {
        --g_activeTab;
    } else if (g_activeTab >= (int)g_tabs.size()) {
        g_activeTab = (int)g_tabs.size() - 1;
    }

    BrowserTab* act = GetActiveTab();
    if (act) {
        act->lastActiveTick = GetTickCount64();
        if (act->isSuspended) {
            ResumeTab(act, true);
        } else if (act->controller) {
            act->controller->put_Bounds(GetWebViewportRect(hwnd));
            act->controller->put_ZoomFactor(act->zoomFactor);
            act->controller->put_IsVisible(TRUE);
        }
        SyncActiveTabChrome();
    }

    CH98_TrimWorkingSetTree(g_wv2RootPid);
    InvalidateTabBar(hwnd);
    UpdateStatusBar(L"Tab closed - RAM trimmed");
}

static void RelaunchApp(HWND hwnd, bool enableGpu, const std::wstring& profileName, bool closeCurrent) {
    wchar_t exePath[MAX_PATH] = { 0 };
    GetModuleFileNameW(nullptr, exePath, MAX_PATH);
    std::wstring cmd = std::wstring(L"\"") + exePath + L"\"";
    if (enableGpu) cmd += L" --enable-gpu";
    if (!profileName.empty() && _wcsicmp(profileName.c_str(), L"Default") != 0) {
        cmd += L" --profile=\"" + profileName + L"\"";
    }
    STARTUPINFOW si = { sizeof(si) };
    PROCESS_INFORMATION pi = {};
    if (CreateProcessW(nullptr, &cmd[0], nullptr, nullptr, FALSE, 0, nullptr, nullptr, &si, &pi)) {
        CloseHandle(pi.hThread);
        CloseHandle(pi.hProcess);
        if (closeCurrent) DestroyWindow(hwnd);
    }
}

struct ProfileDlgState {
    HWND edit = nullptr;
    bool accepted = false;
    bool done = false;
    std::wstring result;
};

static LRESULT CALLBACK ProfileDlgProc(HWND dlg, UINT msg, WPARAM wp, LPARAM lp) {
    ProfileDlgState* st = (ProfileDlgState*)GetWindowLongPtrW(dlg, GWLP_USERDATA);
    switch (msg) {
        case WM_CREATE: {
            CREATESTRUCTW* cs = (CREATESTRUCTW*)lp;
            st = (ProfileDlgState*)cs->lpCreateParams;
            SetWindowLongPtrW(dlg, GWLP_USERDATA, (LONG_PTR)st);
            CH98_ForceWin98Decorations(dlg);

            HWND lbl = CreateWindowExW(0, L"STATIC",
                L"New profile name (stored cleanly in its own folder):",
                WS_CHILD | WS_VISIBLE | SS_LEFT,
                14, 14, 286, 18, dlg, nullptr, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(lbl, WM_SETFONT, (WPARAM)g_hFont, TRUE);

            st->edit = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | ES_AUTOHSCROLL,
                14, 38, 286, 22, dlg, (HMENU)IDC_DLG_PROF_EDIT, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(st->edit, WM_SETFONT, (WPARAM)g_hFont, TRUE);
            CH98_ForceWin98Decorations(st->edit);

            HWND btnOk = CreateWindowExW(0, L"BUTTON", L"Create && Switch",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | BS_DEFPUSHBUTTON,
                114, 72, 108, 24, dlg, (HMENU)IDC_DLG_PROF_OK, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(btnOk, WM_SETFONT, (WPARAM)g_hFont, TRUE);
            CH98_ForceWin98Decorations(btnOk);

            HWND btnCancel = CreateWindowExW(0, L"BUTTON", L"Cancel",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | BS_PUSHBUTTON,
                228, 72, 72, 24, dlg, (HMENU)IDC_DLG_PROF_CANCEL, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(btnCancel, WM_SETFONT, (WPARAM)g_hFont, TRUE);
            CH98_ForceWin98Decorations(btnCancel);

            SetFocus(st->edit);
            return 0;
        }
        case WM_COMMAND:
            if (LOWORD(wp) == IDC_DLG_PROF_OK && st) {
                wchar_t buf[64] = { 0 };
                GetWindowTextW(st->edit, buf, 64);
                std::wstring clean = SanitizeProfileName(buf);
                if (clean.empty() || _wcsicmp(clean.c_str(), L"Default") == 0) {
                    MessageBoxW(dlg,
                        L"Please enter a valid profile name (letters, numbers, spaces, - or _; not 'Default').",
                        L"New Profile", MB_OK | MB_ICONWARNING);
                    SetFocus(st->edit);
                    return 0;
                }
                st->result = clean;
                st->accepted = true;
                st->done = true;
                DestroyWindow(dlg);
                return 0;
            }
            if (LOWORD(wp) == IDC_DLG_PROF_CANCEL && st) {
                st->done = true;
                DestroyWindow(dlg);
                return 0;
            }
            break;
        case WM_CLOSE:
            if (st) st->done = true;
            DestroyWindow(dlg);
            return 0;
    }
    return DefWindowProcW(dlg, msg, wp, lp);
}

static bool ShowNewProfileDialog(HWND parent, std::wstring& outName) {
    static bool registered = false;
    HINSTANCE hInst = GetModuleHandleW(nullptr);
    if (!registered) {
        WNDCLASSEXW wc = { sizeof(wc) };
        wc.lpfnWndProc   = ProfileDlgProc;
        wc.hInstance     = hInst;
        wc.hCursor       = LoadCursorW(nullptr, IDC_ARROW);
        wc.hbrBackground = (HBRUSH)(COLOR_3DFACE + 1);
        wc.lpszClassName = L"Crummium98ProfileDlg";
        RegisterClassExW(&wc);
        registered = true;
    }

    RECT prc;
    GetWindowRect(parent, &prc);
    DWORD style = WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU;
    RECT rc = { 0, 0, 314, 110 };
    AdjustWindowRect(&rc, style, FALSE);
    int dw = rc.right - rc.left;
    int dh = rc.bottom - rc.top;
    int dx = prc.left + ((prc.right - prc.left) - dw) / 2;
    int dy = prc.top  + ((prc.bottom - prc.top) - dh) / 2;

    ProfileDlgState st;
    EnableWindow(parent, FALSE);
    HWND dlg = CreateWindowExW(WS_EX_DLGMODALFRAME, L"Crummium98ProfileDlg",
                               L"Create Crummium 98 Profile", style,
                               dx, dy, dw, dh, parent, nullptr, hInst, &st);
    ShowWindow(dlg, SW_SHOW);
    UpdateWindow(dlg);

    MSG msg;
    while (!st.done && GetMessageW(&msg, nullptr, 0, 0) > 0) {
        if (msg.message == WM_KEYDOWN) {
            if (msg.wParam == VK_RETURN) {
                SendMessageW(dlg, WM_COMMAND, IDC_DLG_PROF_OK, 0);
                continue;
            }
            if (msg.wParam == VK_ESCAPE) {
                SendMessageW(dlg, WM_COMMAND, IDC_DLG_PROF_CANCEL, 0);
                continue;
            }
        }
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    EnableWindow(parent, TRUE);
    SetForegroundWindow(parent);
    if (st.accepted) {
        outName = st.result;
        return true;
    }
    return false;
}

static void DeleteCurrentProfileAndSwitchToDefault(HWND hwnd) {
    if (_wcsicmp(g_profileName.c_str(), L"Default") == 0) return;
    std::wstring dir = GetActiveProfileDir();
    std::wstring prompt =
        L"Delete profile \"" + g_profileName + L"\" and all of its cookies, sessions, and links?\n\n"
        L"Folder: " + dir + L"\n\nCrummium 98 will switch back to the Default profile.";
    if (MessageBoxW(hwnd, prompt.c_str(), L"Delete Profile", MB_YESNO | MB_ICONWARNING) != IDYES) {
        return;
    }

    /* Schedule folder removal right after WebView2 exits & releases file handles */
    std::wstring cmd = L"cmd.exe /c \"ping 127.0.0.1 -n 3 >nul & rmdir /s /q \"" + dir + L"\"\"";
    STARTUPINFOW si = { sizeof(si) };
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    PROCESS_INFORMATION pi = {};
    if (CreateProcessW(nullptr, &cmd[0], nullptr, nullptr, FALSE, CREATE_NO_WINDOW,
                       nullptr, nullptr, &si, &pi)) {
        CloseHandle(pi.hThread);
        CloseHandle(pi.hProcess);
    }
    RelaunchApp(hwnd, g_gpuEnabled, L"Default", true);
}

static void TrimRamNow() {
    CH98_RamSnapshot before = CH98_MeasureFullRamTree(g_wv2RootPid);
    CH98_TrimWorkingSetTree(g_wv2RootPid);
    CH98_RamSnapshot after = CH98_MeasureFullRamTree(g_wv2RootPid);

    if (before.totalKB > after.totalKB + 256) {
        DWORD savedKB = before.totalKB - after.totalKB;
        wchar_t msg[128];
        swprintf(msg, 128, L"Trimmed RAM (reclaimed %lu.%lu MB)",
                 savedKB / 1024, (savedKB % 1024) / 102);
        UpdateStatusBar(msg);
    } else {
        UpdateStatusBar(L"RAM working sets trimmed");
    }
}

static void AddCurrentPageToLinks(HWND hwnd) {
    wchar_t urlBuf[2048] = { 0 };
    GetWindowTextW(g_hUrl, urlBuf, 2048);
    std::wstring url = TrimW(urlBuf);
    if (url.empty()) return;

    std::wstring title = url;
    BrowserTab* act = GetActiveTab();
    if (act && !act->title.empty()) {
        title = act->title;
    }
    if (title.size() > 26) title = title.substr(0, 26);

    g_links.push_back({ title, url });
    SaveLinksToDisk();
    RebuildLinkButtons(hwnd);
    LayoutWindow(hwnd);
    UpdateStatusBar(L"Added current page to Favorites & Links bar");
}

static void InitStrippedWebEngine(HWND hwnd) {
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

    std::wstring exeDir        = GetExeDir();
    std::wstring fixedWin7Path = exeDir + L"\\WebView2_Win7_Fixed109";
    std::wstring profilePath   = GetActiveProfileDir();
    if (_wcsicmp(g_profileName.c_str(), L"Default") != 0) {
        CreateDirectoryW(GetProfilesRootDir().c_str(), nullptr);
        CreateDirectoryW(profilePath.c_str(), nullptr);
    }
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
                LayoutWindow(hwnd);
                CreateNewTab(hwnd, g_startupUrl.empty() ? L"about:home" : g_startupUrl, true);
                return S_OK;
            }).Get());
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
        case WM_CREATE: {
            CH98_ForceWin98Decorations(hwnd);
            g_hFont = (HFONT)GetStockObject(DEFAULT_GUI_FONT);
            LOGFONTW lf = {};
            GetObjectW(g_hFont, sizeof(lf), &lf);
            lf.lfWeight = FW_BOLD;
            g_hBoldFont = CreateFontIndirectW(&lf);

            BuildMainMenuBar(hwnd);

            auto mkIconBtn = [&](const wchar_t* text, int id) -> HWND {
                HWND h = CreateWindowExW(0, L"BUTTON", text,
                    WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                    0, 0, 0, 0, hwnd, (HMENU)(INT_PTR)id, GetModuleHandleW(nullptr), nullptr);
                SendMessageW(h, WM_SETFONT, (WPARAM)g_hFont, TRUE);
                return h;
            };

            auto mkBtn = [&](const wchar_t* text, int id) -> HWND {
                HWND h = CreateWindowExW(0, L"BUTTON", text,
                    WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                    0, 0, 0, 0, hwnd, (HMENU)(INT_PTR)id, GetModuleHandleW(nullptr), nullptr);
                SendMessageW(h, WM_SETFONT, (WPARAM)g_hFont, TRUE);
                CH98_ForceWin98Decorations(h);
                return h;
            };

            /* Standard Win98 Graphical Icon Toolbar Buttons */
            g_hBack     = mkIconBtn(L"Back", IDC_BTN_BACK);
            g_hFwd      = mkIconBtn(L"Forward", IDC_BTN_FWD);
            g_hStop     = mkIconBtn(L"Stop", IDC_BTN_STOP);
            g_hReload   = mkIconBtn(L"Refresh", IDC_BTN_RELOAD);
            g_hHome     = mkIconBtn(L"Home", IDC_BTN_HOME);
            g_hFav      = mkIconBtn(L"Favorites", IDC_BTN_FAV);
            g_hProfiles = mkIconBtn(L"Profiles", IDC_BTN_PROFILES);
            g_hGpu      = mkIconBtn(g_gpuEnabled ? L"GPU:On" : L"GPU:Off", IDC_BTN_GPU);
            g_hTrimRam  = mkIconBtn(L"Trim RAM", IDC_BTN_TRIMRAM);
            g_hSuspend  = mkIconBtn(L"Sleep", IDC_BTN_SUSPEND);

            /* Address / CrummySearch Mode Dropdown & URL/Search Input */
            g_hAddrMode = CreateWindowExW(0, L"COMBOBOX", nullptr,
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | CBS_DROPDOWNLIST | WS_VSCROLL,
                0, 0, 104, 120, hwnd, (HMENU)IDC_COMBO_ADDR_MODE, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(g_hAddrMode, WM_SETFONT, (WPARAM)g_hFont, TRUE);
            SendMessageW(g_hAddrMode, CB_ADDSTRING, 0, (LPARAM)L"Address");
            SendMessageW(g_hAddrMode, CB_ADDSTRING, 0, (LPARAM)L"CrummySearch");
            SendMessageW(g_hAddrMode, CB_SETCURSEL, 0, 0);
            CH98_ForceWin98Decorations(g_hAddrMode);

            g_hUrl = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"about:home",
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL,
                0, 0, 0, 0, hwnd, (HMENU)IDC_EDIT_URL, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(g_hUrl, WM_SETFONT, (WPARAM)g_hFont, TRUE);
            CH98_ForceWin98Decorations(g_hUrl);

            g_hGo        = mkBtn(L"Go", IDC_BTN_GO);
            g_hAddLink   = mkBtn(L"+ Add", IDC_BTN_ADD_LINK);
            g_hEditLinks = mkBtn(L"Edit...", IDC_BTN_EDIT_LINKS);

            g_hLinksLbl = CreateWindowExW(0, L"STATIC", L"Links:",
                WS_CHILD | WS_VISIBLE | SS_LEFT,
                0, 0, 0, 0, hwnd, (HMENU)IDC_LBL_LINKS, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(g_hLinksLbl, WM_SETFONT, (WPARAM)g_hFont, TRUE);

            g_hStatus = CreateWindowExW(0, STATUSCLASSNAMEW, nullptr,
                WS_CHILD | WS_VISIBLE | SBARS_SIZEGRIP,
                0, 0, 0, 0, hwnd, (HMENU)IDC_STATUS, GetModuleHandleW(nullptr), nullptr);
            CH98_ForceWin98Decorations(g_hStatus);

            LoadLinksFromDisk();
            RebuildLinkButtons(hwnd);

            SetTimer(hwnd, IDT_RAM_POLL, 1000, nullptr);
            InitStrippedWebEngine(hwnd);
            return 0;
        }

        case WM_DRAWITEM: {
            const DRAWITEMSTRUCT* dis = (const DRAWITEMSTRUCT*)lp;
            if (dis && dis->CtlType == ODT_BUTTON) {
                DrawWin98OwnerButton(dis);
                return TRUE;
            }
            break;
        }

        case WM_LBUTTONDOWN: {
            POINT pt = { (short)LOWORD(lp), (short)HIWORD(lp) };
            if (pt.y >= g_tabBarY && pt.y <= g_tabBarY + TAB_BAR_H) {
                std::vector<TabVisualRect> rects;
                RECT plusRc;
                ComputeTabLayout(hwnd, rects, plusRc);

                if (PtInRect(&plusRc, pt)) {
                    CreateNewTab(hwnd, L"about:home", true);
                    return 0;
                }
                for (int i = 0; i < (int)rects.size(); ++i) {
                    if (PtInRect(&rects[i].closeRc, pt)) {
                        CloseTab(hwnd, i);
                        return 0;
                    }
                    if (PtInRect(&rects[i].tabRc, pt)) {
                        SwitchToTab(hwnd, i);
                        return 0;
                    }
                }
            }
            break;
        }

        case WM_MBUTTONDOWN: {
            POINT pt = { (short)LOWORD(lp), (short)HIWORD(lp) };
            if (pt.y >= g_tabBarY && pt.y <= g_tabBarY + TAB_BAR_H) {
                std::vector<TabVisualRect> rects;
                RECT plusRc;
                ComputeTabLayout(hwnd, rects, plusRc);
                for (int i = 0; i < (int)rects.size(); ++i) {
                    if (PtInRect(&rects[i].tabRc, pt)) {
                        CloseTab(hwnd, i);
                        return 0;
                    }
                }
            }
            break;
        }

        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC hdc = BeginPaint(hwnd, &ps);
            RECT rc;
            GetClientRect(hwnd, &rc);

            /* Top-right Win98 ants-and-cookie emblem */
            if (g_showStdBar && g_hAppIconSm && rc.right > 580) {
                RECT badge = { rc.right - 34, 4, rc.right - 4, 34 };
                DrawEdge(hdc, &badge, EDGE_SUNKEN, BF_RECT);
                DrawIconEx(hdc, rc.right - 27, 11, g_hAppIconSm, 16, 16, 0, nullptr, DI_NORMAL);
            }

            /* Classic Windows 98 Tab Bar */
            DrawWin98TabBar(hwnd, hdc);

            /* If the active tab is manually suspended, show a clean Win98 notice in the viewport */
            BrowserTab* act = GetActiveTab();
            if (act && act->isSuspended) {
                RECT vp = GetWebViewportRect(hwnd);
                FillRect(hdc, &vp, GetSysColorBrush(COLOR_3DFACE));
                RECT box = {
                    (vp.left + vp.right) / 2 - 210,
                    (vp.top + vp.bottom) / 2 - 42,
                    (vp.left + vp.right) / 2 + 210,
                    (vp.top + vp.bottom) / 2 + 42
                };
                DrawEdge(hdc, &box, EDGE_RAISED, BF_RECT);
                SetBkMode(hdc, TRANSPARENT);
                SetTextColor(hdc, RGB(0, 0, 128));
                HGDIOBJ of = SelectObject(hdc, g_hBoldFont);
                RECT t1 = { box.left + 12, box.top + 14, box.right - 12, box.top + 36 };
                DrawTextW(hdc, L"This tab is sleeping to save RAM.", -1, &t1, DT_CENTER | DT_SINGLELINE);
                SelectObject(hdc, g_hFont);
                SetTextColor(hdc, RGB(0, 0, 0));
                RECT t2 = { box.left + 12, box.top + 40, box.right - 12, box.bottom - 10 };
                DrawTextW(hdc, L"Click 'Wake' in the toolbar, click the tab again, or enter a URL to resume.",
                          -1, &t2, DT_CENTER | DT_WORDBREAK);
                SelectObject(hdc, of);
            }

            EndPaint(hwnd, &ps);
            return 0;
        }

        case WM_TIMER:
            if (wp == IDT_RAM_POLL) {
                CheckAutoSleepBackgroundTabs();
                UpdateStatusBar(nullptr);
                return 0;
            }
            break;

        case WM_SIZE:
            LayoutWindow(hwnd);
            if (wp == SIZE_MINIMIZED) {
                BrowserTab* act = GetActiveTab();
                if (act && !IsTabPlayingAudio(act)) {
                    SuspendTab(act, false);
                }
            } else if (wp == SIZE_RESTORED || wp == SIZE_MAXIMIZED) {
                BrowserTab* act = GetActiveTab();
                if (act && act->isSuspended) {
                    ResumeTab(act, true);
                }
            }
            return 0;

        case WM_INITMENUPOPUP:
            if ((HMENU)wp == g_hProfMenu) {
                RebuildProfilesMenu();
                return 0;
            }
            break;

        case WM_APP_CRUMMY_SEARCH_DONE: {
            CrummySearchJob* job = (CrummySearchJob*)lp;
            if (!job) return 0;
            BrowserTab* t = FindTabById(job->tabId);
            if (t && t->webview && t->searchSeq == job->searchSeq) {
                std::wstring html = CH98_BuildCrummySearchHtml(job->result);
                t->webview->NavigateToString(html.c_str());
                std::wstring qW = CH98_Utf8ToWide(job->result.queryUtf8);
                t->title = L"CrummySearch: " + qW;
                if (t == GetActiveTab()) {
                    SyncActiveTabChrome();
                    std::wstring engW = CH98_Utf8ToWide(CH98_CS_ENGINE_LABELS[job->result.engineIndex]);
                    wchar_t st[256];
                    swprintf(st, 256, L"CrummySearch (%ls): %d results (Page %d)",
                             engW.c_str(), job->result.itemCount, job->result.page);
                    UpdateStatusBar(st);
                }
                InvalidateTabBar(hwnd);
            }
            delete job;
            return 0;
        }

        case WM_COMMAND: {
            int id   = LOWORD(wp);
            int code = HIWORD(wp);
            BrowserTab* act = GetActiveTab();

            if (id == IDC_COMBO_ADDR_MODE && code == CBN_SELCHANGE) {
                int sel = (int)SendMessageW(g_hAddrMode, CB_GETCURSEL, 0, 0);
                g_addrMode = (sel == 1) ? 1 : 0;
                SetWindowTextW(g_hGo, (g_addrMode == 1) ? L"Search" : L"Go");
                if (g_addrMode == 1) {
                    if (act && act->url.rfind(L"crummysearch:", 0) == 0) {
                        SetWindowTextW(g_hUrl, act->url.substr(13).c_str());
                    }
                    UpdateStatusBar(L"CrummySearch mode: type a query and press Enter (direct WinINet multi-engine search)");
                } else {
                    if (act) SetWindowTextW(g_hUrl, act->url.c_str());
                    UpdateStatusBar(L"Address mode: type a URL and press Enter");
                }
                SetFocus(g_hUrl);
                SendMessageW(g_hUrl, EM_SETSEL, 0, -1);
                return 0;
            }

            /* Dynamic Links bar buttons */
            if (id >= IDC_LINK_BASE && id < IDC_LINK_BASE + (int)g_links.size()) {
                if (act) NavigateTab(act, g_links[id - IDC_LINK_BASE].url.c_str());
                return 0;
            }
            /* Dynamic Favorites menu items */
            if (id >= IDM_FAV_BASE && id < IDM_FAV_BASE + (int)g_links.size()) {
                if (act) NavigateTab(act, g_links[id - IDM_FAV_BASE].url.c_str());
                return 0;
            }
            /* Dynamic Profile switch items (zero-bloat: switches to 1 active profile in RAM) */
            if (id >= IDM_PROF_BASE && id < IDM_PROF_BASE + (int)g_profileNames.size()) {
                const std::wstring& target = g_profileNames[id - IDM_PROF_BASE];
                if (_wcsicmp(target.c_str(), g_profileName.c_str()) != 0) {
                    RelaunchApp(hwnd, g_gpuEnabled, target, true);
                }
                return 0;
            }
            /* Dynamic Profile open-in-new-window items */
            if (id >= IDM_PROF_WIN_BASE && id < IDM_PROF_WIN_BASE + (int)g_profileNames.size()) {
                const std::wstring& target = g_profileNames[id - IDM_PROF_WIN_BASE];
                RelaunchApp(hwnd, g_gpuEnabled, target, false);
                return 0;
            }

            switch (id) {
                /* Tabs & File Menu */
                case IDM_FILE_NEW_TAB:
                    CreateNewTab(hwnd, L"about:home", true);
                    return 0;
                case IDM_FILE_CLOSE_TAB:
                    if (g_activeTab >= 0) CloseTab(hwnd, g_activeTab);
                    return 0;
                case IDM_FILE_NEXT_TAB:
                    if (!g_tabs.empty()) {
                        SwitchToTab(hwnd, (g_activeTab + 1) % (int)g_tabs.size());
                    }
                    return 0;
                case IDM_FILE_PREV_TAB:
                    if (!g_tabs.empty()) {
                        SwitchToTab(hwnd, (g_activeTab - 1 + (int)g_tabs.size()) % (int)g_tabs.size());
                    }
                    return 0;
                case IDM_FILE_OPEN_LOC:
                    SetFocus(g_hUrl);
                    SendMessageW(g_hUrl, EM_SETSEL, 0, -1);
                    return 0;
                case IDM_FILE_NEW_WIN:
                    RelaunchApp(hwnd, g_gpuEnabled, g_profileName, false);
                    return 0;
                case IDM_FILE_PRINT:
                    if (act && act->webview) act->webview->ExecuteScript(L"window.print();", nullptr);
                    return 0;
                case IDM_FILE_EXIT:
                    DestroyWindow(hwnd);
                    return 0;

                /* Toolbar + View navigation */
                case IDC_BTN_BACK:
                case IDM_VIEW_BACK:
                    if (act && act->webview) act->webview->GoBack();
                    return 0;
                case IDC_BTN_FWD:
                case IDM_VIEW_FWD:
                    if (act && act->webview) act->webview->GoForward();
                    return 0;
                case IDC_BTN_STOP:
                case IDM_VIEW_STOP:
                    if (act && act->webview) act->webview->Stop();
                    return 0;
                case IDC_BTN_RELOAD:
                case IDM_VIEW_REFRESH:
                    if (act && act->webview) {
                        if (act->isSuspended) ResumeTab(act, true);
                        act->webview->Reload();
                    }
                    return 0;
                case IDC_BTN_HOME:
                case IDM_HELP_START:
                    if (act) {
                        if (act->isSuspended) ResumeTab(act, true);
                        ShowBuiltInStartPageForTab(act);
                    }
                    return 0;
                case IDC_BTN_FAV: {
                    RECT brc;
                    GetWindowRect(g_hFav, &brc);
                    TrackPopupMenu(g_hFavMenu, TPM_LEFTALIGN | TPM_TOPALIGN, brc.left, brc.bottom, 0, hwnd, nullptr);
                    return 0;
                }
                case IDC_BTN_PROFILES: {
                    RebuildProfilesMenu();
                    RECT brc;
                    GetWindowRect(g_hProfiles, &brc);
                    TrackPopupMenu(g_hProfMenu, TPM_LEFTALIGN | TPM_TOPALIGN, brc.left, brc.bottom, 0, hwnd, nullptr);
                    return 0;
                }
                case IDC_BTN_GO: {
                    wchar_t input[2048] = { 0 };
                    GetWindowTextW(g_hUrl, input, 2048);
                    std::wstring trimmed = TrimW(input);
                    if (act && !trimmed.empty()) {
                        if (g_addrMode == 1) {
                            StartCrummySearchForTab(act, trimmed, g_crummyEngine, 1);
                        } else {
                            NavigateTab(act, trimmed.c_str());
                        }
                    }
                    return 0;
                }

                /* Profiles Menu Actions */
                case IDM_PROF_NEW: {
                    std::wstring newName;
                    if (ShowNewProfileDialog(hwnd, newName)) {
                        CreateDirectoryW(GetProfilesRootDir().c_str(), nullptr);
                        CreateDirectoryW((GetProfilesRootDir() + L"\\" + newName).c_str(), nullptr);
                        RelaunchApp(hwnd, g_gpuEnabled, newName, true);
                    }
                    return 0;
                }
                case IDM_PROF_OPEN_DIR:
                    ShellExecuteW(hwnd, L"explore", GetActiveProfileDir().c_str(), nullptr, nullptr, SW_SHOWNORMAL);
                    return 0;
                case IDM_PROF_DEL_CUR:
                    DeleteCurrentProfileAndSwitchToDefault(hwnd);
                    return 0;

                /* Edit Menu */
                case IDM_EDIT_CUT:
                    if (GetFocus() == g_hUrl) SendMessageW(g_hUrl, WM_CUT, 0, 0);
                    else if (act && act->webview) act->webview->ExecuteScript(L"document.execCommand('cut');", nullptr);
                    return 0;
                case IDM_EDIT_COPY:
                    if (GetFocus() == g_hUrl) SendMessageW(g_hUrl, WM_COPY, 0, 0);
                    else if (act && act->webview) act->webview->ExecuteScript(L"document.execCommand('copy');", nullptr);
                    return 0;
                case IDM_EDIT_PASTE:
                    if (GetFocus() == g_hUrl) SendMessageW(g_hUrl, WM_PASTE, 0, 0);
                    else if (act && act->webview) act->webview->ExecuteScript(L"document.execCommand('paste');", nullptr);
                    return 0;
                case IDM_EDIT_SELECTALL:
                    if (GetFocus() == g_hUrl) SendMessageW(g_hUrl, EM_SETSEL, 0, -1);
                    else if (act && act->webview) act->webview->ExecuteScript(L"document.execCommand('selectAll');", nullptr);
                    return 0;

                /* View Menu */
                case IDM_VIEW_STDBAR:
                    g_showStdBar = !g_showStdBar;
                    UpdateMenuChecks();
                    LayoutWindow(hwnd);
                    return 0;
                case IDM_VIEW_LINKSBAR:
                    g_showLinksBar = !g_showLinksBar;
                    UpdateMenuChecks();
                    LayoutWindow(hwnd);
                    return 0;
                case IDM_VIEW_STATUSBAR:
                    g_showStatus = !g_showStatus;
                    UpdateMenuChecks();
                    LayoutWindow(hwnd);
                    return 0;
                case IDM_VIEW_BAREGUI: {
                    bool currentlyBare = (!g_showStdBar && !g_showLinksBar && !g_showStatus);
                    g_showStdBar   = currentlyBare;
                    g_showLinksBar = currentlyBare;
                    g_showStatus   = currentlyBare;
                    UpdateMenuChecks();
                    LayoutWindow(hwnd);
                    return 0;
                }
                case IDM_VIEW_ZOOMIN:
                    if (act && act->controller) {
                        act->zoomFactor = (act->zoomFactor < 2.5) ? (act->zoomFactor + 0.15) : 2.5;
                        act->controller->put_ZoomFactor(act->zoomFactor);
                    }
                    return 0;
                case IDM_VIEW_ZOOMOUT:
                    if (act && act->controller) {
                        act->zoomFactor = (act->zoomFactor > 0.5) ? (act->zoomFactor - 0.15) : 0.5;
                        act->controller->put_ZoomFactor(act->zoomFactor);
                    }
                    return 0;
                case IDM_VIEW_ZOOMRESET:
                    if (act && act->controller) {
                        act->zoomFactor = 1.0;
                        act->controller->put_ZoomFactor(act->zoomFactor);
                    }
                    return 0;
                case IDM_VIEW_SOURCE: {
                    wchar_t url[2048] = { 0 };
                    GetWindowTextW(g_hUrl, url, 2048);
                    std::wstring u = TrimW(url);
                    if (act && !u.empty() && u.rfind(L"about:", 0) != 0 && u.rfind(L"view-source:", 0) != 0) {
                        NavigateTab(act, (L"view-source:" + u).c_str());
                    }
                    return 0;
                }

                /* Favorites & Links Bar */
                case IDC_BTN_ADD_LINK:
                case IDM_FAV_ADD:
                    AddCurrentPageToLinks(hwnd);
                    return 0;
                case IDC_BTN_EDIT_LINKS:
                case IDM_FAV_EDIT_FILE:
                    SaveLinksToDisk();
                    ShellExecuteW(hwnd, L"open", L"notepad.exe", GetLinksIniPath().c_str(), nullptr, SW_SHOWNORMAL);
                    return 0;
                case IDM_FAV_RELOAD:
                    LoadLinksFromDisk();
                    RebuildLinkButtons(hwnd);
                    LayoutWindow(hwnd);
                    UpdateStatusBar(L"Reloaded links from links.ini");
                    return 0;

                /* Tools Menu */
                case IDC_BTN_GPU:
                case IDM_TOOLS_GPU:
                    RelaunchApp(hwnd, !g_gpuEnabled, g_profileName, true);
                    return 0;
                case IDC_BTN_TRIMRAM:
                case IDM_TOOLS_TRIMRAM:
                    TrimRamNow();
                    return 0;
                case IDC_BTN_SUSPEND:
                case IDM_TOOLS_SUSPEND:
                    if (act) {
                        if (act->isSuspended) {
                            ResumeTab(act, true);
                            UpdateStatusBar(L"Active tab resumed");
                        } else {
                            SuspendTab(act, true);
                        }
                    }
                    return 0;
                case IDM_TOOLS_AUTOSLEEP:
                    g_autoSleepTabs = !g_autoSleepTabs;
                    UpdateMenuChecks();
                    UpdateStatusBar(g_autoSleepTabs
                        ? L"Auto-Sleep Background Tabs enabled (10s idle)"
                        : L"Auto-Sleep Background Tabs disabled");
                    return 0;
                case IDM_TOOLS_SLEEPBG:
                    SleepAllBackgroundTabsNow();
                    return 0;
                case IDM_TOOLS_PREFS: {
                    std::wstring msgText =
                        L"Crummium 98 Preferences\n\n"
                        L"- Active Profile: " + g_profileName + L" (zero-bloat folder isolation)\n"
                        L"- Profile Data Folder:\n  " + GetActiveProfileDir() + L"\n"
                        L"- Hardware GPU Mode: " + std::wstring(g_gpuEnabled ? L"Enabled (--enable-gpu)" : L"Disabled (Low-RAM Software)") + L"\n"
                        L"- Auto-Sleep Background Tabs: " + std::wstring(g_autoSleepTabs ? L"Enabled (after 10s idle; audio tabs stay awake)" : L"Disabled") + L"\n"
                        L"- Renderer Process Cap: 2 processes (shared across all tabs)\n"
                        L"- V8 JS Heap Cap: 256 MB\n"
                        L"- Disk Cache Cap: 32 MB\n"
                        L"- Links / Favorites File:\n  " + GetLinksIniPath() + L"\n\n"
                        L"Shortcuts: Ctrl+T (New Tab), Ctrl+W (Close Tab), Ctrl+Tab (Next Tab), Middle-Click tab to close.";
                    MessageBoxW(hwnd, msgText.c_str(), L"Crummium 98 Preferences", MB_OK | MB_ICONINFORMATION);
                    return 0;
                }

                /* Help Menu */
                case IDM_HELP_WIN98SRV:
                    if (act) {
                        if (act->isSuspended) ResumeTab(act, true);
                        ShowWin98ServerGuideForTab(act);
                    }
                    return 0;
                case IDM_HELP_LICENSE:
                    MessageBoxW(hwnd,
                        L"GNU General Public License v3.0 (GPL-3.0-or-later)\n\n"
                        L"Crummium 98: The Crummiest Browser Ever Made!\n"
                        L"Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!\n\n"
                        L"This program is free software under GNU GPL v3.0.\n"
                        L"Full text: https://www.gnu.org/licenses/gpl-3.0.txt",
                        L"GNU GPL v3.0 License", MB_OK | MB_ICONINFORMATION);
                    return 0;
                case IDM_HELP_ABOUT:
                    MessageBoxW(hwnd,
                        L"Crummium 98: The Crummiest Browser Ever Made!\n\n"
                        L"Ultra-light pure Win32 tabbed browser for Windows 7 SP1 - Windows 11\n"
                        L"with authentic Windows 98 window decorations and auto-sleeping low-RAM tabs.\n\n"
                        L"License: GNU GPL v3.0 (GPL-3.0-or-later)\n"
                        L"Author: Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!",
                        L"About Crummium 98", MB_OK | MB_ICONINFORMATION);
                    return 0;
            }
            break;
        }

        case WM_DESTROY:
            KillTimer(hwnd, IDT_RAM_POLL);
            for (auto& t : g_tabs) {
                if (t && t->controller) t->controller->Close();
            }
            g_tabs.clear();
            if (g_hBoldFont) DeleteObject(g_hBoldFont);
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wp, lp);
}

int WINAPI wWinMain(HINSTANCE hInst, HINSTANCE, PWSTR lpCmdLine, int nCmdShow) {
    if (lpCmdLine && wcsstr(lpCmdLine, L"--enable-gpu") != nullptr) {
        g_gpuEnabled = true;
    }
    ParseCommandLineProfile(lpCmdLine);
    ParseCommandLineStartupUrl(lpCmdLine);
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);

    INITCOMMONCONTROLSEX icc = { sizeof(icc), ICC_BAR_CLASSES };
    InitCommonControlsEx(&icc);

    HICON hIconBig = (HICON)LoadImageW(hInst, MAKEINTRESOURCEW(IDI_APP_ICON), IMAGE_ICON, 32, 32, LR_DEFAULTCOLOR);
    g_hAppIconSm   = (HICON)LoadImageW(hInst, MAKEINTRESOURCEW(IDI_APP_ICON), IMAGE_ICON, 16, 16, LR_DEFAULTCOLOR);

    WNDCLASSEXW wc = { sizeof(wc) };
    wc.style         = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc   = WndProc;
    wc.hInstance     = hInst;
    wc.hIcon         = hIconBig;
    wc.hIconSm       = g_hAppIconSm;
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
        if (msg.message == WM_KEYDOWN) {
            bool ctrl  = (GetKeyState(VK_CONTROL) & 0x8000) != 0;
            bool shift = (GetKeyState(VK_SHIFT) & 0x8000) != 0;

            if (msg.wParam == VK_RETURN && GetFocus() == g_hUrl) {
                SendMessageW(g_hMain, WM_COMMAND, IDC_BTN_GO, 0);
                continue;
            }
            if (msg.wParam == VK_F5) {
                SendMessageW(g_hMain, WM_COMMAND, IDM_VIEW_REFRESH, 0);
                continue;
            }
            if (ctrl && msg.wParam == 'T') {
                SendMessageW(g_hMain, WM_COMMAND, IDM_FILE_NEW_TAB, 0);
                continue;
            }
            if (ctrl && msg.wParam == 'W') {
                SendMessageW(g_hMain, WM_COMMAND, IDM_FILE_CLOSE_TAB, 0);
                continue;
            }
            if (ctrl && msg.wParam == VK_TAB && !g_tabs.empty()) {
                int next = shift
                    ? (g_activeTab - 1 + (int)g_tabs.size()) % (int)g_tabs.size()
                    : (g_activeTab + 1) % (int)g_tabs.size();
                SwitchToTab(g_hMain, next);
                continue;
            }
            if (ctrl && msg.wParam == 'L') {
                SendMessageW(g_hMain, WM_COMMAND, IDM_FILE_OPEN_LOC, 0);
                continue;
            }
            if (ctrl && msg.wParam == 'P') {
                SendMessageW(g_hMain, WM_COMMAND, IDM_FILE_PRINT, 0);
                continue;
            }
        }
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    CoUninitialize();
    return 0;
}
