/*
 * CrummySearch Engine for Crummium 98 (Direct WinINet Multi-Engine Search)
 * File: win7_11/crummy_search.h
 * License: GNU GPL v3.0 (GPL-3.0-or-later)
 * Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!
 *
 * Adapted directly from crummysearch.c:
 * Queries Bing RSS, Google News RSS, DuckDuckGo API, Wikipedia API, Internet Archive,
 * GitHub API, and Hacker News API directly over WinINet HTTPS with zero backend server
 * and a tiny fixed ~5.2 KB result grid.
 */

#ifndef CH98_CRUMMY_SEARCH_H
#define CH98_CRUMMY_SEARCH_H

#include <windows.h>
#include <wininet.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <string>
#include <vector>

#ifdef _MSC_VER
#pragma comment(lib, "wininet.lib")
#endif

#define CH98_CS_MAX_RESULTS   10
#define CH98_CS_MAX_TITLE     96
#define CH98_CS_MAX_URL       240
#define CH98_CS_MAX_SNIPPET   160
#define CH98_CS_MAX_SOURCE    24
#define CH98_CS_ENGINE_COUNT  8
#define CH98_CS_HTTP_BUF_SIZE 131072

static const char* const CH98_CS_ENGINE_LABELS[CH98_CS_ENGINE_COUNT] = {
    "All Engines (Meta)",
    "Bing",
    "Google (News & Web)",
    "DuckDuckGo",
    "Wikipedia",
    "Internet Archive",
    "GitHub Repositories",
    "Hacker News"
};

struct CH98_SearchItem {
    int  rank;
    char source[CH98_CS_MAX_SOURCE];
    char title[CH98_CS_MAX_TITLE];
    char url[CH98_CS_MAX_URL];
    char snippet[CH98_CS_MAX_SNIPPET];
};

struct CH98_SearchResult {
    std::string     queryUtf8;
    int             engineIndex = 0;
    int             page        = 1;
    int             itemCount   = 0;
    CH98_SearchItem items[CH98_CS_MAX_RESULTS];
};

static inline std::string CH98_WideToUtf8(const std::wstring& w) {
    if (w.empty()) return "";
    int needed = WideCharToMultiByte(CP_UTF8, 0, w.c_str(), (int)w.size(), nullptr, 0, nullptr, nullptr);
    if (needed <= 0) return "";
    std::string out((size_t)needed, '\0');
    WideCharToMultiByte(CP_UTF8, 0, w.c_str(), (int)w.size(), &out[0], needed, nullptr, nullptr);
    return out;
}

static inline std::wstring CH98_Utf8ToWide(const std::string& s) {
    if (s.empty()) return L"";
    int needed = MultiByteToWideChar(CP_UTF8, 0, s.c_str(), (int)s.size(), nullptr, 0);
    if (needed <= 0) return L"";
    std::wstring out((size_t)needed, L'\0');
    MultiByteToWideChar(CP_UTF8, 0, s.c_str(), (int)s.size(), &out[0], needed);
    return out;
}

