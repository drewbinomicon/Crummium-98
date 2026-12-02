/*
 * Crummium 98: The Crummiest Browser Ever Made!
 * Ultra-Light Edition for Windows 7 SP1 through Windows 11
 * File: win7_11/crummium98_win7_11.cpp
 * License: GNU GPL v3.0 (GPL-3.0-or-later)
 * Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!
 *
 * Features:
 *   - Authentic Windows 98 Menu Bar (File, Edit, View, Favorites, Tools, Help)
 *   - Classic Windows 98 Graphical Icon Toolbar (Back, Forward, Stop, Refresh, Home, Favorites, GPU, Sleep)
 *   - Embedded 2-Ants & Cookie Crumbs App Icon (crummium98.ico) + Start Page Pixel-Art Graphic
 *   - Editable Links Bar under the Address Bar (persisted in links.ini)
 *   - Full modern web rendering (YouTube, Facebook, Fox News, etc.) via low-RAM WebView2
 *   - Live Hardware GPU toggle (--enable-gpu), Sleep RAM suspension, and OS RAM monitor
 *
 * Build: See build_win7_11.bat or CMakeLists.txt
 */

#define WIN32_LEAN_AND_MEAN
#define _CRT_SECURE_NO_WARNINGS
#include <windows.h>
#include <objbase.h>
#include <commctrl.h>
#include <shellapi.h>
#include <wrl.h>
#include <fstream>
#include <string>
#include <vector>
#include <stdio.h>
#include "WebView2.h"
#include "WebView2EnvironmentOptions.h"
#include "win98_chrome.h"

using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;

/* Embedded Win32 resource IDs (crummium98.rc) */
#define IDI_APP_ICON       101
#define IDR_ANTS_JPG       102

/* Toolbar & control IDs */
#define IDC_BTN_BACK       101
#define IDC_BTN_FWD        102
#define IDC_BTN_STOP       103
#define IDC_BTN_RELOAD     104
#define IDC_BTN_HOME       105
#define IDC_BTN_FAV        106
#define IDC_BTN_GPU        107
#define IDC_BTN_SUSPEND    108
#define IDC_LBL_ADDR       109
#define IDC_EDIT_URL       110
#define IDC_BTN_GO         111
#define IDC_STATUS         112
#define IDC_LBL_LINKS      113
#define IDC_BTN_ADD_LINK   114
#define IDC_BTN_EDIT_LINKS 115
#define IDC_LINK_BASE      1200

/* Classic Win98 Menu Bar Command IDs */
#define IDM_FILE_OPEN_LOC  2001
#define IDM_FILE_NEW_WIN   2002
#define IDM_FILE_PRINT     2003
#define IDM_FILE_EXIT      2004

#define IDM_EDIT_CUT       2101
#define IDM_EDIT_COPY      2102
#define IDM_EDIT_PASTE     2103
#define IDM_EDIT_SELECTALL 2104

#define IDM_VIEW_BACK      2201
#define IDM_VIEW_FWD       2202
#define IDM_VIEW_REFRESH   2203
#define IDM_VIEW_STOP      2204
#define IDM_VIEW_STDBAR    2205
#define IDM_VIEW_LINKSBAR  2206
#define IDM_VIEW_STATUSBAR 2207
#define IDM_VIEW_BAREGUI   2208
#define IDM_VIEW_ZOOMIN    2209
#define IDM_VIEW_ZOOMOUT   2210
#define IDM_VIEW_ZOOMRESET 2211
#define IDM_VIEW_SOURCE    2212

#define IDM_FAV_ADD        2301
#define IDM_FAV_EDIT_FILE  2302
#define IDM_FAV_RELOAD     2303
#define IDM_FAV_BASE       2400

#define IDM_TOOLS_GPU      2501
#define IDM_TOOLS_SUSPEND  2502
#define IDM_TOOLS_TRIMRAM  2503
#define IDM_TOOLS_PREFS    2504

