/*
 * crummysearch.c — Crummy Search (100% Standalone Pure Win32 API for Windows 95-11)
 * Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with Gemini.
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * This program is free software: you can redistribute it and/or modify it under
 * the terms of the GNU General Public License as published by the Free Software
 * Foundation, either version 3 of the License, or (at your option) any later version.
 *
 * 100% STANDALONE — zero browser, zero headless engine, ZERO backend server needed!
 * Queries Bing RSS, Google News RSS, DuckDuckGo API, Wikipedia API, Internet Archive,
 * GitHub API, and Hacker News API directly over WinINet HTTPS into a fixed ~4 KB
 * textbox-grid WC_LISTVIEW with "< Prev 10", "Next 10 >", live GlobalMemoryStatus()
 * RAM monitor, cookie-crumbs icon, and auto-detecting Crummium 98 launcher on double-click.
 *
 * Build with Visual Studio Community (via compile.bat):
 *   rc /nologo /I . /fo crummysearch.res crummysearch.rc
 *   cl /nologo /O2 /MT /W3 /D_CRT_SECURE_NO_WARNINGS crummysearch.c crummysearch.res comctl32.lib wininet.lib shell32.lib user32.lib gdi32.lib /Fe:crummysearch.exe /link /SUBSYSTEM:WINDOWS
 */

#ifndef _CRT_SECURE_NO_WARNINGS
#define _CRT_SECURE_NO_WARNINGS
#endif
#define WIN32_LEAN_AND_MEAN
#if !defined(_MSC_VER) || _MSC_VER < 1900
#define _WIN32_WINDOWS 0x0400
#endif
#include <windows.h>
#include <commctrl.h>
#include <wininet.h>
#include <shellapi.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef _MSC_VER
#pragma comment(lib, "comctl32.lib")
#pragma comment(lib, "wininet.lib")
#pragma comment(lib, "shell32.lib")
#pragma comment(lib, "user32.lib")
#pragma comment(lib, "gdi32.lib")
#endif

#define IDI_CRUMBS       101
#define IDC_ENGINE_COMBO 100
#define IDC_QUERY_EDIT   101
#define IDC_SEARCH_BTN   102
#define IDC_RESULTS_LIST 103
#define IDC_PREV_BTN     104
#define IDC_NEXT_BTN     105
#define IDC_STATUS_BAR   106

#define MAX_RESULTS      10
#define MAX_TITLE        96
#define MAX_URL          240
#define MAX_SNIPPET      160
#define MAX_SOURCE       24
#define ENGINE_COUNT     8
#define HTTP_BUF_SIZE    131072

static const char* ENGINE_LABELS[ENGINE_COUNT] = {
    "All Engines (Meta)",
    "Bing",
    "Google (News & Web)",
    "DuckDuckGo",
    "Wikipedia",
    "Internet Archive",
    "GitHub Repositories",
    "Hacker News"
};

/* Fixed ~5.2 KB static textbox-grid buffer (zero malloc, ideal for low-RAM systems) */
typedef struct {
    int  rank;
    char source[MAX_SOURCE];
    char title[MAX_TITLE];
    char url[MAX_URL];
    char snippet[MAX_SNIPPET];
} SearchItem;

static HWND g_hEngine, g_hEdit, g_hList, g_hPrevBtn, g_hNextBtn, g_hStatus;
static SearchItem g_items[MAX_RESULTS];
static char g_httpBuf[HTTP_BUF_SIZE];
static int g_itemCount = 0;
static int g_currentPage = 1;
static int g_engineIndex = 0;
static char g_lastQuery[256] = "";

/* Configurable Crummium 98 path (also auto-detected in current dir & Program Files) */
static char g_crummiumExe[MAX_PATH] = "C:\\Program Files\\Crummium 98\\crummium98.exe";

static void UpdateRamPane(void) {
    MEMORYSTATUS ms;
    char ramBuf[96];
    ms.dwLength = sizeof(ms);
    GlobalMemoryStatus(&ms);
    _snprintf(ramBuf, sizeof(ramBuf), "Grid: %.1f KB | RAM: %lu%% (%lu/%lu MB)",
        (double)sizeof(g_items) / 1024.0,
        (unsigned long)ms.dwMemoryLoad,
        (unsigned long)((ms.dwTotalPhys - ms.dwAvailPhys) / (1024 * 1024)),
        (unsigned long)(ms.dwTotalPhys / (1024 * 1024)));
    ramBuf[sizeof(ramBuf) - 1] = '\0';
    SendMessageA(g_hStatus, SB_SETTEXTA, 1, (LPARAM)ramBuf);
}

static void SetStatusText(const char* text) {
    SendMessageA(g_hStatus, SB_SETTEXTA, 0, (LPARAM)text);
    UpdateRamPane();
}

