import type { BookmarkItem, TargetOsProfile } from '../types/browser';

import crummiumWin711Cpp from '../../win7_11/crummium98_win7_11.cpp?raw';
import win98ChromeH from '../../win7_11/win98_chrome.h?raw';
import crummySearchH from '../../win7_11/crummy_search.h?raw';
import crummiumBrowserRc from '../../win7_11/crummium98.rc?raw';
import crummiumSetupCpp from '../../win7_11/crummium98_setup.cpp?raw';
import crummiumSetupRc from '../../win7_11/crummium98_setup.rc?raw';
import startWin98ServerBat from '../../win7_11/start_win98_server.bat?raw';
import buildWin711Ps1 from '../../win7_11/build_win7_11.ps1?raw';
import buildWin711Bat from '../../win7_11/build_win7_11.bat?raw';
import win711Cmake from '../../win7_11/CMakeLists.txt?raw';
import readmeWin711Md from '../../win7_11/README_WIN7_11.md?raw';
import win711License from '../../win7_11/LICENSE?raw';
import legacyWin98Cpp from '../../legacy_win98/main_win98.cpp?raw';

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
    title: 'Beard Cage',
    url: 'https://www.youtube.com/watch?v=wYi24D9lHqc',
    category: 'YouTube Video',
    avgKb: 'Embed Stream',
    summary: 'Watch Beard Cage directly on YouTube inside Crummium 98.',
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
  { id: 'bm-9', title: 'Beard Cage', url: 'https://www.youtube.com/watch?v=wYi24D9lHqc', folder: 'Links' },
];

export const WIN7_11_SOURCE_FILES: NativeSourceFile[] = [
  {
    filename: 'crummium98_win7_11.cpp',
    path: 'win7_11/crummium98_win7_11.cpp',
    language: 'cpp',
    description:
      'Complete Win32 C++ browser for Windows 7 SP1–11 with File/Edit/View/Favorites/Tools/Help menu bar, classic Win98 graphical icon toolbar, embedded 2-ants-and-cookie app icon + Start Page graphic, editable Links bar, GPU toggle, and modern WebView2.',
    content: crummiumWin711Cpp,
  },
  {
    filename: 'win98_chrome.h',
    path: 'win7_11/win98_chrome.h',
    language: 'cpp',
    description:
      'Forces authentic Windows 98 window decorations (Win7–11) and walks the full WebView2 process tree via Toolhelp32 + PSAPI to measure & trim live OS RAM.',
    content: win98ChromeH,
  },
  {
    filename: 'crummy_search.h',
    path: 'win7_11/crummy_search.h',
    language: 'cpp',
    description:
      'Direct WinINet HTTPS multi-engine CrummySearch module (Bing RSS, Google News RSS, DuckDuckGo, Wikipedia, Internet Archive, GitHub, Hacker News) with ~5.2 KB result grid.',
    content: crummySearchH,
  },
  {
    filename: 'crummium98.rc',
    path: 'win7_11/crummium98.rc',
    language: 'rc',
    description:
      'Win32 resource script embedding crummium98.ico (2 ants & half-eaten cookie app icon) and crummium98_ants_cookie.jpg (Start Page pixel-art banner) into crummium98.exe.',
    content: crummiumBrowserRc,
  },
  {
    filename: 'crummium98_setup.cpp',
    path: 'win7_11/crummium98_setup.cpp',
    language: 'cpp',
    description:
      'Pure Win32 C++ Windows 98-style standalone installer (Crummium98Setup.exe) with selectable Browser, Win98 SE Companion Server, Firewall rules, Shortcuts, and Auto-Start.',
    content: crummiumSetupCpp,
  },
  {
    filename: 'crummium98_setup.rc',
    path: 'win7_11/crummium98_setup.rc',
    language: 'rc',
    description:
      'Win32 resource script embedding crummium98.ico, crummium98.exe, start_win98_server.bat, README_WIN7_11.md, and LICENSE directly inside Crummium98Setup.exe.',
    content: crummiumSetupRc,
  },
  {
    filename: 'start_win98_server.bat',
    path: 'win7_11/start_win98_server.bat',
    language: 'batch',
    description:
      'Companion server launcher installed on a modern PC when the user checks "Win98 SE Companion Proxy Server" in Crummium98Setup.exe.',
    content: startWin98ServerBat,
  },
  {
    filename: 'build_win7_11.ps1',
    path: 'win7_11/build_win7_11.ps1',
    language: 'powershell',
    description:
      'PowerShell Visual Studio Community build script: auto-locates VS Community (vcvars64.bat), downloads WebView2 SDK if missing, and compiles crummium98.exe + Crummium98Setup.exe.',
    content: buildWin711Ps1,
  },
  {
    filename: 'build_win7_11.bat',
    path: 'win7_11/build_win7_11.bat',
    language: 'batch',
    description:
      'Double-click Visual Studio Community launcher that invokes build_win7_11.ps1 (with direct cl.exe/rc.exe fallback) to compile crummium98.exe and Crummium98Setup.exe.',
    content: buildWin711Bat,
  },
  {
    filename: 'CMakeLists.txt',
    path: 'win7_11/CMakeLists.txt',
    language: 'cmake',
    description:
      'CMake project file that builds BOTH crummium98.exe (with icons) and the standalone pure Win32 C++ installer Crummium98Setup.exe.',
    content: win711Cmake,
  },
  {
    filename: 'README_WIN7_11.md',
    path: 'win7_11/README_WIN7_11.md',
    language: 'markdown',
    description:
      'Complete build & installer guide for Crummium 98 Browser and the custom pure Win32 Crummium98Setup.exe installer.',
    content: readmeWin711Md,
  },
  {
    filename: 'LICENSE',
    path: 'win7_11/LICENSE',
    language: 'text',
    description:
      'GNU General Public License v3.0 (GPL-3.0-or-later) crediting Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!',
    content: win711License,
  },
];

export const LEGACY_WIN98_SOURCE_FILES: NativeSourceFile[] = [
  {
    filename: 'main_win98.cpp',
    path: 'legacy_win98/main_win98.cpp',
    language: 'cpp',
    description:
      'Legacy Windows 98 SE x86 entry point (SUBSYSTEM:WINDOWS,4.00) targeting single-process WebKit1 Lite for low-RAM text/HTML browsing.',
    content: legacyWin98Cpp,
  },
];

// Keep backwards-compatible export names
export const OS_COMPATIBILITY_MATRIX = WIN7_11_COMPAT_MATRIX;
export const NATIVE_SOURCE_FILES = WIN7_11_SOURCE_FILES;