#define IDM_HELP_START     2601
#define IDM_HELP_WIN98SRV  2602
#define IDM_HELP_LICENSE   2603
#define IDM_HELP_ABOUT     2604

#define IDT_RAM_POLL       301

struct LinkEntry {
    std::wstring label;
    std::wstring url;
};

static HWND  g_hMain      = nullptr;
static HWND  g_hBack      = nullptr;
static HWND  g_hFwd       = nullptr;
static HWND  g_hStop      = nullptr;
static HWND  g_hReload    = nullptr;
static HWND  g_hHome      = nullptr;
static HWND  g_hFav       = nullptr;
static HWND  g_hGpu       = nullptr;
static HWND  g_hSuspend   = nullptr;
static HWND  g_hAddrLbl   = nullptr;
static HWND  g_hUrl       = nullptr;
static HWND  g_hGo        = nullptr;
static HWND  g_hLinksLbl  = nullptr;
static HWND  g_hAddLink   = nullptr;
static HWND  g_hEditLinks = nullptr;
static HWND  g_hStatus    = nullptr;
static HFONT g_hFont      = nullptr;
static HMENU g_hMenu      = nullptr;
static HMENU g_hViewMenu  = nullptr;
static HMENU g_hFavMenu   = nullptr;
static HMENU g_hToolsMenu = nullptr;
static HICON g_hAppIconSm = nullptr;

static std::vector<LinkEntry> g_links;
static std::vector<HWND>      g_linkButtons;

static ComPtr<ICoreWebView2Environment> g_env;
static ComPtr<ICoreWebView2Controller>  g_controller;
static ComPtr<ICoreWebView2>            g_webview;
static UINT32 g_wv2RootPid   = 0;
static bool   g_isSuspended  = false;
static bool   g_gpuEnabled   = false;
static bool   g_showStdBar   = true;
static bool   g_showLinksBar = true;
static bool   g_showStatus   = true;
static double g_zoomFactor   = 1.0;

static const int STD_BAR_H = 38;
static const int ADDR_H    = 24;
static const int LINKS_H   = 22;
static const int STATUS_H  = 19;

static std::wstring GetExeDir() {
    wchar_t exeDir[MAX_PATH] = { 0 };
    GetModuleFileNameW(nullptr, exeDir, MAX_PATH);
    wchar_t* slash = wcsrchr(exeDir, L'\\');
    if (slash) *slash = L'\0';
    return std::wstring(exeDir);
}

static std::wstring GetLinksIniPath() {
    return GetExeDir() + L"\\links.ini";
}

static std::wstring TrimW(const std::wstring& s) {
    size_t a = s.find_first_not_of(L" \t\r\n");
    if (a == std::wstring::npos) return L"";
    size_t b = s.find_last_not_of(L" \t\r\n");
    return s.substr(a, b - a + 1);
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
        /* Classic green Win98 Back arrow */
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
        /* Classic green Win98 Forward arrow */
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
        /* Classic red Win98 Stop octagon with white X */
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
        /* Classic blue-green Refresh circle + arrowheads */
        HPEN pen = CreatePen(PS_SOLID, 2, RGB(0, 128, 128));
        HGDIOBJ op = SelectObject(hdc, pen);
        HGDIOBJ ob = SelectObject(hdc, GetStockObject(NULL_BRUSH));
        Ellipse(hdc, x + 2, y + 2, x + 14, y + 14);
        SelectObject(hdc, op); SelectObject(hdc, ob);
        DeleteObject(pen);
        fillRectColor(x + 10, y + 2, 5, 5, RGB(0, 160, 80));
        fillRectColor(x + 1,  y + 9, 5, 5, RGB(0, 160, 80));
    } else if (id == IDC_BTN_HOME) {
        /* Classic Win98 Home house: red roof + tan walls + blue door */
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
        /* Classic Win98 Gold Favorites Star */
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
    } else if (id == IDC_BTN_GPU) {
        /* Classic hardware GPU microchip icon (lights bright green when GPU is ON) */
        for (int p = 3; p <= 11; p += 3) {
            fillRectColor(x + p, y + 1, 2, 2, RGB(128, 128, 128));
            fillRectColor(x + p, y + 13, 2, 2, RGB(128, 128, 128));
            fillRectColor(x + 1, y + p, 2, 2, RGB(128, 128, 128));
            fillRectColor(x + 13, y + p, 2, 2, RGB(128, 128, 128));
        }
        fillRectColor(x + 3, y + 3, 10, 10, g_gpuEnabled ? RGB(0, 160, 48) : RGB(64, 72, 80));
        fillRectColor(x + 5, y + 5, 6, 6, g_gpuEnabled ? RGB(144, 255, 144) : RGB(192, 192, 160));
    } else if (id == IDC_BTN_SUSPEND) {
        /* Classic blue/gold crescent moon for RAM Suspend */
        HPEN pen = CreatePen(PS_SOLID, 1, RGB(0, 0, 128));
        HBRUSH br = CreateSolidBrush(g_isSuspended ? RGB(255, 224, 64) : RGB(64, 96, 200));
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
            { L"Win98 SE Server",   L"about:win98-server" }
        };
        SaveLinksToDisk();
    }
}