static void UrlEncode(const char* src, char* dst, size_t dstSize) {
    static const char hex[] = "0123456789ABCDEF";
    size_t j = 0;
    while (*src && j + 4 < dstSize) {
        unsigned char c = (unsigned char)*src++;
        if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') ||
            (c >= '0' && c <= '9') || c == '-' || c == '_' || c == '.') {
            dst[j++] = (char)c;
        } else if (c == ' ') {
            dst[j++] = '+';
        } else {
            dst[j++] = '%';
            dst[j++] = hex[(c >> 4) & 0x0F];
            dst[j++] = hex[c & 0x0F];
        }
    }
    dst[j] = '\0';
}

/* Strip HTML tags, CDATA wrappers, and decode common XML/HTML entities in-place */
static void CleanTextInPlace(char* s) {
    char* r = s;
    char* w = s;
    int inTag = 0;
    int lastSpace = 1;

    while (*r) {
        if (strncmp(r, "<![CDATA[", 9) == 0) {
            r += 9;
            continue;
        }
        if (strncmp(r, "]]>", 3) == 0) {
            r += 3;
            continue;
        }
        if (*r == '<') {
            inTag = 1;
            r++;
            continue;
        }
        if (*r == '>') {
            inTag = 0;
            r++;
            if (!lastSpace) {
                *w++ = ' ';
                lastSpace = 1;
            }
            continue;
        }
        if (inTag) {
            r++;
            continue;
        }
        if (*r == '&') {
            if (strncmp(r, "&amp;", 5) == 0) { *w++ = '&'; r += 5; lastSpace = 0; continue; }
            if (strncmp(r, "&lt;", 4) == 0) { *w++ = '<'; r += 4; lastSpace = 0; continue; }
            if (strncmp(r, "&gt;", 4) == 0) { *w++ = '>'; r += 4; lastSpace = 0; continue; }
            if (strncmp(r, "&quot;", 6) == 0) { *w++ = '"'; r += 6; lastSpace = 0; continue; }
            if (strncmp(r, "&apos;", 6) == 0) { *w++ = '\''; r += 6; lastSpace = 0; continue; }
            if (strncmp(r, "&#39;", 5) == 0) { *w++ = '\''; r += 5; lastSpace = 0; continue; }
            if (strncmp(r, "&nbsp;", 6) == 0) {
                if (!lastSpace) { *w++ = ' '; lastSpace = 1; }
                r += 6;
                continue;
            }
        }
        if (*r == '\r' || *r == '\n' || *r == '\t' || *r == ' ') {
            if (!lastSpace) {
                *w++ = ' ';
                lastSpace = 1;
            }
            r++;
        } else {
            *w++ = *r++;
            lastSpace = 0;
        }
    }
    while (w > s && *(w - 1) == ' ') w--;
    *w = '\0';
}

static int UrlAlreadyAdded(const char* url) {
    int i;
    for (i = 0; i < g_itemCount; i++) {
        if (_stricmp(g_items[i].url, url) == 0) return 1;
    }
    return 0;
}

static void AddSearchItem(const char* source, const char* title, const char* url, const char* snippet) {
    SearchItem* it;
    if (g_itemCount >= MAX_RESULTS) return;
    if (!title || !title[0] || !url || !url[0]) return;
    if (strncmp(url, "http://", 7) != 0 && strncmp(url, "https://", 8) != 0) return;
    if (UrlAlreadyAdded(url)) return;

    it = &g_items[g_itemCount];
    ZeroMemory(it, sizeof(*it));
    it->rank = (g_currentPage - 1) * 10 + g_itemCount + 1;

    strncpy(it->source, source ? source : "Web", sizeof(it->source) - 1);
    strncpy(it->title, title, sizeof(it->title) - 1);
    strncpy(it->url, url, sizeof(it->url) - 1);
    strncpy(it->snippet, (snippet && snippet[0]) ? snippet : url, sizeof(it->snippet) - 1);

    CleanTextInPlace(it->title);
    CleanTextInPlace(it->snippet);
    if (!it->title[0]) return;

    g_itemCount++;
}

