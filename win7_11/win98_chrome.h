/*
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
