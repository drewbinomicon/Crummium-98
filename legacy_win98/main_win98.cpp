/*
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