/* Direct WinINet HTTPS GET (zero browser, zero headless browser, zero backend proxy) */
static int HttpGetDirect(const char* host, const char* path, char* outBuf, size_t outBufSize) {
    HINTERNET hNet, hConn, hReq;
    DWORD bytesRead = 0;
    DWORD totalRead = 0;
    DWORD statusCode = 0;
    DWORD statusLen = sizeof(statusCode);
    const char* headers = "Accept: application/json, application/rss+xml, text/xml, text/html, */*\r\nAccept-Language: en-US,en;q=0.9\r\n";

    outBuf[0] = '\0';
    hNet = InternetOpenA(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) CrummySearch/1.0 (Win32; DirectHTTP; GPL-3.0)",
        INTERNET_OPEN_TYPE_PRECONFIG, NULL, NULL, 0);
    if (!hNet) return 0;

    {
        DWORD timeoutMs = 8000;
        InternetSetOptionA(hNet, INTERNET_OPTION_CONNECT_TIMEOUT, &timeoutMs, sizeof(timeoutMs));
        InternetSetOptionA(hNet, INTERNET_OPTION_RECEIVE_TIMEOUT, &timeoutMs, sizeof(timeoutMs));
    }

    hConn = InternetConnectA(hNet, host, INTERNET_DEFAULT_HTTPS_PORT,
                             NULL, NULL, INTERNET_SERVICE_HTTP, 0, 0);
    if (!hConn) {
        InternetCloseHandle(hNet);
        return 0;
    }

    hReq = HttpOpenRequestA(hConn, "GET", path, NULL, NULL, NULL,
                            INTERNET_FLAG_SECURE | INTERNET_FLAG_RELOAD | INTERNET_FLAG_NO_CACHE_WRITE, 0);
    if (!hReq) {
        InternetCloseHandle(hConn);
        InternetCloseHandle(hNet);
        return 0;
    }

    if (HttpSendRequestA(hReq, headers, (DWORD)strlen(headers), NULL, 0)) {
        HttpQueryInfoA(hReq, HTTP_QUERY_STATUS_CODE | HTTP_QUERY_FLAG_NUMBER,
                       &statusCode, &statusLen, NULL);
        if (statusCode >= 200 && statusCode < 400) {
            while (totalRead + 1 < outBufSize &&
                   InternetReadFile(hReq, outBuf + totalRead,
                                    (DWORD)(outBufSize - 1 - totalRead), &bytesRead) &&
                   bytesRead > 0) {
                totalRead += bytesRead;
            }
            outBuf[totalRead] = '\0';
        }
    }

    InternetCloseHandle(hReq);
    InternetCloseHandle(hConn);
    InternetCloseHandle(hNet);
    return (int)totalRead;
}

/* Extract XML tag text between <tag> and </tag> inside [start, end) */
static int ExtractXmlTag(const char* start, const char* end, const char* openTag, const char* closeTag, char* out, size_t outSize) {
    const char* p = strstr(start, openTag);
    const char* q;
    size_t len;
    if (!p || p >= end) { out[0] = '\0'; return 0; }
    p += strlen(openTag);
    q = strstr(p, closeTag);
    if (!q || q > end) { out[0] = '\0'; return 0; }
    len = (size_t)(q - p);
    if (len >= outSize) len = outSize - 1;
    memcpy(out, p, len);
    out[len] = '\0';
    return 1;
}

/* Parse standard RSS 2.0 XML (<item><title>...</title><link>...</link><description>...</description></item>) */
static int ParseRssXml(const char* xml, int skipItems, int maxAdd, const char* sourceLabel) {
    const char* cur = xml;
    int seen = 0;
    int added = 0;

    while (added < maxAdd && g_itemCount < MAX_RESULTS) {
        const char* itemStart = strstr(cur, "<item>");
        const char* itemEnd;
        char title[MAX_TITLE];
        char link[MAX_URL];
        char desc[MAX_SNIPPET];

        if (!itemStart) break;
        itemEnd = strstr(itemStart, "</item>");
        if (!itemEnd) break;
        cur = itemEnd + 7;

        if (seen < skipItems) {
            seen++;
            continue;
        }
        seen++;

        ExtractXmlTag(itemStart, itemEnd, "<title>", "</title>", title, sizeof(title));
        ExtractXmlTag(itemStart, itemEnd, "<link>", "</link>", link, sizeof(link));
        ExtractXmlTag(itemStart, itemEnd, "<description>", "</description>", desc, sizeof(desc));

        CleanTextInPlace(link);
        if (title[0] && link[0]) {
            int before = g_itemCount;
            AddSearchItem(sourceLabel, title, link, desc[0] ? desc : sourceLabel);
            if (g_itemCount > before) added++;
        }
    }
    return added;
}

/* Minimal JSON string field extractor (skips non-string values like objects/arrays/null) */
static const char* ExtractJsonField(const char* src, const char* limit, const char* key, char* out, size_t outSize) {
    char pattern[64];
    const char* scan = src;
    const char* p;
    size_t keyLen;
    size_t i = 0;
    out[0] = '\0';
    _snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    keyLen = strlen(pattern);

    while ((p = strstr(scan, pattern)) != NULL) {
        if (limit && p >= limit) return NULL;
        p += keyLen;
        while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
        if (*p != ':') { scan = p; continue; }
        p++;
        while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
        if (*p == '"') {
            p++;
            break;
        }
        /* Value is an object/array/number/null (e.g. _highlightResult.title) — keep scanning */
        scan = p;
    }
    if (!p) return NULL;

    while (*p && *p != '"' && i + 1 < outSize) {
        if (*p == '\\' && *(p + 1)) {
            p++;
            if (*p == 'n' || *p == 'r' || *p == 't') out[i++] = ' ';
            else if (*p == 'u' && *(p + 1) && *(p + 2) && *(p + 3) && *(p + 4)) {
                out[i++] = ' ';
                p += 4;
            } else {
                out[i++] = *p;
            }
        } else {
            out[i++] = *p;
        }
        p++;
    }
    out[i] = '\0';
    while (*p && *p != '"') {
        if (*p == '\\' && *(p + 1)) p += 2;
        else p++;
    }
    return (*p == '"') ? (p + 1) : p;
}