static inline void CH98_CsUrlEncode(const char* src, char* dst, size_t dstSize) {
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

static inline std::string CH98_CsUrlDecode(const std::string& s) {
    auto hexVal = [](char c) -> int {
        if (c >= '0' && c <= '9') return c - '0';
        if (c >= 'a' && c <= 'f') return 10 + (c - 'a');
        if (c >= 'A' && c <= 'F') return 10 + (c - 'A');
        return -1;
    };
    std::string out;
    out.reserve(s.size());
    for (size_t i = 0; i < s.size(); ++i) {
        if (s[i] == '+') {
            out.push_back(' ');
        } else if (s[i] == '%' && i + 2 < s.size()) {
            int hi = hexVal(s[i + 1]);
            int lo = hexVal(s[i + 2]);
            if (hi >= 0 && lo >= 0) {
                out.push_back((char)((hi << 4) | lo));
                i += 2;
            } else {
                out.push_back(s[i]);
            }
        } else {
            out.push_back(s[i]);
        }
    }
    return out;
}

static inline void CH98_CsCleanTextInPlace(char* s) {
    char* r = s;
    char* w = s;
    int inTag = 0;
    int lastSpace = 1;

    while (*r) {
        if (strncmp(r, "<![CDATA[", 9) == 0) { r += 9; continue; }
        if (strncmp(r, "]]>", 3) == 0)       { r += 3; continue; }
        if (*r == '<') { inTag = 1; r++; continue; }
        if (*r == '>') {
            inTag = 0;
            r++;
            if (!lastSpace) { *w++ = ' '; lastSpace = 1; }
            continue;
        }
        if (inTag) { r++; continue; }
        if (*r == '&') {
            if (strncmp(r, "&amp;", 5) == 0)  { *w++ = '&';  r += 5; lastSpace = 0; continue; }
            if (strncmp(r, "&lt;", 4) == 0)   { *w++ = '<';  r += 4; lastSpace = 0; continue; }
            if (strncmp(r, "&gt;", 4) == 0)   { *w++ = '>';  r += 4; lastSpace = 0; continue; }
            if (strncmp(r, "&quot;", 6) == 0) { *w++ = '"';  r += 6; lastSpace = 0; continue; }
            if (strncmp(r, "&apos;", 6) == 0) { *w++ = '\''; r += 6; lastSpace = 0; continue; }
            if (strncmp(r, "&#39;", 5) == 0)  { *w++ = '\''; r += 5; lastSpace = 0; continue; }
            if (strncmp(r, "&nbsp;", 6) == 0) {
                if (!lastSpace) { *w++ = ' '; lastSpace = 1; }
                r += 6;
                continue;
            }
        }
        if (*r == '\r' || *r == '\n' || *r == '\t' || *r == ' ') {
            if (!lastSpace) { *w++ = ' '; lastSpace = 1; }
            r++;
        } else {
            *w++ = *r++;
            lastSpace = 0;
        }
    }
    while (w > s && *(w - 1) == ' ') w--;
    *w = '\0';
}

static inline bool CH98_CsUrlAlreadyAdded(const CH98_SearchResult& res, const char* url) {
    for (int i = 0; i < res.itemCount; ++i) {
        if (_stricmp(res.items[i].url, url) == 0) return true;
    }
    return false;
}

static inline void CH98_CsAddItem(CH98_SearchResult& res, const char* source,
                                  const char* title, const char* url, const char* snippet) {
    if (res.itemCount >= CH98_CS_MAX_RESULTS) return;
    if (!title || !title[0] || !url || !url[0]) return;
    if (strncmp(url, "http://", 7) != 0 && strncmp(url, "https://", 8) != 0) return;
    if (CH98_CsUrlAlreadyAdded(res, url)) return;

    CH98_SearchItem* it = &res.items[res.itemCount];
    ZeroMemory(it, sizeof(*it));
    it->rank = (res.page - 1) * 10 + res.itemCount + 1;

    strncpy(it->source, source ? source : "Web", sizeof(it->source) - 1);
    strncpy(it->title, title, sizeof(it->title) - 1);
    strncpy(it->url, url, sizeof(it->url) - 1);
    strncpy(it->snippet, (snippet && snippet[0]) ? snippet : url, sizeof(it->snippet) - 1);

    CH98_CsCleanTextInPlace(it->title);
    CH98_CsCleanTextInPlace(it->snippet);
    if (!it->title[0]) return;

    res.itemCount++;
}

static inline int CH98_CsHttpGetDirect(const char* host, const char* path, char* outBuf, size_t outBufSize) {
    const char* headers =
        "Accept: application/json, application/rss+xml, text/xml, text/html, */*\r\n"
        "Accept-Language: en-US,en;q=0.9\r\n";

    outBuf[0] = '\0';
    HINTERNET hNet = InternetOpenA(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) CrummySearch/1.0 (Win32; DirectHTTP; GPL-3.0)",
        INTERNET_OPEN_TYPE_PRECONFIG, nullptr, nullptr, 0);
    if (!hNet) return 0;

    DWORD timeoutMs = 8000;
    InternetSetOptionA(hNet, INTERNET_OPTION_CONNECT_TIMEOUT, &timeoutMs, sizeof(timeoutMs));
    InternetSetOptionA(hNet, INTERNET_OPTION_RECEIVE_TIMEOUT, &timeoutMs, sizeof(timeoutMs));

    HINTERNET hConn = InternetConnectA(hNet, host, INTERNET_DEFAULT_HTTPS_PORT,
                                       nullptr, nullptr, INTERNET_SERVICE_HTTP, 0, 0);
    if (!hConn) {
        InternetCloseHandle(hNet);
        return 0;
    }

    HINTERNET hReq = HttpOpenRequestA(hConn, "GET", path, nullptr, nullptr, nullptr,
                                      INTERNET_FLAG_SECURE | INTERNET_FLAG_RELOAD | INTERNET_FLAG_NO_CACHE_WRITE, 0);
    if (!hReq) {
        InternetCloseHandle(hConn);
        InternetCloseHandle(hNet);
        return 0;
    }

    DWORD totalRead = 0;
    if (HttpSendRequestA(hReq, headers, (DWORD)strlen(headers), nullptr, 0)) {
        DWORD statusCode = 0;
        DWORD statusLen = sizeof(statusCode);
        HttpQueryInfoA(hReq, HTTP_QUERY_STATUS_CODE | HTTP_QUERY_FLAG_NUMBER,
                       &statusCode, &statusLen, nullptr);
        if (statusCode >= 200 && statusCode < 400) {
            DWORD bytesRead = 0;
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

static inline int CH98_CsExtractXmlTag(const char* start, const char* end,
                                       const char* openTag, const char* closeTag,
                                       char* out, size_t outSize) {
    const char* p = strstr(start, openTag);
    if (!p || p >= end) { out[0] = '\0'; return 0; }
    p += strlen(openTag);
    const char* q = strstr(p, closeTag);
    if (!q || q > end) { out[0] = '\0'; return 0; }
    size_t len = (size_t)(q - p);
    if (len >= outSize) len = outSize - 1;
    memcpy(out, p, len);
    out[len] = '\0';
    return 1;
}

static inline int CH98_CsParseRssXml(CH98_SearchResult& res, const char* xml,
                                     int skipItems, int maxAdd, const char* sourceLabel) {
    const char* cur = xml;
    int seen = 0;
    int added = 0;

    while (added < maxAdd && res.itemCount < CH98_CS_MAX_RESULTS) {
        const char* itemStart = strstr(cur, "<item>");
        if (!itemStart) break;
        const char* itemEnd = strstr(itemStart, "</item>");
        if (!itemEnd) break;
        cur = itemEnd + 7;

        if (seen < skipItems) { seen++; continue; }
        seen++;

        char title[CH98_CS_MAX_TITLE];
        char link[CH98_CS_MAX_URL];
        char desc[CH98_CS_MAX_SNIPPET];

        CH98_CsExtractXmlTag(itemStart, itemEnd, "<title>", "</title>", title, sizeof(title));
        CH98_CsExtractXmlTag(itemStart, itemEnd, "<link>", "</link>", link, sizeof(link));
        CH98_CsExtractXmlTag(itemStart, itemEnd, "<description>", "</description>", desc, sizeof(desc));

        CH98_CsCleanTextInPlace(link);
        if (title[0] && link[0]) {
            int before = res.itemCount;
            CH98_CsAddItem(res, sourceLabel, title, link, desc[0] ? desc : sourceLabel);
            if (res.itemCount > before) added++;
        }
    }
    return added;
}

static inline const char* CH98_CsExtractJsonField(const char* src, const char* limit,
                                                  const char* key, char* out, size_t outSize) {
    char pattern[64];
    const char* scan = src;
    const char* p = nullptr;
    size_t i = 0;
    out[0] = '\0';
    _snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    size_t keyLen = strlen(pattern);

    while ((p = strstr(scan, pattern)) != nullptr) {
        if (limit && p >= limit) return nullptr;
        p += keyLen;
        while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
        if (*p != ':') { scan = p; continue; }
        p++;
        while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
        if (*p == '"') {
            p++;
            break;
        }
        scan = p;
    }
    if (!p) return nullptr;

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

static inline int CH98_CsFetchBingRss(CH98_SearchResult& res, char* httpBuf, size_t bufSz,
                                      const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    if (page == 1) {
        _snprintf(path, sizeof(path), "/search?q=%s&format=rss", encodedQuery);
    } else {
        _snprintf(path, sizeof(path), "/search?q=%s+page+%d&format=rss", encodedQuery, page);
    }
    path[sizeof(path) - 1] = '\0';
    if (CH98_CsHttpGetDirect("www.bing.com", path, httpBuf, bufSz) > 0) {
        return CH98_CsParseRssXml(res, httpBuf, 0, maxAdd, "Bing");
    }
    return 0;
}

static inline int CH98_CsFetchGoogleNewsRss(CH98_SearchResult& res, char* httpBuf, size_t bufSz,
                                            const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    _snprintf(path, sizeof(path), "/rss/search?q=%s&hl=en-US&gl=US&ceid=US:en", encodedQuery);
    path[sizeof(path) - 1] = '\0';
    if (CH98_CsHttpGetDirect("news.google.com", path, httpBuf, bufSz) > 0) {
        return CH98_CsParseRssXml(res, httpBuf, (page - 1) * maxAdd, maxAdd, "Google RSS");
    }
    return 0;
}

static inline int CH98_CsFetchWikipediaApi(CH98_SearchResult& res, char* httpBuf, size_t bufSz,
                                           const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    int offset = (page - 1) * maxAdd;
    int added = 0;

    _snprintf(path, sizeof(path),
        "/w/api.php?action=query&list=search&srsearch=%s&srlimit=%d&sroffset=%d&format=json",
        encodedQuery, maxAdd, offset);
    path[sizeof(path) - 1] = '\0';

    if (CH98_CsHttpGetDirect("en.wikipedia.org", path, httpBuf, bufSz) <= 0) return 0;
    const char* cur = strstr(httpBuf, "\"search\"");
    while (cur && added < maxAdd && res.itemCount < CH98_CS_MAX_RESULTS) {
        char title[CH98_CS_MAX_TITLE];
        char snippet[CH98_CS_MAX_SNIPPET];
        char slugRaw[CH98_CS_MAX_TITLE];
        char slugEnc[CH98_CS_MAX_URL];
        char url[CH98_CS_MAX_URL];
        char fullTitle[CH98_CS_MAX_TITLE];

        cur = CH98_CsExtractJsonField(cur, nullptr, "title", title, sizeof(title));
        if (!cur || !title[0]) break;
        const char* nextObj = strstr(cur, "\"title\"");
        CH98_CsExtractJsonField(cur, nextObj, "snippet", snippet, sizeof(snippet));

        strncpy(slugRaw, title, sizeof(slugRaw) - 1);
        slugRaw[sizeof(slugRaw) - 1] = '\0';
        for (int k = 0; slugRaw[k]; k++) {
            if (slugRaw[k] == ' ') slugRaw[k] = '_';
        }
        CH98_CsUrlEncode(slugRaw, slugEnc, sizeof(slugEnc));
        _snprintf(url, sizeof(url), "https://en.wikipedia.org/wiki/%s", slugEnc);
        _snprintf(fullTitle, sizeof(fullTitle), "%s - Wikipedia", title);
        url[sizeof(url) - 1] = '\0';
        fullTitle[sizeof(fullTitle) - 1] = '\0';

        int before = res.itemCount;
        CH98_CsAddItem(res, "Wikipedia", fullTitle, url, snippet[0] ? snippet : "Wikipedia article");
        if (res.itemCount > before) added++;
    }
    return added;
}

static inline int CH98_CsFetchDuckDuckGoApi(CH98_SearchResult& res, char* httpBuf, size_t bufSz,
                                            const char* encodedQuery, int maxAdd) {
    char path[512];
    int added = 0;
    char heading[CH98_CS_MAX_TITLE];
    char abstractUrl[CH98_CS_MAX_URL];
    char abstractText[CH98_CS_MAX_SNIPPET];

    _snprintf(path, sizeof(path), "/?q=%s&format=json&no_html=1&skip_disambig=1", encodedQuery);
    path[sizeof(path) - 1] = '\0';

    if (CH98_CsHttpGetDirect("api.duckduckgo.com", path, httpBuf, bufSz) <= 0) return 0;

    CH98_CsExtractJsonField(httpBuf, nullptr, "Heading", heading, sizeof(heading));
    CH98_CsExtractJsonField(httpBuf, nullptr, "AbstractURL", abstractUrl, sizeof(abstractUrl));
    CH98_CsExtractJsonField(httpBuf, nullptr, "AbstractText", abstractText, sizeof(abstractText));
    if (abstractUrl[0] && (heading[0] || abstractText[0])) {
        int before = res.itemCount;
        CH98_CsAddItem(res, "DuckDuckGo",
                       heading[0] ? heading : res.queryUtf8.c_str(),
                       abstractUrl, abstractText);
        if (res.itemCount > before) added++;
    }

    const char* cur = httpBuf;
    while (cur && added < maxAdd && res.itemCount < CH98_CS_MAX_RESULTS) {
        char url[CH98_CS_MAX_URL];
        char text[CH98_CS_MAX_SNIPPET];
        char title[CH98_CS_MAX_TITLE];

        cur = CH98_CsExtractJsonField(cur, nullptr, "FirstURL", url, sizeof(url));
        if (!cur) break;
        const char* nextObj = strstr(cur, "\"FirstURL\"");
        CH98_CsExtractJsonField(cur, nextObj, "Text", text, sizeof(text));
        if (url[0] && text[0]) {
            int before = res.itemCount;
            strncpy(title, text, sizeof(title) - 1);
            title[sizeof(title) - 1] = '\0';
            char* dash = strstr(title, " - ");
            if (dash) *dash = '\0';
            CH98_CsAddItem(res, "DuckDuckGo", title, url, text);
            if (res.itemCount > before) added++;
        }
    }
    return added;
}

static inline int CH98_CsFetchArchiveOrgApi(CH98_SearchResult& res, char* httpBuf, size_t bufSz,
                                            const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    int added = 0;

    _snprintf(path, sizeof(path),
        "/advancedsearch.php?q=%s&fl[]=identifier,title,description&rows=%d&page=%d&output=json",
        encodedQuery, maxAdd, page);
    path[sizeof(path) - 1] = '\0';

    if (CH98_CsHttpGetDirect("archive.org", path, httpBuf, bufSz) <= 0) return 0;
    const char* cur = strstr(httpBuf, "\"docs\"");
    while (cur && added < maxAdd && res.itemCount < CH98_CS_MAX_RESULTS) {
        char ident[128];
        char title[CH98_CS_MAX_TITLE];
        char desc[CH98_CS_MAX_SNIPPET];
        char url[CH98_CS_MAX_URL];

        cur = CH98_CsExtractJsonField(cur, nullptr, "identifier", ident, sizeof(ident));
        if (!cur || !ident[0]) break;
        const char* nextObj = strstr(cur, "\"identifier\"");
        CH98_CsExtractJsonField(cur, nextObj, "title", title, sizeof(title));
        CH98_CsExtractJsonField(cur, nextObj, "description", desc, sizeof(desc));

        _snprintf(url, sizeof(url), "https://archive.org/details/%s", ident);
        url[sizeof(url) - 1] = '\0';

        int before = res.itemCount;
        CH98_CsAddItem(res, "Archive.org", title[0] ? title : ident, url,
                       desc[0] ? desc : "Internet Archive item");
        if (res.itemCount > before) added++;
    }
    return added;
}

static inline int CH98_CsFetchGitHubApi(CH98_SearchResult& res, char* httpBuf, size_t bufSz,
                                        const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    int added = 0;

    _snprintf(path, sizeof(path),
        "/search/repositories?q=%s&sort=stars&order=desc&per_page=%d&page=%d",
        encodedQuery, maxAdd, page);
    path[sizeof(path) - 1] = '\0';

    if (CH98_CsHttpGetDirect("api.github.com", path, httpBuf, bufSz) <= 0) return 0;
    const char* cur = strstr(httpBuf, "\"items\"");
    while (cur && added < maxAdd && res.itemCount < CH98_CS_MAX_RESULTS) {
        char fullName[CH98_CS_MAX_TITLE];
        char htmlUrl[CH98_CS_MAX_URL];
        char desc[CH98_CS_MAX_SNIPPET];

        cur = CH98_CsExtractJsonField(cur, nullptr, "full_name", fullName, sizeof(fullName));
        if (!cur || !fullName[0]) break;
        const char* nextObj = strstr(cur, "\"full_name\"");
        CH98_CsExtractJsonField(cur, nextObj, "description", desc, sizeof(desc));
        _snprintf(htmlUrl, sizeof(htmlUrl), "https://github.com/%s", fullName);
        htmlUrl[sizeof(htmlUrl) - 1] = '\0';

        int before = res.itemCount;
        CH98_CsAddItem(res, "GitHub", fullName, htmlUrl,
                       desc[0] ? desc : "Open-source GitHub repository");
        if (res.itemCount > before) added++;
    }
    return added;
}

static inline int CH98_CsFetchHackerNewsApi(CH98_SearchResult& res, char* httpBuf, size_t bufSz,
                                            const char* encodedQuery, int page, int maxAdd) {
    char path[512];
    int added = 0;

    _snprintf(path, sizeof(path),
        "/api/v1/search?query=%s&tags=story&hitsPerPage=%d&page=%d",
        encodedQuery, maxAdd, (page > 0 ? page - 1 : 0));
    path[sizeof(path) - 1] = '\0';

    if (CH98_CsHttpGetDirect("hn.algolia.com", path, httpBuf, bufSz) <= 0) return 0;
    const char* cur = strstr(httpBuf, "\"hits\"");
    while (cur && added < maxAdd && res.itemCount < CH98_CS_MAX_RESULTS) {
        char title[CH98_CS_MAX_TITLE];
        char url[CH98_CS_MAX_URL];
        char author[64];
        char objId[32];
        char snippet[CH98_CS_MAX_SNIPPET];

        const char* hitStart = strstr(cur, "\"_highlightResult\"");
        if (!hitStart) break;
        const char* nextHit = strstr(hitStart + 18, "\"_highlightResult\"");
        cur = nextHit;

        CH98_CsExtractJsonField(hitStart, nextHit, "title", title, sizeof(title));
        if (!title[0]) continue;
        CH98_CsExtractJsonField(hitStart, nextHit, "url", url, sizeof(url));
        CH98_CsExtractJsonField(hitStart, nextHit, "author", author, sizeof(author));
        CH98_CsExtractJsonField(hitStart, nextHit, "objectID", objId, sizeof(objId));

        if (!url[0] && objId[0]) {
            _snprintf(url, sizeof(url), "https://news.ycombinator.com/item?id=%s", objId);
            url[sizeof(url) - 1] = '\0';
        }
        _snprintf(snippet, sizeof(snippet), "Hacker News story by %s", author[0] ? author : "user");
        snippet[sizeof(snippet) - 1] = '\0';

        int before = res.itemCount;
        CH98_CsAddItem(res, "Hacker News", title, url, snippet);
        if (res.itemCount > before) added++;
    }
    return added;
}

static inline void CH98_RunCrummySearch(const std::string& queryUtf8, int engineIndex, int page,
                                        CH98_SearchResult& out) {
    out.queryUtf8   = queryUtf8;
    out.engineIndex = (engineIndex >= 0 && engineIndex < CH98_CS_ENGINE_COUNT) ? engineIndex : 0;
    out.page        = (page >= 1) ? page : 1;
    out.itemCount   = 0;
    if (queryUtf8.empty()) return;

    std::vector<char> httpBuf(CH98_CS_HTTP_BUF_SIZE, 0);
    char encoded[512];
    CH98_CsUrlEncode(queryUtf8.c_str(), encoded, sizeof(encoded));

    switch (out.engineIndex) {
        case 0: /* All Engines (Meta-Search) */
            CH98_CsFetchBingRss(out, httpBuf.data(), httpBuf.size(), encoded, out.page, 3);
            CH98_CsFetchGoogleNewsRss(out, httpBuf.data(), httpBuf.size(), encoded, out.page, 3);
            CH98_CsFetchWikipediaApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page, 2);
            CH98_CsFetchHackerNewsApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page, 2);
            if (out.itemCount < CH98_CS_MAX_RESULTS) {
                CH98_CsFetchArchiveOrgApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page,
                                          CH98_CS_MAX_RESULTS - out.itemCount);
            }
            break;
        case 1: /* Bing */
            CH98_CsFetchBingRss(out, httpBuf.data(), httpBuf.size(), encoded, out.page, CH98_CS_MAX_RESULTS);
            if (out.itemCount < CH98_CS_MAX_RESULTS) {
                CH98_CsFetchWikipediaApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page,
                                         CH98_CS_MAX_RESULTS - out.itemCount);
            }
            break;
        case 2: /* Google (News & Web) */
            CH98_CsFetchGoogleNewsRss(out, httpBuf.data(), httpBuf.size(), encoded, out.page, CH98_CS_MAX_RESULTS);
            if (out.itemCount < CH98_CS_MAX_RESULTS) {
                CH98_CsFetchBingRss(out, httpBuf.data(), httpBuf.size(), encoded, out.page,
                                    CH98_CS_MAX_RESULTS - out.itemCount);
            }
            break;
        case 3: /* DuckDuckGo */
            CH98_CsFetchDuckDuckGoApi(out, httpBuf.data(), httpBuf.size(), encoded, CH98_CS_MAX_RESULTS);
            if (out.itemCount < CH98_CS_MAX_RESULTS) {
                CH98_CsFetchBingRss(out, httpBuf.data(), httpBuf.size(), encoded, out.page,
                                    CH98_CS_MAX_RESULTS - out.itemCount);
            }
            if (out.itemCount < CH98_CS_MAX_RESULTS) {
                CH98_CsFetchWikipediaApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page,
                                         CH98_CS_MAX_RESULTS - out.itemCount);
            }
            break;
        case 4: /* Wikipedia */
            CH98_CsFetchWikipediaApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page, CH98_CS_MAX_RESULTS);
            break;
        case 5: /* Internet Archive */
            CH98_CsFetchArchiveOrgApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page, CH98_CS_MAX_RESULTS);
            break;
        case 6: /* GitHub Repositories */
            CH98_CsFetchGitHubApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page, CH98_CS_MAX_RESULTS);
            break;
        case 7: /* Hacker News */
            CH98_CsFetchHackerNewsApi(out, httpBuf.data(), httpBuf.size(), encoded, out.page, CH98_CS_MAX_RESULTS);
            break;
    }
}