static void UpdateMenuChecks() {
    if (g_hViewMenu) {
        CheckMenuItem(g_hViewMenu, IDM_VIEW_STDBAR,    MF_BYCOMMAND | (g_showStdBar   ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hViewMenu, IDM_VIEW_LINKSBAR,  MF_BYCOMMAND | (g_showLinksBar ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hViewMenu, IDM_VIEW_STATUSBAR, MF_BYCOMMAND | (g_showStatus   ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hViewMenu, IDM_VIEW_BAREGUI,   MF_BYCOMMAND | ((!g_showStdBar && !g_showLinksBar && !g_showStatus) ? MF_CHECKED : MF_UNCHECKED));
    }
    if (g_hToolsMenu) {
        CheckMenuItem(g_hToolsMenu, IDM_TOOLS_GPU,     MF_BYCOMMAND | (g_gpuEnabled  ? MF_CHECKED : MF_UNCHECKED));
        CheckMenuItem(g_hToolsMenu, IDM_TOOLS_SUSPEND, MF_BYCOMMAND | (g_isSuspended ? MF_CHECKED : MF_UNCHECKED));
    }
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
    AppendMenuW(hFile, MF_STRING, IDM_FILE_OPEN_LOC, L"Open &Location...\tCtrl+L");
    AppendMenuW(hFile, MF_STRING, IDM_FILE_NEW_WIN,  L"&New Window");
    AppendMenuW(hFile, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(hFile, MF_STRING, IDM_FILE_PRINT,    L"&Print...\tCtrl+P");
    AppendMenuW(hFile, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(hFile, MF_STRING, IDM_FILE_EXIT,     L"E&xit\tAlt+F4");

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

    g_hFavMenu = CreatePopupMenu();

    g_hToolsMenu = CreatePopupMenu();
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_GPU,     L"&Enable Hardware GPU (Relaunch)");
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_SUSPEND, L"&Suspend Engine / Resume");
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_TRIMRAM, L"&Trim RAM Working Set Now");
    AppendMenuW(g_hToolsMenu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(g_hToolsMenu, MF_STRING, IDM_TOOLS_PREFS,   L"&Preferences...");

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
    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)g_hToolsMenu, L"&Tools");
    AppendMenuW(g_hMenu, MF_POPUP, (UINT_PTR)hHelp,        L"&Help");

    SetMenu(hwnd, g_hMenu);
    UpdateMenuChecks();
}

static void UpdateStatusBar(const wchar_t* msg) {
    if (!g_hStatus) return;
    if (msg) SendMessageW(g_hStatus, SB_SETTEXTW, 0, (LPARAM)msg);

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

    int y = 2;

    /* Row 1: Classic Windows 98 Standard Graphical Icon Buttons */
    HWND stdBtns[8] = { g_hBack, g_hFwd, g_hStop, g_hReload, g_hHome, g_hFav, g_hGpu, g_hSuspend };
    for (int i = 0; i < 8; ++i) {
        ShowWindow(stdBtns[i], g_showStdBar ? SW_SHOW : SW_HIDE);
    }
    if (g_showStdBar) {
        int x = 3;
        int widths[8] = { 48, 52, 46, 52, 48, 58, 54, 48 };
        for (int i = 0; i < 8; ++i) {
            MoveWindow(stdBtns[i], x, y, widths[i], 34, TRUE);
            x += widths[i] + 2;
            if (i == 4 || i == 5) x += 6; /* Visual separator gap */
        }
        y += STD_BAR_H;
    }

    /* Row 2: Address Bar */
    int ax = 4;
    MoveWindow(g_hAddrLbl, ax, y + 4, 48, 16, TRUE); ax += 50;
    int urlW = w - ax - 44;
    if (urlW < 80) urlW = 80;
    MoveWindow(g_hUrl, ax, y + 2, urlW, 20, TRUE); ax += urlW + 3;
    MoveWindow(g_hGo,  ax, y + 2, 38,   20, TRUE);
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

    /* Bottom Status Bar */
    ShowWindow(g_hStatus, g_showStatus ? SW_SHOW : SW_HIDE);
    int bottomOffset = 1;
    if (g_showStatus) {
        SendMessageW(g_hStatus, WM_SIZE, 0, 0);
        int leftPaneW = w - 440;
        if (leftPaneW < 120) leftPaneW = 120;
        int parts[2] = { leftPaneW, -1 };
        SendMessageW(g_hStatus, SB_SETPARTS, 2, (LPARAM)parts);
        bottomOffset = STATUS_H + 1;
    }

    if (g_controller) {
        RECT webRc = { 2, y + 1, w - 2, h - bottomOffset };
        if (webRc.bottom < webRc.top) webRc.bottom = webRc.top;
        g_controller->put_Bounds(webRc);
    }
    InvalidateRect(hwnd, nullptr, FALSE);
}

static void ShowBuiltInStartPage() {
    if (!g_webview) return;
    SetWindowTextW(g_hUrl, L"about:home");
    SetWindowTextW(g_hMain, L"Crummium 98: The Crummiest Browser Ever Made!");

    std::wstring imgUri = LoadEmbeddedAntsImgDataUri();
    std::wstring imgTag = imgUri.empty()
        ? L""
        : (L"<div class='hero'><img src='" + imgUri +
           L"' alt='Two ants crawling toward cookie crumbs and a half-eaten cookie' />"
           L"<div><b>Zero Bloat. Maximum Crumbs.</b><br>"
           L"Renders full modern YouTube, Facebook, Fox News, and the open web inside a ~1.8 MB Windows 98 shell.</div></div>");

    std::wstring html =
        L"<!doctype html><html><head><meta charset='utf-8'>"
        L"<title>Crummium 98: The Crummiest Browser Ever Made!</title>"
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
        L"<input id='q' type='text' placeholder='Type any website (e.g. foxnews.com, youtube.com, biblegateway.com)...' /> "
        L"<button type='submit'>Go</button></form>"
        L"<p style='margin:10px 0 0 0;font-size:13px;'>Quick Links: "
        L"<a href='https://www.youtube.com'>YouTube</a>"
        L"<a href='https://www.facebook.com'>Facebook</a>"
        L"<a href='https://www.biblegateway.com'>BibleGateway.com</a>"
        L"<a href='https://afr.net'>afr.net</a>"
        L"<a href='https://www.foxnews.com'>Fox News</a>"
        L"</p></div>"
        L"<p style='font-size:13px;'>Tip: Click <b>+ Add</b> or <b>Edit...</b> on the Links bar (or <b>Favorites -&gt; Edit Links</b>) to customize your bookmarks. Use <b>Help -&gt; Win98 SE Companion Server Guide</b> for setting up a separate modern PC to serve Windows 98 SE.</p>"
        L"<div class='foot'>Licensed under <b>GNU GPL v3.0 (GPL-3.0-or-later)</b> &mdash; Copyright (C) 2026 Andrew D. Harris &lt;andrew2325@gmail.com&gt; with the help of Gemini!</div>"
        L"</body></html>";

    g_webview->NavigateToString(html.c_str());
    UpdateStatusBar(L"Ready");
}

static void ShowWin98ServerGuidePage() {
    if (!g_webview) return;
    SetWindowTextW(g_hUrl, L"about:win98-server");
    SetWindowTextW(g_hMain, L"Win98 SE Companion Server Setup - Crummium 98");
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
    g_webview->NavigateToString(html);
    UpdateStatusBar(L"Viewing Win98 SE Companion Server Guide");
}

static void NavigateTo(const wchar_t* rawUrl) {
    if (!g_webview || !rawUrl || !rawUrl[0]) return;
    std::wstring url = TrimW(rawUrl);
    if (url.empty()) return;

    if (url == L"about:home") {
        ShowBuiltInStartPage();
        return;
    }
    if (url == L"about:win98-server") {
        ShowWin98ServerGuidePage();
        return;
    }
    if (url.find(L"://") == std::wstring::npos && url.rfind(L"about:", 0) != 0 && url.rfind(L"view-source:", 0) != 0) {
        url = L"https://" + url;
    }
    if (g_isSuspended) {
        ComPtr<ICoreWebView2_3> wv3;
        if (SUCCEEDED(g_webview.As(&wv3))) {
            wv3->Resume();
            g_isSuspended = false;
            UpdateMenuChecks();
            InvalidateRect(g_hSuspend, nullptr, TRUE);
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
                    UpdateMenuChecks();
                    if (g_hSuspend) InvalidateRect(g_hSuspend, nullptr, TRUE);
                    UpdateStatusBar(L"Engine suspended - process tree trimmed");
                }
                return S_OK;
            }).Get());
    } else if (!suspend && g_isSuspended) {
        wv3->Resume();
        g_isSuspended = false;
        UpdateMenuChecks();
        if (g_hSuspend) InvalidateRect(g_hSuspend, nullptr, TRUE);
        UpdateStatusBar(L"Engine resumed");
    }
}