static int FetchBingRss(const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    if (page == 1) {
        _snprintf(path, sizeof(path), "/search?q=%s&format=rss", encodedQuery);
    } else {
        _snprintf(path, sizeof(path), "/search?q=%s+page+%d&format=rss", encodedQuery, page);
    }
    path[sizeof(path) - 1] = '\0';
    if (HttpGetDirect("www.bing.com", path, g_httpBuf, sizeof(g_httpBuf)) > 0) {
        return ParseRssXml(g_httpBuf, 0, maxAdd, "Bing");
    }
    return 0;
}

static int FetchGoogleNewsRss(const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    _snprintf(path, sizeof(path), "/rss/search?q=%s&hl=en-US&gl=US&ceid=US:en", encodedQuery);
    path[sizeof(path) - 1] = '\0';
    if (HttpGetDirect("news.google.com", path, g_httpBuf, sizeof(g_httpBuf)) > 0) {
        return ParseRssXml(g_httpBuf, (page - 1) * maxAdd, maxAdd, "Google RSS");
    }
    return 0;
}

static int FetchWikipediaApi(const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    int offset = (page - 1) * maxAdd;
    const char* cur;
    int added = 0;

    _snprintf(path, sizeof(path),
        "/w/api.php?action=query&list=search&srsearch=%s&srlimit=%d&sroffset=%d&format=json",
        encodedQuery, maxAdd, offset);
    path[sizeof(path) - 1] = '\0';

    if (HttpGetDirect("en.wikipedia.org", path, g_httpBuf, sizeof(g_httpBuf)) <= 0) return 0;
    cur = strstr(g_httpBuf, "\"search\"");
    while (cur && added < maxAdd && g_itemCount < MAX_RESULTS) {
        char title[MAX_TITLE];
        char snippet[MAX_SNIPPET];
        char slugRaw[MAX_TITLE];
        char slugEnc[MAX_URL];
        char url[MAX_URL];
        char fullTitle[MAX_TITLE];
        const char* nextObj;
        int k;

        cur = ExtractJsonField(cur, NULL, "title", title, sizeof(title));
        if (!cur || !title[0]) break;
        nextObj = strstr(cur, "\"title\"");
        ExtractJsonField(cur, nextObj, "snippet", snippet, sizeof(snippet));

        strncpy(slugRaw, title, sizeof(slugRaw) - 1);
        slugRaw[sizeof(slugRaw) - 1] = '\0';
        for (k = 0; slugRaw[k]; k++) {
            if (slugRaw[k] == ' ') slugRaw[k] = '_';
        }
        UrlEncode(slugRaw, slugEnc, sizeof(slugEnc));
        _snprintf(url, sizeof(url), "https://en.wikipedia.org/wiki/%s", slugEnc);
        _snprintf(fullTitle, sizeof(fullTitle), "%s - Wikipedia", title);
        url[sizeof(url) - 1] = '\0';
        fullTitle[sizeof(fullTitle) - 1] = '\0';

        {
            int before = g_itemCount;
            AddSearchItem("Wikipedia", fullTitle, url, snippet[0] ? snippet : "Wikipedia article");
            if (g_itemCount > before) added++;
        }
    }
    return added;
}

static int FetchDuckDuckGoApi(const char* encodedQuery, int maxAdd) {
    char path[512];
    const char* cur;
    int added = 0;
    char heading[MAX_TITLE];
    char abstractUrl[MAX_URL];
    char abstractText[MAX_SNIPPET];

    _snprintf(path, sizeof(path), "/?q=%s&format=json&no_html=1&skip_disambig=1", encodedQuery);
    path[sizeof(path) - 1] = '\0';

    if (HttpGetDirect("api.duckduckgo.com", path, g_httpBuf, sizeof(g_httpBuf)) <= 0) return 0;

    ExtractJsonField(g_httpBuf, NULL, "Heading", heading, sizeof(heading));
    ExtractJsonField(g_httpBuf, NULL, "AbstractURL", abstractUrl, sizeof(abstractUrl));
    ExtractJsonField(g_httpBuf, NULL, "AbstractText", abstractText, sizeof(abstractText));
    if (abstractUrl[0] && (heading[0] || abstractText[0])) {
        int before = g_itemCount;
        AddSearchItem("DuckDuckGo", heading[0] ? heading : g_lastQuery, abstractUrl, abstractText);
        if (g_itemCount > before) added++;
    }

    cur = g_httpBuf;
    while (cur && added < maxAdd && g_itemCount < MAX_RESULTS) {
        char url[MAX_URL];
        char text[MAX_SNIPPET];
        char title[MAX_TITLE];
        const char* nextObj;
        char* dash;

        cur = ExtractJsonField(cur, NULL, "FirstURL", url, sizeof(url));
        if (!cur) break;
        nextObj = strstr(cur, "\"FirstURL\"");
        ExtractJsonField(cur, nextObj, "Text", text, sizeof(text));
        if (url[0] && text[0]) {
            int before = g_itemCount;
            strncpy(title, text, sizeof(title) - 1);
            title[sizeof(title) - 1] = '\0';
            dash = strstr(title, " - ");
            if (dash) *dash = '\0';
            AddSearchItem("DuckDuckGo", title, url, text);
            if (g_itemCount > before) added++;
        }
    }
    return added;
}