static inline std::string CH98_HtmlEscapeUtf8(const std::string& s) {
    std::string out;
    out.reserve(s.size() + 16);
    for (char c : s) {
        switch (c) {
            case '&':  out += "&amp;";  break;
            case '<':  out += "&lt;";   break;
            case '>':  out += "&gt;";   break;
            case '"':  out += "&quot;"; break;
            case '\'': out += "&#39;";  break;
            default:   out.push_back(c); break;
        }
    }
    return out;
}

static inline std::wstring CH98_BuildCrummySearchHtml(const CH98_SearchResult& res) {
    char qEnc[512];
    CH98_CsUrlEncode(res.queryUtf8.c_str(), qEnc, sizeof(qEnc));
    std::string qEsc = CH98_HtmlEscapeUtf8(res.queryUtf8);
    const char* engLabel = CH98_CS_ENGINE_LABELS[res.engineIndex];

    std::string html;
    html.reserve(16384);
    html += "<!doctype html><html><head><meta charset='utf-8'>";
    html += "<title>CrummySearch: " + qEsc + "</title>";
    html += "<style>"
            "body{font-family:Tahoma,Arial,sans-serif;background:#ffffff;color:#111;margin:14px 18px;font-size:12px;}"
            ".hdr{background:#000080;color:#fff;padding:7px 10px;border:2px outset #dfdfdf;display:flex;justify-content:space-between;align-items:center;}"
            ".hdr b{font-size:14px;}"
            ".bar{background:#c0c0c0;border:2px outset #fff;padding:8px 10px;margin:8px 0;}"
            ".bar input{padding:3px 6px;width:46%;border:2px inset #808080;font-size:12px;}"
            ".bar select{padding:2px 4px;border:2px inset #808080;font-size:12px;background:#fff;}"
            ".btn{display:inline-block;padding:3px 10px;background:#c0c0c0;border:2px outset #fff;color:#000;text-decoration:none;font-weight:bold;font-size:11px;cursor:pointer;margin-right:4px;}"
            ".btn:active{border-style:inset;}"
            ".btn-act{background:#000080;color:#fff;border:2px inset #fff;}"
            ".engines{margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;}"
            "table{width:100%;border-collapse:collapse;margin-top:8px;border:2px inset #808080;}"
            "th{background:#c0c0c0;border:1px solid #808080;text-align:left;padding:4px 6px;font-size:11px;}"
            "td{border:1px solid #d4d0c8;padding:5px 6px;vertical-align:top;font-size:12px;}"
            "tr:nth-child(even){background:#f7f7f2;}"
            "tr:hover{background:#e8eefc;}"
            ".src{font-weight:bold;color:#000080;white-space:nowrap;font-size:11px;}"
            ".ttl{font-weight:bold;color:#0000cc;text-decoration:underline;}"
            ".url{color:#006600;font-size:11px;word-break:break-all;text-decoration:none;}"
            ".newtab{font-size:10px;color:#444;margin-left:6px;}"
            ".pager{margin-top:10px;display:flex;align-items:center;gap:8px;}"
            ".meta{font-size:11px;color:#444;margin-top:6px;}"
            "</style></head><body>";

    html += "<div class='hdr'><b>CrummySearch &mdash; Direct WinINet Multi-Engine Search</b>"
            "<span>Zero Ads &middot; ~5.2 KB Fixed Grid &middot; Page " + std::to_string(res.page) + "</span></div>";

    html += "<div class='bar'>"
            "<form method='GET' action='https://crummysearch.local/search' style='margin:0;display:flex;gap:6px;align-items:center;flex-wrap:wrap;'>"
            "<select name='engine'>";
    for (int i = 0; i < CH98_CS_ENGINE_COUNT; ++i) {
        html += "<option value='" + std::to_string(i) + "'";
        if (i == res.engineIndex) html += " selected";
        html += ">" + std::string(CH98_CS_ENGINE_LABELS[i]) + "</option>";
    }
    html += "</select>"
            "<input type='text' name='q' value='" + qEsc + "' placeholder='Search the web directly over WinINet HTTPS...' />"
            "<input type='hidden' name='page' value='1' />"
            "<button type='submit' class='btn'>Search</button>"
            "</form><div class='engines'>";
    for (int i = 0; i < CH98_CS_ENGINE_COUNT; ++i) {
        std::string cls = (i == res.engineIndex) ? "btn btn-act" : "btn";
        html += "<a class='" + cls + "' href='https://crummysearch.local/search?q=" + std::string(qEnc) +
                "&engine=" + std::to_string(i) + "&page=1'>" + std::string(CH98_CS_ENGINE_LABELS[i]) + "</a>";
    }
    html += "</div></div>";

    if (res.itemCount == 0) {
        html += "<div style='padding:14px;border:2px inset #808080;background:#fff8dc;'>"
                "<b>No results returned from " + std::string(engLabel) + "</b> for &ldquo;" + qEsc + "&rdquo;. "
                "Try another engine tab above or check your internet connection.</div>";
    } else {
        html += "<table><thead><tr>"
                "<th style='width:28px;'>#</th>"
                "<th style='width:90px;'>Engine</th>"
                "<th style='width:30%;'>Title</th>"
                "<th style='width:26%;'>URL</th>"
                "<th>Snippet</th>"
                "</tr></thead><tbody>";

        for (int i = 0; i < res.itemCount; ++i) {
            const CH98_SearchItem& it = res.items[i];
            std::string urlEsc = CH98_HtmlEscapeUtf8(it.url);
            html += "<tr>";
            html += "<td>" + std::to_string(it.rank) + "</td>";
            html += "<td class='src'>" + CH98_HtmlEscapeUtf8(it.source) + "</td>";
            html += "<td><a class='ttl' href='" + urlEsc + "'>" + CH98_HtmlEscapeUtf8(it.title) + "</a>"
                    "<a class='newtab' href='" + urlEsc + "' target='_blank'>[New Tab]</a></td>";
            html += "<td><a class='url' href='" + urlEsc + "'>" + urlEsc + "</a></td>";
            html += "<td>" + CH98_HtmlEscapeUtf8(it.snippet) + "</td>";
            html += "</tr>";
        }
        html += "</tbody></table>";
    }

    html += "<div class='pager'>";
    if (res.page > 1) {
        html += "<a class='btn' href='https://crummysearch.local/search?q=" + std::string(qEnc) +
                "&engine=" + std::to_string(res.engineIndex) + "&page=" + std::to_string(res.page - 1) +
                "'>&lt; Prev 10</a>";
    }
    if (res.itemCount > 0) {
        html += "<a class='btn' href='https://crummysearch.local/search?q=" + std::string(qEnc) +
                "&engine=" + std::to_string(res.engineIndex) + "&page=" + std::to_string(res.page + 1) +
                "'>Next 10 &gt;</a>";
    }
    html += "<span class='meta'>Engine: <b>" + std::string(engLabel) + "</b> &middot; Showing " +
            std::to_string(res.itemCount) + " results (Page " + std::to_string(res.page) + ")</span></div>";

    html += "</body></html>";
    return CH98_Utf8ToWide(html);
}

#endif /* CH98_CRUMMY_SEARCH_H */