static void RelaunchWithGpu(HWND hwnd, bool enableGpu, bool closeCurrent) {
    wchar_t exePath[MAX_PATH] = { 0 };
    GetModuleFileNameW(nullptr, exePath, MAX_PATH);
    std::wstring cmd = std::wstring(L"\"") + exePath + L"\"" + (enableGpu ? L" --enable-gpu" : L"");
    STARTUPINFOW si = { sizeof(si) };
    PROCESS_INFORMATION pi = {};
    if (CreateProcessW(nullptr, &cmd[0], nullptr, nullptr, FALSE, 0, nullptr, nullptr, &si, &pi)) {
        CloseHandle(pi.hThread);
        CloseHandle(pi.hProcess);
        if (closeCurrent) DestroyWindow(hwnd);
    }
}

static void AddCurrentPageToLinks(HWND hwnd) {
    wchar_t urlBuf[2048] = { 0 };
    GetWindowTextW(g_hUrl, urlBuf, 2048);
    std::wstring url = TrimW(urlBuf);
    if (url.empty()) return;

    std::wstring title = url;
    if (g_webview) {
        LPWSTR docTitle = nullptr;
        if (SUCCEEDED(g_webview->get_DocumentTitle(&docTitle)) && docTitle) {
            std::wstring dt = TrimW(docTitle);
            if (!dt.empty()) title = dt;
            CoTaskMemFree(docTitle);
        }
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
    std::wstring profilePath   = exeDir + L"\\profile";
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
                            g_webview->get_BrowserProcessId(&g_wv2RootPid);

                            ComPtr<ICoreWebView2Settings> st;
                            if (SUCCEEDED(g_webview->get_Settings(&st))) {
                                st->put_IsStatusBarEnabled(FALSE);
                                st->put_AreDefaultContextMenusEnabled(TRUE);
                                st->put_AreDevToolsEnabled(FALSE);
                                st->put_IsBuiltInErrorPageEnabled(TRUE);
                            }

                            EventRegistrationToken tok;
                            g_webview->add_NavigationStarting(
                                Callback<ICoreWebView2NavigationStartingEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* args) -> HRESULT {
                                        LPWSTR uri = nullptr;
                                        if (SUCCEEDED(args->get_Uri(&uri)) && uri) {
                                            std::wstring u(uri);
                                            if (u.rfind(L"data:", 0) != 0 && u != L"about:blank") {
                                                SetWindowTextW(g_hUrl, uri);
                                            }
                                            CoTaskMemFree(uri);
                                        }
                                        UpdateStatusBar(L"Opening page...");
                                        return S_OK;
                                    }).Get(), &tok);

                            g_webview->add_NavigationCompleted(
                                Callback<ICoreWebView2NavigationCompletedEventHandler>(
                                    [](ICoreWebView2* wv, ICoreWebView2NavigationCompletedEventArgs*) -> HRESULT {
                                        LPWSTR title = nullptr;
                                        if (SUCCEEDED(wv->get_DocumentTitle(&title)) && title && title[0]) {
                                            std::wstring t(title);
                                            if (t.find(L"Crummium 98") == std::wstring::npos) {
                                                t += L" - Crummium 98";
                                            }
                                            SetWindowTextW(g_hMain, t.c_str());
                                            CoTaskMemFree(title);
                                        }
                                        UpdateStatusBar(L"Done");
                                        return S_OK;
                                    }).Get(), &tok);

                            LayoutWindow(hwnd);
                            ShowBuiltInStartPage();
                            return S_OK;
                        }).Get());
            }).Get());
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
        case WM_CREATE: {
            CH98_ForceWin98Decorations(hwnd);
            g_hFont = (HFONT)GetStockObject(DEFAULT_GUI_FONT);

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
            g_hBack    = mkIconBtn(L"Back", IDC_BTN_BACK);
            g_hFwd     = mkIconBtn(L"Forward", IDC_BTN_FWD);
            g_hStop    = mkIconBtn(L"Stop", IDC_BTN_STOP);
            g_hReload  = mkIconBtn(L"Refresh", IDC_BTN_RELOAD);
            g_hHome    = mkIconBtn(L"Home", IDC_BTN_HOME);
            g_hFav     = mkIconBtn(L"Favorites", IDC_BTN_FAV);
            g_hGpu     = mkIconBtn(g_gpuEnabled ? L"GPU:On" : L"GPU:Off", IDC_BTN_GPU);
            g_hSuspend = mkIconBtn(L"Sleep", IDC_BTN_SUSPEND);

            /* Address & Links Bar Controls */
            g_hAddrLbl = CreateWindowExW(0, L"STATIC", L"Address:",
                WS_CHILD | WS_VISIBLE | SS_LEFT,
                0, 0, 0, 0, hwnd, (HMENU)IDC_LBL_ADDR, GetModuleHandleW(nullptr), nullptr);
            SendMessageW(g_hAddrLbl, WM_SETFONT, (WPARAM)g_hFont, TRUE);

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

        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC hdc = BeginPaint(hwnd, &ps);
            RECT rc;
            GetClientRect(hwnd, &rc);
            /* Draw classic Win98 ants-and-cookie emblem in the top-right corner of the icon toolbar */
            if (g_showStdBar && g_hAppIconSm && rc.right > 460) {
                RECT badge = { rc.right - 34, 4, rc.right - 4, 34 };
                DrawEdge(hdc, &badge, EDGE_SUNKEN, BF_RECT);
                DrawIconEx(hdc, rc.right - 27, 11, g_hAppIconSm, 16, 16, 0, nullptr, DI_NORMAL);
            }
            EndPaint(hwnd, &ps);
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
                SuspendOrResumeEngine(true);
            } else if (wp == SIZE_RESTORED || wp == SIZE_MAXIMIZED) {
                SuspendOrResumeEngine(false);
            }
            return 0;

        case WM_COMMAND: {
            int id = LOWORD(wp);

            /* Dynamic Links bar buttons */
            if (id >= IDC_LINK_BASE && id < IDC_LINK_BASE + (int)g_links.size()) {
                NavigateTo(g_links[id - IDC_LINK_BASE].url.c_str());
                return 0;
            }
            /* Dynamic Favorites menu items */
            if (id >= IDM_FAV_BASE && id < IDM_FAV_BASE + (int)g_links.size()) {
                NavigateTo(g_links[id - IDM_FAV_BASE].url.c_str());
                return 0;
            }

            switch (id) {
                /* Toolbar + View navigation */
                case IDC_BTN_BACK:
                case IDM_VIEW_BACK:
                    if (g_webview) g_webview->GoBack();
                    return 0;
                case IDC_BTN_FWD:
                case IDM_VIEW_FWD:
                    if (g_webview) g_webview->GoForward();
                    return 0;
                case IDC_BTN_STOP:
                case IDM_VIEW_STOP:
                    if (g_webview) g_webview->Stop();
                    return 0;
                case IDC_BTN_RELOAD:
                case IDM_VIEW_REFRESH:
                    if (g_webview) g_webview->Reload();
                    return 0;
                case IDC_BTN_HOME:
                case IDM_HELP_START:
                    ShowBuiltInStartPage();
                    return 0;
                case IDC_BTN_FAV: {
                    /* Pop up the classic Win98 Favorites menu right below the Favorites icon button */
                    RECT brc;
                    GetWindowRect(g_hFav, &brc);
                    TrackPopupMenu(g_hFavMenu, TPM_LEFTALIGN | TPM_TOPALIGN, brc.left, brc.bottom, 0, hwnd, nullptr);
                    return 0;
                }
                case IDC_BTN_GO: {
                    wchar_t url[2048] = { 0 };
                    GetWindowTextW(g_hUrl, url, 2048);
                    NavigateTo(url);
                    return 0;
                }

                /* File Menu */
                case IDM_FILE_OPEN_LOC:
                    SetFocus(g_hUrl);
                    SendMessageW(g_hUrl, EM_SETSEL, 0, -1);
                    return 0;
                case IDM_FILE_NEW_WIN:
                    RelaunchWithGpu(hwnd, g_gpuEnabled, false);
                    return 0;
                case IDM_FILE_PRINT:
                    if (g_webview) g_webview->ExecuteScript(L"window.print();", nullptr);
                    return 0;
                case IDM_FILE_EXIT:
                    DestroyWindow(hwnd);
                    return 0;

                /* Edit Menu */
                case IDM_EDIT_CUT:
                    if (GetFocus() == g_hUrl) SendMessageW(g_hUrl, WM_CUT, 0, 0);
                    else if (g_webview) g_webview->ExecuteScript(L"document.execCommand('cut');", nullptr);
                    return 0;
                case IDM_EDIT_COPY:
                    if (GetFocus() == g_hUrl) SendMessageW(g_hUrl, WM_COPY, 0, 0);
                    else if (g_webview) g_webview->ExecuteScript(L"document.execCommand('copy');", nullptr);
                    return 0;
                case IDM_EDIT_PASTE:
                    if (GetFocus() == g_hUrl) SendMessageW(g_hUrl, WM_PASTE, 0, 0);
                    else if (g_webview) g_webview->ExecuteScript(L"document.execCommand('paste');", nullptr);
                    return 0;
                case IDM_EDIT_SELECTALL:
                    if (GetFocus() == g_hUrl) SendMessageW(g_hUrl, EM_SETSEL, 0, -1);
                    else if (g_webview) g_webview->ExecuteScript(L"document.execCommand('selectAll');", nullptr);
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
                    if (g_controller) {
                        g_zoomFactor = (g_zoomFactor < 2.5) ? (g_zoomFactor + 0.15) : 2.5;
                        g_controller->put_ZoomFactor(g_zoomFactor);
                    }
                    return 0;
                case IDM_VIEW_ZOOMOUT:
                    if (g_controller) {
                        g_zoomFactor = (g_zoomFactor > 0.5) ? (g_zoomFactor - 0.15) : 0.5;
                        g_controller->put_ZoomFactor(g_zoomFactor);
                    }
                    return 0;
                case IDM_VIEW_ZOOMRESET:
                    if (g_controller) {
                        g_zoomFactor = 1.0;
                        g_controller->put_ZoomFactor(g_zoomFactor);
                    }
                    return 0;
                case IDM_VIEW_SOURCE: {
                    wchar_t url[2048] = { 0 };
                    GetWindowTextW(g_hUrl, url, 2048);
                    std::wstring u = TrimW(url);
                    if (!u.empty() && u.rfind(L"about:", 0) != 0 && u.rfind(L"view-source:", 0) != 0) {
                        NavigateTo((L"view-source:" + u).c_str());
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
                    RelaunchWithGpu(hwnd, !g_gpuEnabled, true);
                    return 0;
                case IDC_BTN_SUSPEND:
                case IDM_TOOLS_SUSPEND:
                    SuspendOrResumeEngine(!g_isSuspended);
                    return 0;
                case IDM_TOOLS_TRIMRAM:
                    CH98_TrimWorkingSetTree(g_wv2RootPid);
                    UpdateStatusBar(L"Process working sets trimmed");
                    return 0;
                case IDM_TOOLS_PREFS: {
                    std::wstring msgText =
                        L"Crummium 98 Preferences\n\n"
                        L"- Hardware GPU Mode: " + std::wstring(g_gpuEnabled ? L"Enabled (--enable-gpu)" : L"Disabled (Low-RAM Software)") + L"\n"
                        L"- Renderer Process Cap: 2 processes\n"
                        L"- V8 JS Heap Cap: 256 MB\n"
                        L"- Disk Cache Cap: 32 MB\n"
                        L"- Links / Favorites File:\n  " + GetLinksIniPath() + L"\n\n"
                        L"Use Tools -> Enable Hardware GPU to toggle GPU mode, or Favorites -> Edit Links to customize your links bar.";
                    MessageBoxW(hwnd, msgText.c_str(), L"Crummium 98 Preferences", MB_OK | MB_ICONINFORMATION);
                    return 0;
                }

                /* Help Menu */
                case IDM_HELP_WIN98SRV:
                    ShowWin98ServerGuidePage();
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
                        L"Ultra-light pure Win32 browser for Windows 7 SP1 - Windows 11\n"
                        L"with authentic Windows 98 window decorations and low-RAM WebView2.\n\n"
                        L"License: GNU GPL v3.0 (GPL-3.0-or-later)\n"
                        L"Author: Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!",
                        L"About Crummium 98", MB_OK | MB_ICONINFORMATION);
                    return 0;
            }
            break;
        }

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
            if (msg.wParam == VK_RETURN && GetFocus() == g_hUrl) {
                SendMessageW(g_hMain, WM_COMMAND, IDC_BTN_GO, 0);
                continue;
            }
            if (msg.wParam == VK_F5) {
                SendMessageW(g_hMain, WM_COMMAND, IDM_VIEW_REFRESH, 0);
                continue;
            }
            if ((GetKeyState(VK_CONTROL) & 0x8000) && msg.wParam == 'L') {
                SendMessageW(g_hMain, WM_COMMAND, IDM_FILE_OPEN_LOC, 0);
                continue;
            }
            if ((GetKeyState(VK_CONTROL) & 0x8000) && msg.wParam == 'P') {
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