static int FetchArchiveOrgApi(const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    const char* cur;
    int added = 0;

    _snprintf(path, sizeof(path),
        "/advancedsearch.php?q=%s&fl[]=identifier,title,description&rows=%d&page=%d&output=json",
        encodedQuery, maxAdd, page);
    path[sizeof(path) - 1] = '\0';

    if (HttpGetDirect("archive.org", path, g_httpBuf, sizeof(g_httpBuf)) <= 0) return 0;
    cur = strstr(g_httpBuf, "\"docs\"");
    while (cur && added < maxAdd && g_itemCount < MAX_RESULTS) {
        char ident[128];
        char title[MAX_TITLE];
        char desc[MAX_SNIPPET];
        char url[MAX_URL];
        const char* nextObj;

        cur = ExtractJsonField(cur, NULL, "identifier", ident, sizeof(ident));
        if (!cur || !ident[0]) break;
        nextObj = strstr(cur, "\"identifier\"");
        ExtractJsonField(cur, nextObj, "title", title, sizeof(title));
        ExtractJsonField(cur, nextObj, "description", desc, sizeof(desc));

        _snprintf(url, sizeof(url), "https://archive.org/details/%s", ident);
        url[sizeof(url) - 1] = '\0';

        {
            int before = g_itemCount;
            AddSearchItem("Archive.org", title[0] ? title : ident, url,
                          desc[0] ? desc : "Internet Archive item");
            if (g_itemCount > before) added++;
        }
    }
    return added;
}

static int FetchGitHubApi(const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    const char* cur;
    int added = 0;

    _snprintf(path, sizeof(path),
        "/search/repositories?q=%s&sort=stars&order=desc&per_page=%d&page=%d",
        encodedQuery, maxAdd, page);
    path[sizeof(path) - 1] = '\0';

    if (HttpGetDirect("api.github.com", path, g_httpBuf, sizeof(g_httpBuf)) <= 0) return 0;
    cur = strstr(g_httpBuf, "\"items\"");
    while (cur && added < maxAdd && g_itemCount < MAX_RESULTS) {
        char fullName[MAX_TITLE];
        char htmlUrl[MAX_URL];
        char desc[MAX_SNIPPET];
        const char* nextObj;

        cur = ExtractJsonField(cur, NULL, "full_name", fullName, sizeof(fullName));
        if (!cur || !fullName[0]) break;
        nextObj = strstr(cur, "\"full_name\"");
        ExtractJsonField(cur, nextObj, "description", desc, sizeof(desc));
        _snprintf(htmlUrl, sizeof(htmlUrl), "https://github.com/%s", fullName);
        htmlUrl[sizeof(htmlUrl) - 1] = '\0';

        {
            int before = g_itemCount;
            AddSearchItem("GitHub", fullName, htmlUrl,
                          desc[0] ? desc : "Open-source GitHub repository");
            if (g_itemCount > before) added++;
        }
    }
    return added;
}

static int FetchHackerNewsApi(const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    const char* cur;
    int added = 0;

    _snprintf(path, sizeof(path),
        "/api/v1/search?query=%s&tags=story&hitsPerPage=%d&page=%d",
        encodedQuery, maxAdd, (page > 0 ? page - 1 : 0));
    path[sizeof(path) - 1] = '\0';

    if (HttpGetDirect("hn.algolia.com", path, g_httpBuf, sizeof(g_httpBuf)) <= 0) return 0;
    cur = strstr(g_httpBuf, "\"hits\"");
    while (cur && added < maxAdd && g_itemCount < MAX_RESULTS) {
        char title[MAX_TITLE];
        char url[MAX_URL];
        char author[64];
        char objId[32];
        char snippet[MAX_SNIPPET];
        const char* hitStart;
        const char* nextHit;

        hitStart = strstr(cur, "\"_highlightResult\"");
        if (!hitStart) break;
        nextHit = strstr(hitStart + 18, "\"_highlightResult\"");
        cur = nextHit;

        ExtractJsonField(hitStart, nextHit, "title", title, sizeof(title));
        if (!title[0]) continue;
        ExtractJsonField(hitStart, nextHit, "url", url, sizeof(url));
        ExtractJsonField(hitStart, nextHit, "author", author, sizeof(author));
        ExtractJsonField(hitStart, nextHit, "objectID", objId, sizeof(objId));

        if (!url[0] && objId[0]) {
            _snprintf(url, sizeof(url), "https://news.ycombinator.com/item?id=%s", objId);
            url[sizeof(url) - 1] = '\0';
        }
        _snprintf(snippet, sizeof(snippet), "Hacker News story by %s", author[0] ? author : "user");
        snippet[sizeof(snippet) - 1] = '\0';

        {
            int before = g_itemCount;
            AddSearchItem("Hacker News", title, url, snippet);
            if (g_itemCount > before) added++;
        }
    }
    return added;
}

static void PopulateListView(void) {
    int i;
    char rankBuf[16];
    LVITEMA lvi;

    ListView_DeleteAllItems(g_hList);
    for (i = 0; i < g_itemCount; i++) {
        _snprintf(rankBuf, sizeof(rankBuf), "%d", g_items[i].rank);
        ZeroMemory(&lvi, sizeof(lvi));
        lvi.mask = LVIF_TEXT;
        lvi.iItem = i;
        lvi.iSubItem = 0;
        lvi.pszText = rankBuf;
        ListView_InsertItem(g_hList, &lvi);
        ListView_SetItemText(g_hList, i, 1, g_items[i].source);
        ListView_SetItemText(g_hList, i, 2, g_items[i].title);
        ListView_SetItemText(g_hList, i, 3, g_items[i].url);
        ListView_SetItemText(g_hList, i, 4, g_items[i].snippet);
    }

    EnableWindow(g_hPrevBtn, g_currentPage > 1);
    EnableWindow(g_hNextBtn, g_itemCount > 0);
}

/* Direct WinINet multi-engine search — works 100% standalone, zero backend server needed */
static void RunBrowserlessSearch(const char* query, int page) {
    char encoded[512];
    char statusMsg[256];
    int sel;

    if (!query || !query[0]) return;
    sel = (int)SendMessageA(g_hEngine, CB_GETCURSEL, 0, 0);
    if (sel >= 0 && sel < ENGINE_COUNT) g_engineIndex = sel;

    strncpy(g_lastQuery, query, sizeof(g_lastQuery) - 1);
    g_lastQuery[sizeof(g_lastQuery) - 1] = '\0';
    g_currentPage = page;
    g_itemCount = 0;

    _snprintf(statusMsg, sizeof(statusMsg),
        "Searching %s directly over HTTPS (Page %d)...", ENGINE_LABELS[g_engineIndex], page);
    statusMsg[sizeof(statusMsg) - 1] = '\0';
    SetStatusText(statusMsg);
    UpdateWindow(g_hStatus);

    UrlEncode(query, encoded, sizeof(encoded));

    switch (g_engineIndex) {
        case 0: /* All Engines (Meta-Search) */
            FetchBingRss(encoded, page, 3);
            FetchGoogleNewsRss(encoded, page, 3);
            FetchWikipediaApi(encoded, page, 2);
            FetchHackerNewsApi(encoded, page, 2);
            if (g_itemCount < MAX_RESULTS) FetchArchiveOrgApi(encoded, page, MAX_RESULTS - g_itemCount);
            break;
        case 1: /* Bing */
            FetchBingRss(encoded, page, MAX_RESULTS);
            if (g_itemCount < MAX_RESULTS) FetchWikipediaApi(encoded, page, MAX_RESULTS - g_itemCount);
            break;
        case 2: /* Google (News & Web) */
            FetchGoogleNewsRss(encoded, page, MAX_RESULTS);
            if (g_itemCount < MAX_RESULTS) FetchBingRss(encoded, page, MAX_RESULTS - g_itemCount);
            break;
        case 3: /* DuckDuckGo */
            FetchDuckDuckGoApi(encoded, MAX_RESULTS);
            if (g_itemCount < MAX_RESULTS) FetchBingRss(encoded, page, MAX_RESULTS - g_itemCount);
            if (g_itemCount < MAX_RESULTS) FetchWikipediaApi(encoded, page, MAX_RESULTS - g_itemCount);
            break;
        case 4: /* Wikipedia */
            FetchWikipediaApi(encoded, page, MAX_RESULTS);
            break;
        case 5: /* Internet Archive */
            FetchArchiveOrgApi(encoded, page, MAX_RESULTS);
            break;
        case 6: /* GitHub Repositories */
            FetchGitHubApi(encoded, page, MAX_RESULTS);
            break;
        case 7: /* Hacker News */
            FetchHackerNewsApi(encoded, page, MAX_RESULTS);
            break;
    }

    PopulateListView();

    if (g_itemCount > 0) {
        _snprintf(statusMsg, sizeof(statusMsg),
            "%s: %d results (Page %d: #%d-#%d). Double-click any row to launch Crummium 98.",
            ENGINE_LABELS[g_engineIndex], g_itemCount, page,
            (page - 1) * 10 + 1, (page - 1) * 10 + g_itemCount);
    } else {
        _snprintf(statusMsg, sizeof(statusMsg),
            "No results from %s (check internet connection or try another engine).",
            ENGINE_LABELS[g_engineIndex]);
    }
    statusMsg[sizeof(statusMsg) - 1] = '\0';
    SetStatusText(statusMsg);
}

static int FileExistsA(const char* path) {
    DWORD attr = GetFileAttributesA(path);
    return (attr != INVALID_FILE_ATTRIBUTES && !(attr & FILE_ATTRIBUTE_DIRECTORY));
}

/* Auto-detect crummium98.exe in same dir, Crummium98 subfolder, or crummysearch.ini path */
static int ResolveCrummium98Exe(char* outPath, size_t outSize) {
    char exeDir[MAX_PATH];
    char* slash;
    char candidate[MAX_PATH];

    if (FileExistsA(g_crummiumExe)) {
        strncpy(outPath, g_crummiumExe, outSize - 1);
        outPath[outSize - 1] = '\0';
        return 1;
    }

    GetModuleFileNameA(NULL, exeDir, sizeof(exeDir));
    slash = strrchr(exeDir, '\\');
    if (slash) *slash = '\0';

    {
        const char* rels[4] = {
            "crummium98.exe",
            "Crummium98\\crummium98.exe",
            "Crummium98\\win7_11\\crummium98.exe",
            "Crummium-98\\win7_11\\crummium98.exe"
        };
        int i;
        for (i = 0; i < 4; i++) {
            _snprintf(candidate, sizeof(candidate), "%s\\%s", exeDir, rels[i]);
            candidate[sizeof(candidate) - 1] = '\0';
            if (FileExistsA(candidate)) {
                strncpy(outPath, candidate, outSize - 1);
                outPath[outSize - 1] = '\0';
                return 1;
            }
        }
    }

    return 0;
}

/* Launch Crummium 98 when user double-clicks a search result */
static void LaunchCrummium98(HWND hwnd, int rowIndex) {
    char msg[640];
    char exePath[MAX_PATH];
    HINSTANCE hRes;
    if (rowIndex < 0 || rowIndex >= g_itemCount) return;

    if (!ResolveCrummium98Exe(exePath, sizeof(exePath))) {
        _snprintf(msg, sizeof(msg),
            "Could not find crummium98.exe.\n\n"
            "Place crummium98.exe in the same folder as crummysearch.exe,\n"
            "or set Crummium98Exe=... in crummysearch.ini.\n\n"
            "Selected URL:\n%s", g_items[rowIndex].url);
        MessageBoxA(hwnd, msg, "Crummy Search - Crummium 98 Not Found", MB_ICONWARNING | MB_OK);
        return;
    }

    _snprintf(msg, sizeof(msg), "Launching Crummium 98 -> %s", g_items[rowIndex].url);
    msg[sizeof(msg) - 1] = '\0';
    SetStatusText(msg);

    hRes = ShellExecuteA(hwnd, "open", exePath, g_items[rowIndex].url, NULL, SW_SHOWNORMAL);
    if ((INT_PTR)hRes <= 32) {
        MessageBoxA(hwnd,
            "Failed to start crummium98.exe. Verify the path in crummysearch.ini.",
            "Crummy Search", MB_ICONERROR | MB_OK);
    }
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
        case WM_CREATE: {
            LVCOLUMNA col;
            int i;
            HFONT hFont = (HFONT)GetStockObject(DEFAULT_GUI_FONT);
            HWND hSearchBtn;

            GetPrivateProfileStringA("Launcher", "Crummium98Exe", g_crummiumExe,
                                     g_crummiumExe, sizeof(g_crummiumExe), ".\\crummysearch.ini");

            g_hEngine = CreateWindowA("COMBOBOX", "",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | CBS_DROPDOWNLIST | WS_VSCROLL,
                10, 10, 155, 220, hwnd, (HMENU)IDC_ENGINE_COMBO, NULL, NULL);
            SendMessageA(g_hEngine, WM_SETFONT, (WPARAM)hFont, TRUE);
            for (i = 0; i < ENGINE_COUNT; i++) {
                SendMessageA(g_hEngine, CB_ADDSTRING, 0, (LPARAM)ENGINE_LABELS[i]);
            }
            SendMessageA(g_hEngine, CB_SETCURSEL, 0, 0);

            g_hEdit = CreateWindowExA(WS_EX_CLIENTEDGE, "EDIT", "",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | ES_AUTOHSCROLL,
                172, 10, 350, 24, hwnd, (HMENU)IDC_QUERY_EDIT, NULL, NULL);
            SendMessageA(g_hEdit, WM_SETFONT, (WPARAM)hFont, TRUE);

            hSearchBtn = CreateWindowA("BUTTON", "Search",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | BS_DEFPUSHBUTTON,
                530, 10, 110, 24, hwnd, (HMENU)IDC_SEARCH_BTN, NULL, NULL);
            SendMessageA(hSearchBtn, WM_SETFONT, (WPARAM)hFont, TRUE);

            g_hList = CreateWindowExA(WS_EX_CLIENTEDGE, WC_LISTVIEWA, "",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | LVS_REPORT | LVS_SINGLESEL | LVS_SHOWSELALWAYS,
                10, 44, 630, 320, hwnd, (HMENU)IDC_RESULTS_LIST, NULL, NULL);
            ListView_SetExtendedListViewStyle(g_hList, LVS_EX_FULLROWSELECT | LVS_EX_GRIDLINES);

            ZeroMemory(&col, sizeof(col));
            col.mask = LVCF_TEXT | LVCF_WIDTH;
            col.pszText = "#";        col.cx = 32;  ListView_InsertColumn(g_hList, 0, &col);
            col.pszText = "Engine";   col.cx = 82;  ListView_InsertColumn(g_hList, 1, &col);
            col.pszText = "Title";    col.cx = 190; ListView_InsertColumn(g_hList, 2, &col);
            col.pszText = "URL";      col.cx = 150; ListView_InsertColumn(g_hList, 3, &col);
            col.pszText = "Snippet";  col.cx = 172; ListView_InsertColumn(g_hList, 4, &col);

            g_hPrevBtn = CreateWindowA("BUTTON", "< Prev 10",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | WS_DISABLED,
                10, 374, 96, 26, hwnd, (HMENU)IDC_PREV_BTN, NULL, NULL);
            SendMessageA(g_hPrevBtn, WM_SETFONT, (WPARAM)hFont, TRUE);

            g_hNextBtn = CreateWindowA("BUTTON", "Next 10 >",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | WS_DISABLED,
                114, 374, 96, 26, hwnd, (HMENU)IDC_NEXT_BTN, NULL, NULL);
            SendMessageA(g_hNextBtn, WM_SETFONT, (WPARAM)hFont, TRUE);

            g_hStatus = CreateWindowA(STATUSCLASSNAMEA, "Ready - Direct HTTPS Multi-Engine Search (No Browser)",
                WS_CHILD | WS_VISIBLE, 0, 0, 0, 0, hwnd, (HMENU)IDC_STATUS_BAR, NULL, NULL);
            {
                int parts[2] = { 390, -1 };
                SendMessageA(g_hStatus, SB_SETPARTS, 2, (LPARAM)parts);
                UpdateRamPane();
            }
            SetTimer(hwnd, 1, 2500, NULL);
            SetFocus(g_hEdit);
            return 0;
        }

        case WM_TIMER:
            UpdateRamPane();
            return 0;

        case WM_COMMAND:
            if (LOWORD(wp) == IDC_SEARCH_BTN || LOWORD(wp) == IDOK) {
                char q[256];
                GetWindowTextA(g_hEdit, q, sizeof(q));
                RunBrowserlessSearch(q, 1);
            } else if (LOWORD(wp) == IDC_ENGINE_COMBO && HIWORD(wp) == CBN_SELCHANGE) {
                int sel = (int)SendMessageA(g_hEngine, CB_GETCURSEL, 0, 0);
                if (sel >= 0 && sel < ENGINE_COUNT) {
                    g_engineIndex = sel;
                    if (g_lastQuery[0]) RunBrowserlessSearch(g_lastQuery, 1);
                }
            } else if (LOWORD(wp) == IDC_PREV_BTN && g_currentPage > 1) {
                RunBrowserlessSearch(g_lastQuery, g_currentPage - 1);
            } else if (LOWORD(wp) == IDC_NEXT_BTN) {
                RunBrowserlessSearch(g_lastQuery, g_currentPage + 1);
            }
            return 0;

        case WM_NOTIFY: {
            LPNMHDR nm = (LPNMHDR)lp;
            if (nm->idFrom == IDC_RESULTS_LIST && nm->code == NM_DBLCLK) {
                LPNMITEMACTIVATE act = (LPNMITEMACTIVATE)lp;
                LaunchCrummium98(hwnd, act->iItem);
            }
            return 0;
        }

        case WM_SIZE:
            SendMessageA(g_hStatus, WM_SIZE, 0, 0);
            return 0;

        case WM_DESTROY:
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcA(hwnd, msg, wp, lp);
}

int WINAPI WinMain(HINSTANCE hInst, HINSTANCE hPrev, LPSTR lpCmd, int nShow) {
    WNDCLASSA wc;
    HWND hwnd;
    MSG msg;
    (void)hPrev; (void)lpCmd;

    InitCommonControls();
    ZeroMemory(&wc, sizeof(wc));
    wc.lpfnWndProc = WndProc;
    wc.hInstance = hInst;
    wc.hIcon = LoadIconA(hInst, MAKEINTRESOURCEA(IDI_CRUMBS));
    wc.hbrBackground = (HBRUSH)(COLOR_3DFACE + 1);
    wc.hCursor = LoadCursor(NULL, IDC_ARROW);
    wc.lpszClassName = "CrummySearchWnd";
    RegisterClassA(&wc);

    hwnd = CreateWindowA("CrummySearchWnd",
        "Crummy Search - Multi-Engine Browserless Search (Win95-Win11)",
        WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX,
        CW_USEDEFAULT, CW_USEDEFAULT, 666, 466, NULL, NULL, hInst, NULL);

    ShowWindow(hwnd, nShow);
    UpdateWindow(hwnd);

    while (GetMessageA(&msg, NULL, 0, 0)) {
        if (!IsDialogMessageA(hwnd, &msg)) {
            TranslateMessage(&msg);
            DispatchMessageA(&msg);
        }
    }
    return (int)msg.wParam;
}
