import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AboutDialogContent,
  InternetOptionsContent,
  RamMonitorContent,
} from './components/Dialogs';
import { InternalPages } from './components/InternalPages';
import { Taskbar } from './components/Taskbar';
import { WebPageView } from './components/WebPageView';
import {
  BackIcon,
  ComputerIcon,
  CrummyHuntIcon,
  FavoritesIcon,
  ForwardIcon,
  HistoryIcon,
  HomeIcon,
  PadlockIcon,
  PageDocIcon,
  RamChipIcon,
  RefreshIcon,
  SettingsIcon,
  SourceCodeIcon,
  StopIcon,
} from './components/Win98Icons';
import { Win98Window } from './components/Win98Window';
import { DEFAULT_BOOKMARKS, OS_COMPATIBILITY_MATRIX } from './data/nativeSourceKit';
import type {
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  ColorSchemeId,
  FetchedPageData,
  HistoryRecord,
  RenderMode,
  SearchResultItem,
  TargetOsProfile,
  WindowState,
} from './types/browser';

const STORAGE_KEYS = {
  bookmarks: 'crummyhunt98_bookmarks_v1',
  history: 'crummyhunt98_history_v1',
  settings: 'crummyhunt98_settings_v1',
};

const DEFAULT_SETTINGS: BrowserSettings = {
  edition: 'win7-11',
  minimalGui: true,
  homePage: 'about:home',
  renderMode: 'lite',
  loadImages: true,
  blockScriptsAndTrackers: true,
  disableJsJit: true,
  singleProcessWebKit: true,
  gpuAcceleration: false,
  maxCacheMb: 16,
  pageFont: 'serif',
  zoomPercent: 100,
  showFavoritesBar: true,
  targetOs: 'win11',
  colorScheme: 'win98-standard',
};

const COLOR_SCHEMES: Record<
  ColorSchemeId,
  { desktop: string; titleStart: string; titleEnd: string; face: string }
> = {
  'win98-standard': {
    desktop: '#008080',
    titleStart: '#000080',
    titleEnd: '#1084d0',
    face: '#c0c0c0',
  },
  'win2000-slate': {
    desktop: '#3a6ea5',
    titleStart: '#0a246a',
    titleEnd: '#a6caf0',
    face: '#d4d0c8',
  },
  'rainy-day': {
    desktop: '#4f657d',
    titleStart: '#4b5c6b',
    titleEnd: '#8ca0b3',
    face: '#c4c8cc',
  },
  'high-contrast': {
    desktop: '#000033',
    titleStart: '#000000',
    titleEnd: '#000080',
    face: '#d8d8d8',
  },
};

const INTERNAL_PAGE_TITLES: Record<string, string> = {
  'about:home': 'Crummium 98: The Crummiest Browser Ever Made!',
  'about:blank': 'Blank Page',
  'about:memory': 'RAM & Suspension Profiler',
  'about:source': 'Win7–11 Native C++ Build Kit',
  'about:compat': 'Windows 7–11 Compatibility Matrix',
  'about:win98-server': 'Win98 SE Companion Server Setup Guide',
  'about:license': 'GNU GPL v3.0 License — Crummium 98',
  'about:favorites': 'Organize Favorites',
  'about:history': 'Browsing History',
};

const ADDRESS_PRESETS = [
  { label: 'Crummium 98 Start', url: 'about:home' },
  { label: 'Win98 SE Modern-Web Server Setup Guide', url: 'about:win98-server' },
  { label: 'YouTube — Play HD Test Video', url: 'https://www.youtube.com/watch?v=YE7VzlLtp-4' },
  { label: 'YouTube Hub (Paste Any Video URL)', url: 'https://www.youtube.com' },
  { label: 'Facebook.com (Win7–11 Native Target)', url: 'https://www.facebook.com' },
  { label: 'BibleGateway.com', url: 'https://www.biblegateway.com' },
  { label: 'afr.net (American Family Radio)', url: 'https://afr.net' },
  { label: 'Win7–11 C++ Source & Build Kit', url: 'about:source' },
  { label: 'Windows 7–11 RAM & Compat Matrix', url: 'about:compat' },
  { label: 'Memory & Suspension Profiler', url: 'about:memory' },
  { label: 'GNU GPL v3.0 License & Credits', url: 'about:license' },
  { label: 'Beard Cage', url: 'https://www.youtube.com/watch?v=wYi24D9lHqc' },
];

function extractYoutubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) return vParam;
      const match = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
      if (match) return match[1];
    }
  } catch {
    return null;
  }
  return null;
}

function detectSpecialHost(rawUrl: string): 'facebook' | 'youtube-home' | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'facebook.com' || host === 'm.facebook.com' || host === 'fb.com' || host === 'web.facebook.com') {
      return 'facebook';
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      return 'youtube-home';
    }
  } catch {
    return null;
  }
  return null;
}

function createTab(url: string): BrowserTab {
  const normalized = url || 'about:home';
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    url: normalized,
    title: INTERNAL_PAGE_TITLES[normalized] || normalized,
    loading: false,
    error: null,
    pageData: null,
    searchResults: null,
    youtubeVideo: null,
    nativeBridgeSite: null,
    history: [normalized],
    historyIndex: 0,
    ramMb: normalized.startsWith('about:') ? 1.8 : 2.6,
    discarded: false,
  };
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function loadArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

type MenuName = 'file' | 'edit' | 'view' | 'favorites' | 'tools' | 'help' | null;

export default function App() {
  const [settings, setSettings] = useState<BrowserSettings>(() =>
    loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => {
    let loaded = loadArray(STORAGE_KEYS.bookmarks, DEFAULT_BOOKMARKS);
    try {
      const migrationKeyV1 = 'crummyhunt98_migrated_no_webkit_link_v1';
      if (!localStorage.getItem(migrationKeyV1)) {
        localStorage.setItem(migrationKeyV1, '1');
        loaded = loaded.filter(
          (b) =>
            !(
              b.url.toLowerCase().includes('wikipedia.org/wiki/webkit') ||
              b.title.toLowerCase().includes('webkit')
            )
        );
      }
      const migrationKeyV2 = 'crummyhunt98_migrated_crummium_links_v2';
      if (!localStorage.getItem(migrationKeyV2)) {
        localStorage.setItem(migrationKeyV2, '1');
        loaded = loaded.map((b) => {
          const tLower = b.title.toLowerCase();
          const uLower = b.url.toLowerCase();
          if (
            uLower === 'about:home' &&
            (tLower.includes('crummyhunt') || tLower === 'start page')
          ) {
            return { ...b, title: 'Crummium 98 Start' };
          }
          if (uLower.includes('news.ycombinator.com') || tLower === 'hacker news') {
            return { ...b, title: 'BibleGateway.com', url: 'https://www.biblegateway.com' };
          }
          if (uLower.includes('lite.cnn.com') || tLower === 'cnn lite') {
            return { ...b, title: 'afr.net', url: 'https://afr.net' };
          }
          return b;
        });
      }
      const migrationKeyV3 = 'crummyhunt98_migrated_beard_cage_v3';
      if (!localStorage.getItem(migrationKeyV3)) {
        localStorage.setItem(migrationKeyV3, '1');
        loaded = loaded.map((b) =>
          b.url.toLowerCase().includes('example.com')
            ? { ...b, title: 'Beard Cage', url: 'https://www.youtube.com/watch?v=wYi24D9lHqc' }
            : b
        );
        if (!loaded.some((b) => b.url.includes('wYi24D9lHqc'))) {
          loaded.push({
            id: 'bm-9',
            title: 'Beard Cage',
            url: 'https://www.youtube.com/watch?v=wYi24D9lHqc',
            folder: 'Links',
          });
        }
      }
    } catch {
      // Ignore storage restrictions
    }
    return loaded;
  });
  const [history, setHistory] = useState<HistoryRecord[]>(() =>
    loadArray(STORAGE_KEYS.history, [])
  );

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createTab('about:home')]);
  const [activeTabId, setActiveTabId] = useState<string>(() => '');
  const [addressMode, setAddressMode] = useState<'address' | 'crummysearch'>('address');
  const [addressInput, setAddressInput] = useState('about:home');
  const [presetDropdownOpen, setPresetDropdownOpen] = useState(false);
  const [linksEditorOpen, setLinksEditorOpen] = useState(false);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [openMenu, setOpenMenu] = useState<MenuName>(null);
  const [hoverUrl, setHoverUrl] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [ramHistory, setRamHistory] = useState<number[]>([26.4, 26.4, 26.4, 26.4, 26.4, 26.4]);
  const [liveJsHeapMb, setLiveJsHeapMb] = useState<number | null>(() => {
    const perf = performance as Performance & { memory?: { usedJSHeapSize?: number } };
    return typeof perf.memory?.usedJSHeapSize === 'number'
      ? Number((perf.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1))
      : null;
  });

  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const nextZRef = useRef(20);

  const [windows, setWindows] = useState<WindowState[]>(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const browserW = Math.min(1260, Math.max(760, vw - 116));
    const browserH = Math.min(820, Math.max(520, vh - 58));
    return [
      {
        id: 'browser',
        title: 'Crummium 98: The Crummiest Browser Ever Made!',
        open: true,
        minimized: false,
        maximized: vw < 900,
        x: Math.max(8, Math.min(96, vw - browserW - 12)),
        y: 12,
        width: browserW,
        height: browserH,
        zIndex: 15,
      },
      {
        id: 'ram-monitor',
        title: 'System Monitor — Crummium 98 RAM',
        open: false,
        minimized: false,
        maximized: false,
        x: Math.max(40, vw - 440),
        y: 64,
        width: 400,
        height: 270,
        zIndex: 16,
      },
      {
        id: 'options',
        title: 'Preferences',
        open: false,
        minimized: false,
        maximized: false,
        x: Math.max(60, Math.round(vw / 2 - 230)),
        y: 88,
        width: 460,
        height: 410,
        zIndex: 17,
      },
      {
        id: 'about',
        title: 'About Crummium 98',
        open: false,
        minimized: false,
        maximized: false,
        x: Math.max(60, Math.round(vw / 2 - 205)),
        y: 120,
        width: 410,
        height: 275,
        zIndex: 18,
      },
    ];
  });

  const [activeWindowId, setActiveWindowId] = useState<WindowState['id'] | null>('browser');

  // Ensure activeTabId always points to a valid tab
  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  useEffect(() => {
    if (!activeTabId && tabs[0]) {
      setActiveTabId(tabs[0].id);
    }
  }, [activeTabId, tabs]);

  // Persist user data
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // Ignore quota errors
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history.slice(0, 150)));
    } catch {
      // Ignore quota errors
    }
  }, [history]);

  // Sample real Chromium JS heap for this web shell when exposed by the browser
  useEffect(() => {
    const readHeap = () => {
      const perf = performance as Performance & { memory?: { usedJSHeapSize?: number } };
      if (typeof perf.memory?.usedJSHeapSize === 'number') {
        setLiveJsHeapMb(Number((perf.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)));
      }
    };
    readHeap();
    const id = window.setInterval(readHeap, 2000);
    return () => window.clearInterval(id);
  }, []);

  // Compute realistic native Win98 shell + engine base working set (modeled in web preview)
  const baseEngineRamMb = useMemo(() => {
    const osProfile = OS_COMPATIBILITY_MATRIX.find((o) => o.id === settings.targetOs);
    const baseByOs =
      osProfile?.id === 'win98se'
        ? 15.2
        : osProfile?.id === 'win2000'
        ? 16.4
        : osProfile?.id === 'winxp'
        ? 17.5
        : osProfile?.id === 'win7'
        ? 22.8
        : osProfile?.id === 'win10'
        ? 24.4
        : 25.2;
    const jitOverhead = settings.disableJsJit ? 0 : 6.5;
    const multiProcOverhead = settings.singleProcessWebKit ? 0 : Math.max(0, tabs.length - 1) * 14.0;
    const gpuOverhead = settings.gpuAcceleration ? 26.0 : 0;
    const cacheOverhead = settings.maxCacheMb * 0.25;
    return Number((baseByOs + jitOverhead + multiProcOverhead + gpuOverhead + cacheOverhead).toFixed(1));
  }, [settings.targetOs, settings.disableJsJit, settings.singleProcessWebKit, settings.gpuAcceleration, settings.maxCacheMb, tabs.length]);

  const videoPlayerRamMb = useMemo(() => {
    const sum = tabs.reduce((acc, t) => acc + (!t.discarded && t.youtubeVideo ? t.ramMb : 0), 0);
    return Number(sum.toFixed(1));
  }, [tabs]);

  const hasYoutubeActive = videoPlayerRamMb > 0;

  const totalRamMb = useMemo(() => {
    const tabSum = tabs.reduce((sum, t) => sum + (t.discarded ? 0.4 : t.ramMb), 0);
    const imgSavings = settings.loadImages ? 0 : tabs.filter((t) => t.pageData).length * 0.7;
    return Number(Math.max(14.5, baseEngineRamMb + tabSum - imgSavings).toFixed(1));
  }, [tabs, baseEngineRamMb, settings.loadImages]);

  // Sample RAM history for System Monitor graph
  useEffect(() => {
    setRamHistory((prev) => [...prev.slice(-29), totalRamMb]);
  }, [totalRamMb]);

  // Keep browser window title synced with active tab
  useEffect(() => {
    if (!activeTab) return;
    if (addressMode === 'crummysearch' && activeTab.searchResults) {
      setAddressInput(activeTab.searchResults.query);
    } else if (addressMode === 'address') {
      setAddressInput(activeTab.url);
    }
    const nextTitle =
      activeTab.url === 'about:home'
        ? 'Crummium 98: The Crummiest Browser Ever Made!'
        : `${activeTab.title} - Crummium 98`;
    setWindows((prev) =>
      prev.map((w) => (w.id === 'browser' ? { ...w, title: nextTitle } : w))
    );
  }, [activeTab?.id, activeTab?.url, activeTab?.title, activeTab?.searchResults, addressMode]);

  // Close menus on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-menubar]')) {
        setOpenMenu(null);
      }
      if (!target.closest('[data-address-presets]')) {
        setPresetDropdownOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  const focusWindow = useCallback((id: WindowState['id']) => {
    nextZRef.current += 1;
    const z = nextZRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, open: true, minimized: false, zIndex: z } : w))
    );
    setActiveWindowId(id);
  }, []);

  const openWindow = useCallback(
    (id: WindowState['id']) => {
      focusWindow(id);
    },
    [focusWindow]
  );

  const selectWindowFromTaskbar = useCallback(
    (id: WindowState['id']) => {
      const target = windows.find((w) => w.id === id);
      if (!target) return;
      if (activeWindowId === id && !target.minimized) {
        setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
        setActiveWindowId(null);
      } else {
        focusWindow(id);
      }
    },
    [windows, activeWindowId, focusWindow]
  );

  const closeWindow = useCallback((id: WindowState['id']) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, open: false } : w)));
    setActiveWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const minimizeWindow = useCallback((id: WindowState['id']) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
    setActiveWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const toggleMaximizeWindow = useCallback((id: WindowState['id']) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w)));
  }, []);

  const moveWindow = useCallback((id: WindowState['id'], x: number, y: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  }, []);

  const resizeWindow = useCallback((id: WindowState['id'], width: number, height: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, width, height } : w)));
  }, []);

  const recordHistory = useCallback((title: string, url: string) => {
    if (url.startsWith('about:')) return;
    setHistory((prev) => [
      {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        url,
        visitedAt: new Date().toISOString(),
      },
      ...prev.filter((h) => h.url !== url).slice(0, 149),
    ]);
  }, []);

  const loadIntoTab = useCallback(
    async (tabId: string, rawDestination: string, pushHistory = true) => {
      const dest = rawDestination.trim() || 'about:home';

      // Cancel any in-flight fetch on this tab
      const existingCtrl = abortControllersRef.current.get(tabId);
      if (existingCtrl) {
        existingCtrl.abort();
        abortControllersRef.current.delete(tabId);
      }

      // Internal about: pages
      if (dest.toLowerCase().startsWith('about:')) {
        const normalized = dest.toLowerCase();
        const title = INTERNAL_PAGE_TITLES[normalized] || normalized;
        setTabs((prev) =>
          prev.map((t) => {
            if (t.id !== tabId) return t;
            const nextHistory = pushHistory
              ? [...t.history.slice(0, t.historyIndex + 1), normalized]
              : t.history;
            const nextIdx = pushHistory ? nextHistory.length - 1 : t.historyIndex;
            return {
              ...t,
              url: normalized,
              title,
              loading: false,
              error: null,
              pageData: null,
              searchResults: null,
              youtubeVideo: null,
              nativeBridgeSite: null,
              history: nextHistory,
              historyIndex: nextIdx,
              ramMb: 1.8,
              discarded: false,
            };
          })
        );
        return;
      }

      // CrummySearch / search pseudo-protocol: search:<query> or crummysearch:<engine>:<page>:<query>
      if (dest.startsWith('search:') || dest.startsWith('crummysearch:')) {
        let query = '';
        let engine = 0;
        let page = 1;
        if (dest.startsWith('crummysearch:')) {
          const rest = dest.slice('crummysearch:'.length);
          const m = rest.match(/^(\d+):(\d+):([\s\S]+)$/);
          if (m) {
            engine = Math.max(0, Math.min(7, Number.parseInt(m[1], 10) || 0));
            page = Math.max(1, Number.parseInt(m[2], 10) || 1);
            query = m[3].trim();
          } else {
            query = rest.trim();
          }
        } else {
          query = dest.slice(7).trim();
        }
        const canonicalDest = `crummysearch:${engine}:${page}:${query}`;
        const ctrl = new AbortController();
        abortControllersRef.current.set(tabId, ctrl);

        setTabs((prev) =>
          prev.map((t) => {
            if (t.id !== tabId) return t;
            const nextHistory = pushHistory
              ? [...t.history.slice(0, t.historyIndex + 1), canonicalDest]
              : t.history;
            return {
              ...t,
              url: canonicalDest,
              title: `CrummySearch: ${query}`,
              loading: true,
              error: null,
              pageData: null,
              searchResults: null,
              youtubeVideo: null,
              nativeBridgeSite: null,
              history: nextHistory,
              historyIndex: pushHistory ? nextHistory.length - 1 : t.historyIndex,
              discarded: false,
            };
          })
        );

        try {
          const resp = await fetch(
            `/api/search?q=${encodeURIComponent(query)}&engine=${engine}&page=${page}`,
            { signal: ctrl.signal }
          );
          const data = (await resp.json()) as {
            query?: string;
            engine?: number;
            page?: number;
            results?: SearchResultItem[];
            error?: string;
          };
          if (!resp.ok || data.error) {
            throw new Error(data.error || `CrummySearch failed (HTTP ${resp.status})`);
          }
          setTabs((prev) =>
            prev.map((t) =>
              t.id === tabId
                ? {
                    ...t,
                    loading: false,
                    searchResults: {
                      query: data.query || query,
                      engine: typeof data.engine === 'number' ? data.engine : engine,
                      page: typeof data.page === 'number' ? data.page : page,
                      results: data.results || [],
                    },
                    ramMb: 2.3,
                  }
                : t
            )
          );
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
          const msg = err instanceof Error ? err.message : 'CrummySearch failed.';
          setTabs((prev) =>
            prev.map((t) => (t.id === tabId ? { ...t, loading: false, error: msg } : t))
          );
        } finally {
          abortControllersRef.current.delete(tabId);
        }
        return;
      }

      // Standard http(s) URL
      const normalizedUrl = /^https?:\/\//i.test(dest) ? dest : `https://${dest}`;

      // Check for direct playable YouTube video link
      const ytId = extractYoutubeVideoId(normalizedUrl);
      if (ytId) {
        const ctrl = new AbortController();
        abortControllersRef.current.set(tabId, ctrl);
        setTabs((prev) =>
          prev.map((t) => {
            if (t.id !== tabId) return t;
            const nextHistory = pushHistory
              ? [...t.history.slice(0, t.historyIndex + 1), normalizedUrl]
              : t.history;
            return {
              ...t,
              url: normalizedUrl,
              title: `YouTube (${ytId})`,
              loading: true,
              error: null,
              pageData: null,
              searchResults: null,
              youtubeVideo: {
                videoId: ytId,
                title: `YouTube Video (${ytId})`,
                author: 'YouTube',
                originalUrl: normalizedUrl,
              },
              nativeBridgeSite: null,
              history: nextHistory,
              historyIndex: pushHistory ? nextHistory.length - 1 : t.historyIndex,
              // Modeled Win7-11 WebView2 HTML5 video decoder + GPU buffer + YouTube player working set
              ramMb: 134.0,
              discarded: false,
            };
          })
        );

        try {
          const resp = await fetch(`/api/youtube-info?v=${encodeURIComponent(ytId)}`, {
            signal: ctrl.signal,
          });
          const info = (await resp.json()) as { title?: string; author?: string };
          const title = info.title || `YouTube Video (${ytId})`;
          const author = info.author || 'YouTube';
          setTabs((prev) =>
            prev.map((t) =>
              t.id === tabId
                ? {
                    ...t,
                    title,
                    loading: false,
                    youtubeVideo: {
                      videoId: ytId,
                      title,
                      author,
                      originalUrl: normalizedUrl,
                    },
                  }
                : t
            )
          );
          recordHistory(title, normalizedUrl);
        } catch {
          setTabs((prev) =>
            prev.map((t) => (t.id === tabId ? { ...t, loading: false } : t))
          );
        } finally {
          abortControllersRef.current.delete(tabId);
        }
        return;
      }

      // Check for YouTube homepage or Facebook target
      const specialSite = detectSpecialHost(normalizedUrl);
      if (specialSite) {
        const title =
          specialSite === 'facebook'
            ? 'Facebook.com — Win7–11 Native Target'
            : 'YouTube — Stripped Playback Hub';
        setTabs((prev) =>
          prev.map((t) => {
            if (t.id !== tabId) return t;
            const nextHistory = pushHistory
              ? [...t.history.slice(0, t.historyIndex + 1), normalizedUrl]
              : t.history;
            return {
              ...t,
              url: normalizedUrl,
              title,
              loading: false,
              error: null,
              pageData: null,
              searchResults: null,
              youtubeVideo: null,
              nativeBridgeSite: specialSite,
              history: nextHistory,
              historyIndex: pushHistory ? nextHistory.length - 1 : t.historyIndex,
              ramMb: 2.2,
              discarded: false,
            };
          })
        );
        recordHistory(title, normalizedUrl);
        return;
      }

      // Fetch public page through hardened /api/browse proxy
      const ctrl = new AbortController();
      abortControllersRef.current.set(tabId, ctrl);

      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== tabId) return t;
          const nextHistory = pushHistory
            ? [...t.history.slice(0, t.historyIndex + 1), normalizedUrl]
            : t.history;
          return {
            ...t,
            url: normalizedUrl,
            title: normalizedUrl,
            loading: true,
            error: null,
            searchResults: null,
            youtubeVideo: null,
            nativeBridgeSite: null,
            history: nextHistory,
            historyIndex: pushHistory ? nextHistory.length - 1 : t.historyIndex,
            discarded: false,
          };
        })
      );

      try {
        const resp = await fetch(
          `/api/browse?url=${encodeURIComponent(normalizedUrl)}&images=${settings.loadImages ? '1' : '0'}`,
          { signal: ctrl.signal }
        );
        const data = (await resp.json()) as FetchedPageData & { error?: string };
        if (!resp.ok || data.error) {
          throw new Error(data.error || `Server returned HTTP ${resp.status}`);
        }

        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId
              ? {
                  ...t,
                  url: data.finalUrl || normalizedUrl,
                  title: data.title || normalizedUrl,
                  loading: false,
                  error: null,
                  pageData: data,
                  ramMb: data.estimatedRamMb,
                  discarded: false,
                }
              : t
          )
        );
        recordHistory(data.title || normalizedUrl, data.finalUrl || normalizedUrl);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        const msg = err instanceof Error ? err.message : 'Unable to load page.';
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId ? { ...t, loading: false, error: msg, pageData: null } : t
          )
        );
      } finally {
        abortControllersRef.current.delete(tabId);
      }
    },
    [settings.loadImages, recordHistory]
  );

  const navigateActiveTab = useCallback(
    (destination: string) => {
      if (!activeTab) return;
      focusWindow('browser');
      void loadIntoTab(activeTab.id, destination, true);
    },
    [activeTab, focusWindow, loadIntoTab]
  );

  const handleAddressModeChange = (nextMode: 'address' | 'crummysearch') => {
    setAddressMode(nextMode);
    setPresetDropdownOpen(false);
    if (nextMode === 'crummysearch') {
      if (activeTab?.searchResults) {
        setAddressInput(activeTab.searchResults.query);
      } else {
        setAddressInput('');
      }
      flashNotice('CrummySearch mode: type a query and press Enter (multi-engine direct search)');
    } else if (activeTab) {
      setAddressInput(activeTab.url);
      flashNotice('Address mode: type a URL and press Enter');
    }
    window.setTimeout(() => {
      const el = document.getElementById('ch98-url-bar') as HTMLInputElement | null;
      el?.focus();
      el?.select();
    }, 0);
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = addressInput.trim();
    if (!raw) return;
    setPresetDropdownOpen(false);
    if (addressMode === 'crummysearch') {
      const currentEngine = activeTab?.searchResults?.engine ?? 0;
      navigateActiveTab(`crummysearch:${currentEngine}:1:${raw}`);
      return;
    }
    if (
      /^about:/i.test(raw) ||
      /^https?:\/\//i.test(raw) ||
      /^search:/i.test(raw) ||
      /^crummysearch:/i.test(raw) ||
      (raw.includes('.') && !raw.includes(' '))
    ) {
      navigateActiveTab(raw);
    } else {
      navigateActiveTab(`crummysearch:0:1:${raw}`);
    }
  };

  const handleBack = () => {
    if (!activeTab || activeTab.historyIndex <= 0) return;
    const prevIndex = activeTab.historyIndex - 1;
    const prevUrl = activeTab.history[prevIndex];
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, historyIndex: prevIndex } : t))
    );
    void loadIntoTab(activeTab.id, prevUrl, false);
  };

  const handleForward = () => {
    if (!activeTab || activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIndex = activeTab.historyIndex + 1;
    const nextUrl = activeTab.history[nextIndex];
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, historyIndex: nextIndex } : t))
    );
    void loadIntoTab(activeTab.id, nextUrl, false);
  };

  const handleStop = () => {
    if (!activeTab) return;
    const ctrl = abortControllersRef.current.get(activeTab.id);
    if (ctrl) {
      ctrl.abort();
      abortControllersRef.current.delete(activeTab.id);
    }
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, loading: false } : t))
    );
    flashNotice('Stopped loading.');
  };

  const handleRefresh = () => {
    if (!activeTab) return;
    void loadIntoTab(activeTab.id, activeTab.url, false);
  };

  const handleNewTab = (initialUrl = 'about:home') => {
    const nt = createTab(initialUrl);
    setTabs((prev) => [...prev, nt]);
    setActiveTabId(nt.id);
    if (!initialUrl.startsWith('about:')) {
      void loadIntoTab(nt.id, initialUrl, false);
    }
  };

  const handleCloseTab = (tabId: string) => {
    const ctrl = abortControllersRef.current.get(tabId);
    if (ctrl) {
      ctrl.abort();
      abortControllersRef.current.delete(tabId);
    }
    setTabs((prev) => {
      if (prev.length <= 1) {
        const fresh = createTab('about:home');
        setActiveTabId(fresh.id);
        return [fresh];
      }
      const idx = prev.findIndex((t) => t.id === tabId);
      const next = prev.filter((t) => t.id !== tabId);
      if (activeTabId === tabId) {
        const fallback = next[Math.max(0, idx - 1)] ?? next[0];
        setActiveTabId(fallback.id);
      }
      return next;
    });
  };

  const handleDiscardTab = (tabId: string) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId
          ? {
              ...t,
              discarded: true,
              pageData: t.id === activeTab?.id ? t.pageData : null,
              ramMb: 0.4,
            }
          : t
      )
    );
    flashNotice('Discarded tab DOM heap to reclaim RAM.');
  };

  const handleTrimRam = () => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab?.id
          ? {
              ...t,
              ramMb: t.youtubeVideo
                ? Number(Math.max(92.0, t.ramMb * 0.72).toFixed(1))
                : Number(Math.max(1.4, t.ramMb * 0.72).toFixed(1)),
            }
          : { ...t, discarded: true, pageData: null, ramMb: 0.4 }
      )
    );
    flashNotice('Trimmed working set & suspended inactive tabs.');
  };

  const sanitizeBookmarkUrl = (rawUrl: string): string => {
    const trimmed = rawUrl.trim();
    const lower = trimmed.toLowerCase();
    if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('about:')) {
      return trimmed;
    }
    return `https://${trimmed.replace(/^[a-z][a-z0-9+.-]*:/i, '')}`;
  };

  const handleAddBookmark = (title: string, url: string) => {
    const cleanTitle = title.trim();
    const cleanUrl = sanitizeBookmarkUrl(url);
    if (!cleanTitle || !cleanUrl) return;
    setBookmarks((prev) => [
      ...prev,
      { id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: cleanTitle, url: cleanUrl, folder: 'Links' },
    ]);
    flashNotice(`Added "${cleanTitle}" to Links bar.`);
  };

  const handleUpdateBookmark = (id: string, title: string, url: string) => {
    const cleanTitle = title.trim();
    const cleanUrl = sanitizeBookmarkUrl(url);
    if (!cleanTitle || !cleanUrl) return;
    setBookmarks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, title: cleanTitle, url: cleanUrl } : b))
    );
  };

  const handleMoveBookmark = (id: string, direction: -1 | 1) => {
    setBookmarks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleResetDefaultBookmarks = () => {
    setBookmarks(DEFAULT_BOOKMARKS);
    flashNotice('Restored default Links bar items.');
  };

  const handleBookmarkCurrent = () => {
    if (!activeTab) return;
    if (bookmarks.some((b) => b.url === activeTab.url)) {
      flashNotice('This page is already in Links.');
      return;
    }
    handleAddBookmark(activeTab.title.slice(0, 40), activeTab.url);
  };

  const updateSettings = (patch: Partial<BrowserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleGpu = () => {
    const next = !settings.gpuAcceleration;
    updateSettings({ gpuAcceleration: next });
    flashNotice(
      next
        ? 'GPU enabled — hardware compositing & YouTube decode active (+26 MB GPU process).'
        : 'GPU disabled — software CPU compositing active for lowest RAM.'
    );
  };

  const activeScheme = COLOR_SCHEMES[settings.colorScheme] ?? COLOR_SCHEMES['win98-standard'];
  const activeOsRow =
    OS_COMPATIBILITY_MATRIX.find((o) => o.id === settings.targetOs) ?? OS_COMPATIBILITY_MATRIX[0];

  const browserWin = windows.find((w) => w.id === 'browser')!;
  const ramWin = windows.find((w) => w.id === 'ram-monitor')!;
  const optionsWin = windows.find((w) => w.id === 'options')!;
  const aboutWin = windows.find((w) => w.id === 'about')!;

  const canGoBack = Boolean(activeTab && activeTab.historyIndex > 0);
  const canGoForward = Boolean(
    activeTab && activeTab.historyIndex < activeTab.history.length - 1
  );

  return (
    <div
      className="relative w-screen h-screen overflow-hidden"
      style={
        {
          backgroundColor: activeScheme.desktop,
          '--win98-face': activeScheme.face,
          '--win98-title-active-start': activeScheme.titleStart,
          '--win98-title-active-end': activeScheme.titleEnd,
        } as React.CSSProperties
      }
    >
      {/* Classic Windows 98 Desktop Shortcut Icons */}
      <div className="absolute top-3 left-3 flex flex-col gap-3 z-[1]">
        {[
          {
            label: 'Crummium 98',
            icon: <CrummyHuntIcon size={32} />,
            action: () => openWindow('browser'),
          },
          {
            label: 'RAM Monitor',
            icon: <RamChipIcon size={32} />,
            action: () => openWindow('ram-monitor'),
          },
          {
            label: 'Win98–11 Source',
            icon: <SourceCodeIcon size={32} />,
            action: () => {
              openWindow('browser');
              navigateActiveTab('about:source');
            },
          },
          {
            label: 'Compatibility',
            icon: <ComputerIcon size={32} />,
            action: () => {
              openWindow('browser');
              navigateActiveTab('about:compat');
            },
          },
          {
            label: 'Internet Options',
            icon: <SettingsIcon size={32} />,
            action: () => openWindow('options'),
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="w-[74px] flex flex-col items-center gap-1 p-1 text-white hover:bg-[#000080]/55 focus:bg-[#000080]/75 focus:outline focus:outline-1 focus:outline-dotted focus:outline-white cursor-pointer"
          >
            <span>{item.icon}</span>
            <span
              className="text-[11px] leading-[1.2] text-center break-words"
              style={{ textShadow: '1px 1px 0 #000000' }}
            >
              {item.label}
            </span>
          </button>
        ))}
      </div>

      {/* Primary Window: CrummyHunt 98 Browser */}
      <Win98Window
        win={browserWin}
        active={activeWindowId === 'browser'}
        icon={<CrummyHuntIcon size={15} />}
        onFocus={() => focusWindow('browser')}
        onClose={() => closeWindow('browser')}
        onMinimize={() => minimizeWindow('browser')}
        onToggleMaximize={() => toggleMaximizeWindow('browser')}
        onMove={(x, y) => moveWindow('browser', x, y)}
        onResize={(w, h) => resizeWindow('browser', w, h)}
      >
        {/* Stripped Ultra-Minimal 1-Row Win98 GUI (matching crummyhunt98_win7_11.cpp) OR Full Win98 Chrome */}
        {settings.minimalGui ? (
          <form
            onSubmit={handleAddressSubmit}
            className="flex items-center gap-1 px-1.5 py-1 bg-[#c0c0c0] border-b border-[#808080] shrink-0"
          >
            <button
              type="button"
              disabled={!canGoBack}
              onClick={handleBack}
              title="Back"
              className="win98-btn w-[24px] h-[22px] text-[11px] font-bold shrink-0"
            >
              &lt;
            </button>
            <button
              type="button"
              disabled={!canGoForward}
              onClick={handleForward}
              title="Forward"
              className="win98-btn w-[24px] h-[22px] text-[11px] font-bold shrink-0"
            >
              &gt;
            </button>
            <button
              type="button"
              onClick={activeTab?.loading ? handleStop : handleRefresh}
              title={activeTab?.loading ? 'Stop' : 'Reload'}
              className="win98-btn w-[24px] h-[22px] text-[11px] font-bold shrink-0"
            >
              {activeTab?.loading ? '×' : 'R'}
            </button>
            <button
              type="button"
              onClick={() => navigateActiveTab('about:home')}
              title="Start Page"
              className="win98-btn px-1.5 h-[22px] text-[11px] shrink-0"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateActiveTab('https://www.youtube.com/watch?v=YE7VzlLtp-4')}
              title="Play YouTube HD Test"
              className="win98-btn px-1.5 h-[22px] text-[11px] font-bold text-[#800000] shrink-0"
            >
              YT
            </button>
            <button
              type="button"
              onClick={() => navigateActiveTab('https://www.facebook.com')}
              title="Facebook (Win7–11 Target)"
              className="win98-btn px-1.5 h-[22px] text-[11px] font-bold text-[#000080] shrink-0"
            >
              FB
            </button>

            <select
              aria-label="Address bar mode"
              value={addressMode}
              onChange={(e) =>
                handleAddressModeChange(e.target.value as 'address' | 'crummysearch')
              }
              className="win98-sunken h-[22px] bg-white text-[11px] text-black px-1 shrink-0 cursor-pointer"
            >
              <option value="address">Address</option>
              <option value="crummysearch">CrummySearch</option>
            </select>

            <div data-address-presets className="relative flex-1 flex items-center min-w-0">
              <div className="win98-sunken flex-1 flex items-center bg-white h-[22px] pl-1.5 pr-0.5 min-w-0">
                <input
                  id="ch98-url-bar"
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  onFocus={(e) => e.currentTarget.select()}
                  placeholder={
                    addressMode === 'crummysearch'
                      ? 'CrummySearch query (Bing, Google, DDG, Wiki, Archive, GitHub, HN)...'
                      : 'Enter URL, YouTube link, or search...'
                  }
                  className="flex-1 min-w-0 bg-transparent text-[12px] text-black focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPresetDropdownOpen((v) => !v)}
                  title="Quick targets"
                  className="win98-btn w-[16px] h-[16px] text-[9px] leading-none shrink-0"
                >
                  ▼
                </button>
              </div>

              {presetDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-[1px] z-50 bg-white border border-black shadow-md max-h-[260px] overflow-y-auto win98-scroll">
                  {ADDRESS_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setPresetDropdownOpen(false);
                        navigateActiveTab(preset.url);
                      }}
                      className="w-full px-2.5 py-1 text-left text-[12px] hover:bg-[#000080] hover:text-white flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span className="font-mono-tabular text-[11px] truncate">{preset.url}</span>
                      <span className="text-[11px] opacity-80 shrink-0">{preset.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="win98-btn h-[22px] px-2.5 text-[11px] font-bold shrink-0">
              {addressMode === 'crummysearch' ? 'Search' : 'Go'}
            </button>
            <button
              type="button"
              onClick={() => navigateActiveTab('about:source')}
              title="Open Win7–11 C++ Source Kit"
              className="win98-btn h-[22px] px-2 text-[11px] font-bold shrink-0"
            >
              C++ Kit
            </button>
            <button
              type="button"
              onClick={handleToggleGpu}
              title={
                settings.gpuAcceleration
                  ? 'GPU acceleration is ON — click to switch back to low-RAM CPU compositing'
                  : 'Enable GPU hardware acceleration for smoother YouTube & scrolling (+26 MB RAM)'
              }
              className={`h-[22px] px-2 text-[11px] shrink-0 whitespace-nowrap ${
                settings.gpuAcceleration
                  ? 'win98-btn win98-btn-pressed font-bold text-[#000080]'
                  : 'win98-btn'
              }`}
            >
              {settings.gpuAcceleration ? 'GPU: On' : 'Enable GPU'}
            </button>
            <button
              type="button"
              onClick={handleTrimRam}
              title="Suspend inactive tabs & trim RAM"
              className="win98-btn h-[22px] px-2 text-[11px] shrink-0"
            >
              Sleep
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ minimalGui: false })}
              title="Expand full classic Win98 menus & toolbar"
              className="win98-btn h-[22px] px-2 text-[11px] shrink-0"
            >
              Menu
            </button>
          </form>
        ) : (
          <>
            {/* Classic Menu Bar */}
            <div
              data-menubar
              className="relative flex items-center bg-[#c0c0c0] border-b border-[#808080] px-1 py-0.5 text-[12px] shrink-0"
            >
              {(
                [
                  ['file', 'File'],
                  ['edit', 'Edit'],
                  ['view', 'View'],
                  ['favorites', 'Favorites'],
                  ['tools', 'Tools'],
                  ['help', 'Help'],
                ] as const
              ).map(([id, label]) => (
                <div key={id} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu((m) => (m === id ? null : id))}
                    onMouseEnter={() => {
                      if (openMenu) setOpenMenu(id);
                    }}
                    className={`px-2 py-0.5 cursor-pointer ${
                      openMenu === id ? 'bg-[#000080] text-white' : 'text-black hover:bg-[#000080] hover:text-white'
                    }`}
                  >
                    <span className="underline">{label[0]}</span>
                    {label.slice(1)}
                  </button>

                  {openMenu === id && (
                    <div className="absolute left-0 top-full z-50 min-w-[205px] win98-window p-[2px] flex flex-col text-[12px]">
                      {id === 'file' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              handleNewTab('about:home');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            New Tab
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigateActiveTab('about:source');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Export Win7–11 C++ Kit...
                          </button>
                          <div className="my-1 border-t border-[#808080] border-b border-b-white" />
                          <button
                            type="button"
                            onClick={() => {
                              if (activeTab) handleCloseTab(activeTab.id);
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Close Current Tab
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              closeWindow('browser');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Exit Crummium 98
                          </button>
                        </>
                      )}

                      {id === 'edit' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (activeTab) {
                                navigator.clipboard.writeText(activeTab.url).catch(() => {});
                                flashNotice('Copied page address to clipboard.');
                              }
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Copy Current Address
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleTrimRam();
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Suspend & Trim Working Set
                          </button>
                        </>
                      )}

                      {id === 'view' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              updateSettings({ minimalGui: !settings.minimalGui });
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Strip to Ultra-Minimal 1-Row GUI
                          </button>
                          <div className="my-1 border-t border-[#808080] border-b border-b-white" />
                          <button
                            type="button"
                            onClick={() => {
                              updateSettings({ renderMode: 'lite' });
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            {settings.renderMode === 'lite' ? '✓ ' : '   '}WebKit Lite Reader Mode
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateSettings({ renderMode: 'classic' });
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            {settings.renderMode === 'classic' ? '✓ ' : '   '}Sandboxed Classic HTML
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateSettings({ renderMode: 'source' });
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            {settings.renderMode === 'source' ? '✓ ' : '   '}Page Source
                          </button>
                          <div className="my-1 border-t border-[#808080] border-b border-b-white" />
                          <button
                            type="button"
                            onClick={() => {
                              updateSettings({ loadImages: !settings.loadImages });
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            {settings.loadImages ? '✓ ' : '   '}Load Inline Images
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateSettings({ showFavoritesBar: !settings.showFavoritesBar });
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            {settings.showFavoritesBar ? '✓ ' : '   '}Favorites Quick Bar
                          </button>
                        </>
                      )}

                      {id === 'favorites' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              handleBookmarkCurrent();
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Add Current Page to Favorites...
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateSettings({ showFavoritesBar: true, minimalGui: false });
                              setLinksEditorOpen(true);
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Edit Links Bar...
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigateActiveTab('about:favorites');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Organize Favorites...
                          </button>
                          <div className="my-1 border-t border-[#808080] border-b border-b-white" />
                          {bookmarks.map((bm) => (
                            <button
                              key={bm.id}
                              type="button"
                              onClick={() => {
                                navigateActiveTab(bm.url);
                                setOpenMenu(null);
                              }}
                              className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white truncate max-w-[230px] cursor-pointer"
                            >
                              {bm.title}
                            </button>
                          ))}
                        </>
                      )}

                      {id === 'tools' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              navigateActiveTab('about:memory');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Memory & Suspension Profiler
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              openWindow('ram-monitor');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            System Monitor Graph...
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigateActiveTab('about:source');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Win7–11 C++ Build Kit
                          </button>
                          <div className="my-1 border-t border-[#808080] border-b border-b-white" />
                          <button
                            type="button"
                            onClick={() => {
                              handleTrimRam();
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Suspend & Trim RAM Now
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              openWindow('options');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Preferences
                          </button>
                        </>
                      )}

                      {id === 'help' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              navigateActiveTab('about:compat');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            Windows 7–11 RAM Matrix
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              openWindow('about');
                              setOpenMenu(null);
                            }}
                            className="px-4 py-1 text-left hover:bg-[#000080] hover:text-white cursor-pointer"
                          >
                            About Crummium 98...
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Classic Windows 98 Navigation Toolbar */}
            <div className="flex items-center justify-between gap-2 px-1.5 py-1 bg-[#c0c0c0] border-b border-[#808080] shrink-0 overflow-x-auto">
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={!canGoBack}
                  onClick={handleBack}
                  className="win98-tool-btn px-2 py-1 gap-1.5 text-[11px]"
                  title="Back"
                >
                  <BackIcon size={16} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={!canGoForward}
                  onClick={handleForward}
                  className="win98-tool-btn px-2 py-1 gap-1.5 text-[11px]"
                  title="Forward"
                >
                  <ForwardIcon size={16} />
                  <span>Forward</span>
                </button>
                <button
                  type="button"
                  disabled={!activeTab?.loading}
                  onClick={handleStop}
                  className="win98-tool-btn px-2 py-1 gap-1.5 text-[11px]"
                  title="Stop"
                >
                  <StopIcon size={16} />
                  <span>Stop</span>
                </button>
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="win98-tool-btn px-2 py-1 gap-1.5 text-[11px]"
                  title="Refresh"
                >
                  <RefreshIcon size={16} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateActiveTab(settings.homePage)}
                  className="win98-tool-btn px-2 py-1 gap-1.5 text-[11px]"
                  title="Home"
                >
                  <HomeIcon size={16} />
                  <span>Home</span>
                </button>

                <div className="h-[22px] w-[2px] border-l border-[#808080] border-r border-white mx-1" />

                <button
                  type="button"
                  onClick={() => navigateActiveTab('about:favorites')}
                  className="win98-tool-btn px-2 py-1 gap-1.5 text-[11px]"
                  title="Favorites"
                >
                  <FavoritesIcon size={16} />
                  <span>Favorites</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateActiveTab('about:history')}
                  className="win98-tool-btn px-2 py-1 gap-1.5 text-[11px]"
                  title="History"
                >
                  <HistoryIcon size={16} />
                  <span>History</span>
                </button>

                <div className="h-[22px] w-[2px] border-l border-[#808080] border-r border-white mx-1" />

                <button
                  type="button"
                  onClick={() => navigateActiveTab('about:source')}
                  className={`win98-tool-btn px-2 py-1 gap-1.5 text-[11px] ${
                    activeTab?.url === 'about:source' ? 'win98-tool-btn-active font-bold' : ''
                  }`}
                  title="Inspect & download the native Win7–11 C++ build kit"
                >
                  <SourceCodeIcon size={16} />
                  <span>7–11 C++ Kit</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateActiveTab('about:memory')}
                  className={`win98-tool-btn px-2 py-1 gap-1.5 text-[11px] ${
                    activeTab?.url === 'about:memory' ? 'win98-tool-btn-active font-bold' : ''
                  }`}
                  title="Inspect RAM & suspension profiler"
                >
                  <RamChipIcon size={16} />
                  <span>RAM</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleGpu}
                  className={`win98-tool-btn px-2 py-1 text-[11px] whitespace-nowrap ${
                    settings.gpuAcceleration ? 'win98-tool-btn-active font-bold text-[#000080]' : ''
                  }`}
                  title={
                    settings.gpuAcceleration
                      ? 'GPU acceleration is ON — click to disable GPU process'
                      : 'Enable GPU hardware acceleration (+26 MB GPU process)'
                  }
                >
                  {settings.gpuAcceleration ? 'GPU: On' : 'Enable GPU'}
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ minimalGui: true })}
                  className="win98-tool-btn px-2 py-1 text-[11px] font-bold"
                  title="Strip down to bare 1-row Win98 GUI"
                >
                  Bare GUI
                </button>
              </div>

              <button
                type="button"
                onClick={() => openWindow('about')}
                title="Crummium 98 — The Crummiest Browser Ever Made!"
                className="win98-sunken-panel w-[30px] h-[26px] flex items-center justify-center bg-[#000000] shrink-0 cursor-pointer"
              >
                <span className={activeTab?.loading ? 'animate-spin' : ''}>
                  <CrummyHuntIcon size={18} />
                </span>
              </button>
            </div>

            {/* Classic Address / CrummySearch Bar */}
            <form
              onSubmit={handleAddressSubmit}
              className="flex items-center gap-1.5 px-2 py-1 bg-[#c0c0c0] border-b border-[#808080] shrink-0"
            >
              <select
                aria-label="Address bar mode"
                value={addressMode}
                onChange={(e) =>
                  handleAddressModeChange(e.target.value as 'address' | 'crummysearch')
                }
                className="win98-sunken h-[22px] bg-white text-[11px] text-black px-1 shrink-0 cursor-pointer"
              >
                <option value="address">Address</option>
                <option value="crummysearch">CrummySearch</option>
              </select>

              <div data-address-presets className="relative flex-1 flex items-center min-w-0">
                <div className="win98-sunken flex-1 flex items-center bg-white h-[22px] pl-1.5 pr-0.5 min-w-0">
                  <span className="shrink-0 mr-1.5">
                    {activeTab?.url.startsWith('https://') ? (
                      <PadlockIcon size={13} />
                    ) : (
                      <PageDocIcon size={13} />
                    )}
                  </span>
                  <input
                    id="ch98-url-bar"
                    type="text"
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    onFocus={(e) => e.currentTarget.select()}
                    placeholder={
                      addressMode === 'crummysearch'
                        ? 'Search with CrummySearch (Bing, Google, DDG, Wiki, Archive, GitHub, HN)...'
                        : 'Enter URL, YouTube video link, or search term...'
                    }
                    className="flex-1 min-w-0 bg-transparent text-[12px] text-black focus:outline-none font-normal"
                  />
                  <button
                    type="button"
                    onClick={() => setPresetDropdownOpen((v) => !v)}
                    title="Quick addresses"
                    className="win98-btn w-[16px] h-[16px] text-[9px] leading-none shrink-0"
                  >
                    ▼
                  </button>
                </div>

                {presetDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-[1px] z-50 bg-white border border-black shadow-md max-h-[260px] overflow-y-auto win98-scroll">
                    {ADDRESS_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setPresetDropdownOpen(false);
                          navigateActiveTab(preset.url);
                        }}
                        className="w-full px-2.5 py-1 text-left text-[12px] hover:bg-[#000080] hover:text-white flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <span className="font-mono-tabular text-[11px] truncate">{preset.url}</span>
                        <span className="text-[11px] opacity-80 shrink-0">{preset.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" className="win98-btn h-[22px] px-3 text-[11px] font-bold shrink-0">
                {addressMode === 'crummysearch' ? 'Search' : 'Go'}
              </button>
              <button
                type="button"
                onClick={handleBookmarkCurrent}
                title="Add current page to Favorites"
                className="win98-btn h-[22px] px-2 text-[11px] shrink-0"
              >
                + Fav
              </button>
            </form>

            {/* Customizable Favorites Quick Links Bar */}
            {settings.showFavoritesBar && (
              <div className="bg-[#c0c0c0] border-b border-[#808080] text-[11px] shrink-0">
                <div className="flex items-center gap-1 px-2 py-0.5 overflow-x-auto">
                  <span className="text-[#444444] mr-1 shrink-0">Links</span>
                  {bookmarks.length === 0 ? (
                    <span className="text-[#555555] italic mr-1 shrink-0">No links set</span>
                  ) : (
                    bookmarks.map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => navigateActiveTab(bm.url)}
                        className="win98-tool-btn px-1.5 py-0.5 text-[11px] max-w-[150px] truncate shrink-0"
                        title={bm.url}
                      >
                        {bm.title}
                      </button>
                    ))
                  )}
                  <div className="h-[16px] w-[2px] border-l border-[#808080] border-r border-white mx-0.5 shrink-0" />
                  <button
                    type="button"
                    onClick={() => setLinksEditorOpen((v) => !v)}
                    className={`px-2 py-0.5 text-[11px] shrink-0 whitespace-nowrap ${
                      linksEditorOpen ? 'win98-btn win98-btn-pressed font-bold' : 'win98-btn'
                    }`}
                    title="Add, edit, reorder, or remove links under the address bar"
                  >
                    {linksEditorOpen ? 'Done Editing' : 'Edit Links...'}
                  </button>
                </div>

                {linksEditorOpen && (
                  <div className="border-t border-white bg-[#d4d0c8] px-2.5 py-2 space-y-2">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newLinkTitle.trim() || !newLinkUrl.trim()) return;
                        handleAddBookmark(newLinkTitle, newLinkUrl);
                        setNewLinkTitle('');
                        setNewLinkUrl('');
                      }}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <span className="font-bold text-black shrink-0">Add Link:</span>
                      <input
                        type="text"
                        value={newLinkTitle}
                        onChange={(e) => setNewLinkTitle(e.target.value)}
                        placeholder="Label (e.g. YouTube)"
                        className="win98-sunken h-[22px] px-1.5 bg-white text-black text-[11px] w-[140px]"
                      />
                      <input
                        type="text"
                        value={newLinkUrl}
                        onChange={(e) => setNewLinkUrl(e.target.value)}
                        placeholder="URL (e.g. https://youtube.com)"
                        className="win98-sunken h-[22px] px-1.5 bg-white text-black text-[11px] flex-1 min-w-[180px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!activeTab) return;
                          setNewLinkTitle(activeTab.title.slice(0, 32));
                          setNewLinkUrl(activeTab.url);
                        }}
                        className="win98-btn h-[22px] px-2 text-[11px] shrink-0"
                        title="Fill inputs with the current tab's title and address"
                      >
                        Use Current
                      </button>
                      <button
                        type="submit"
                        className="win98-btn h-[22px] px-2.5 text-[11px] font-bold shrink-0"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={handleResetDefaultBookmarks}
                        className="win98-btn h-[22px] px-2 text-[11px] shrink-0"
                      >
                        Reset Defaults
                      </button>
                    </form>

                    <div className="win98-sunken bg-white max-h-[150px] overflow-y-auto win98-scroll divide-y divide-[#e0e0e0]">
                      {bookmarks.length === 0 ? (
                        <div className="px-2 py-2 text-[#555555]">
                          Your Links bar is empty. Add a link above to pin it under the address bar.
                        </div>
                      ) : (
                        bookmarks.map((bm, idx) => (
                          <div key={bm.id} className="flex items-center gap-1.5 px-1.5 py-1">
                            <input
                              type="text"
                              value={bm.title}
                              onChange={(e) =>
                                setBookmarks((prev) =>
                                  prev.map((item) =>
                                    item.id === bm.id ? { ...item, title: e.target.value } : item
                                  )
                                )
                              }
                              aria-label="Link label"
                              className="win98-sunken h-[20px] px-1.5 bg-white text-black text-[11px] w-[145px] shrink-0"
                            />
                            <input
                              type="text"
                              value={bm.url}
                              onChange={(e) =>
                                setBookmarks((prev) =>
                                  prev.map((item) =>
                                    item.id === bm.id ? { ...item, url: e.target.value } : item
                                  )
                                )
                              }
                              onBlur={(e) => handleUpdateBookmark(bm.id, bm.title, e.target.value)}
                              aria-label="Link URL"
                              className="win98-sunken h-[20px] px-1.5 bg-white text-black text-[11px] font-mono-tabular flex-1 min-w-[140px]"
                            />
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveBookmark(bm.id, -1)}
                              title="Move left"
                              className="win98-btn w-[20px] h-[20px] text-[10px] shrink-0"
                            >
                              ◀
                            </button>
                            <button
                              type="button"
                              disabled={idx === bookmarks.length - 1}
                              onClick={() => handleMoveBookmark(bm.id, 1)}
                              title="Move right"
                              className="win98-btn w-[20px] h-[20px] text-[10px] shrink-0"
                            >
                              ▶
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setBookmarks((prev) => prev.filter((item) => item.id !== bm.id))
                              }
                              title="Remove link"
                              className="win98-btn px-1.5 h-[20px] text-[10px] shrink-0"
                            >
                              Remove
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Classic Win98 3D Folder-Style Tab Strip (hidden in single-tab Bare GUI for maximum minimalism) */}
        {(!settings.minimalGui || tabs.length > 1) && (
          <div className="flex items-end gap-0.5 px-1.5 pt-1 bg-[#c0c0c0] border-b border-[#808080] shrink-0 overflow-x-auto">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTab?.id;
              return (
                <div
                  key={tab.id}
                  onClick={() => {
                    setActiveTabId(tab.id);
                    if (tab.discarded) {
                      void loadIntoTab(tab.id, tab.url, false);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] max-w-[200px] min-w-[100px] cursor-pointer shrink-0 ${
                    isActive ? 'win98-tab-active' : 'win98-tab'
                  }`}
                  title={`${tab.title} (${tab.discarded ? '0.4 MB suspended' : `${tab.ramMb.toFixed(1)} MB`})`}
                >
                  <span className="truncate flex-1">
                    {tab.loading ? 'Loading...' : tab.title}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCloseTab(tab.id);
                    }}
                    aria-label={`Close ${tab.title}`}
                    className="text-[11px] leading-none px-1 hover:bg-[#800000] hover:text-white cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => handleNewTab('about:home')}
              title="Open New Tab"
              className="win98-btn h-[21px] px-2 text-[12px] font-bold mb-[1px] ml-0.5 shrink-0"
            >
              +
            </button>
          </div>
        )}

        {/* Sunken Web Viewport */}
        <div className="flex-1 win98-sunken m-[2px] min-h-0 overflow-hidden bg-white">
          {activeTab?.url.startsWith('about:') ? (
            <InternalPages
              page={activeTab.url}
              tabs={tabs}
              bookmarks={bookmarks}
              history={history}
              settings={settings}
              totalRamMb={totalRamMb}
              baseEngineRamMb={baseEngineRamMb}
              videoPlayerRamMb={videoPlayerRamMb}
              liveJsHeapMb={liveJsHeapMb}
              onNavigate={navigateActiveTab}
              onSearch={(q) => navigateActiveTab(`search:${q}`)}
              onDiscardTab={handleDiscardTab}
              onTrimRam={handleTrimRam}
              onToggleMinimalGui={() => updateSettings({ minimalGui: !settings.minimalGui })}
              onSelectTargetOs={(os: TargetOsProfile) => {
                updateSettings({ targetOs: os });
                flashNotice(`Switched OS target to ${os.toUpperCase()}.`);
              }}
              onRemoveBookmark={(id) =>
                setBookmarks((prev) => prev.filter((b) => b.id !== id))
              }
              onAddBookmark={handleAddBookmark}
              onUpdateBookmark={handleUpdateBookmark}
              onMoveBookmark={handleMoveBookmark}
              onClearHistory={() => {
                setHistory([]);
                flashNotice('Cleared browsing history.');
              }}
              onOpenWindow={(id) => openWindow(id)}
            />
          ) : (
            <WebPageView
              pageData={activeTab?.pageData ?? null}
              searchResults={activeTab?.searchResults ?? null}
              youtubeVideo={activeTab?.youtubeVideo ?? null}
              nativeBridgeSite={activeTab?.nativeBridgeSite ?? null}
              loading={Boolean(activeTab?.loading)}
              error={activeTab?.error ?? null}
              url={activeTab?.url ?? ''}
              settings={settings}
              onNavigate={navigateActiveTab}
              onCrummySearch={(q: string, engine: number, page: number) =>
                navigateActiveTab(`crummysearch:${engine}:${page}:${q}`)
              }
              onRetry={handleRefresh}
              onHoverLink={setHoverUrl}
              onChangeRenderMode={(mode: RenderMode) => updateSettings({ renderMode: mode })}
              onToggleImages={() => updateSettings({ loadImages: !settings.loadImages })}
            />
          )}
        </div>

        {/* Classic Sunken Windows 98 Status Bar */}
        <div className="flex items-center gap-1 px-1 py-0.5 bg-[#c0c0c0] text-[11px] text-black shrink-0">
          <div className="win98-sunken-panel flex-1 px-1.5 py-0.5 truncate min-w-0">
            {hoverUrl
              ? hoverUrl
              : statusNotice
              ? statusNotice
              : activeTab?.loading
              ? `Opening ${activeTab.url}...`
              : 'Done'}
          </div>
          <div className="win98-sunken-panel px-2 py-0.5 hidden md:block whitespace-nowrap shrink-0">
            {settings.gpuAcceleration ? 'GPU HW' : 'CPU Soft'} · {settings.singleProcessWebKit ? 'Capped' : 'Multi'} ·{' '}
            {settings.disableJsJit ? 'Low-Heap' : 'JIT'}
          </div>
          <button
            type="button"
            onClick={() => navigateActiveTab('about:memory')}
            className="win98-sunken-panel px-2 py-0.5 font-mono-tabular whitespace-nowrap shrink-0 hover:bg-[#d8e4f8] cursor-pointer"
            title="Estimated Win7-11 RAM (browsers block web pages from reading cross-origin YouTube iframe OS RAM; compiled crummium98.exe measures live OS video-player RAM). Click for details."
          >
            {hasYoutubeActive
              ? `~${totalRamMb.toFixed(0)} MB est. (YT)`
              : `~${totalRamMb.toFixed(1)} MB est.`}
          </button>
          <button
            type="button"
            onClick={() => navigateActiveTab('about:compat')}
            className="win98-sunken-panel px-2 py-0.5 whitespace-nowrap shrink-0 hover:bg-[#d8e4f8] cursor-pointer"
            title="Click to inspect Windows 98–11 compatibility matrix"
          >
            {activeOsRow.osName}
          </button>
        </div>
      </Win98Window>

      {/* Companion Window: System RAM Monitor */}
      <Win98Window
        win={ramWin}
        active={activeWindowId === 'ram-monitor'}
        icon={<RamChipIcon size={14} />}
        showMaximize={false}
        onFocus={() => focusWindow('ram-monitor')}
        onClose={() => closeWindow('ram-monitor')}
        onMinimize={() => minimizeWindow('ram-monitor')}
        onMove={(x, y) => moveWindow('ram-monitor', x, y)}
        onResize={(w, h) => resizeWindow('ram-monitor', w, h)}
      >
        <RamMonitorContent
          ramHistory={ramHistory}
          currentRamMb={totalRamMb}
          baseRamMb={baseEngineRamMb}
          videoPlayerRamMb={videoPlayerRamMb}
          liveJsHeapMb={liveJsHeapMb}
          hasYoutubeActive={hasYoutubeActive}
          tabCount={tabs.length}
          maxCacheMb={settings.maxCacheMb}
          onTrimRam={handleTrimRam}
          onOpenMemoryPage={() => {
            openWindow('browser');
            navigateActiveTab('about:memory');
          }}
        />
      </Win98Window>

      {/* Companion Window: Internet Options */}
      <Win98Window
        win={optionsWin}
        active={activeWindowId === 'options'}
        icon={<SettingsIcon size={14} />}
        resizable={false}
        showMaximize={false}
        showMinimize={false}
        onFocus={() => focusWindow('options')}
        onClose={() => closeWindow('options')}
        onMove={(x, y) => moveWindow('options', x, y)}
      >
        <InternetOptionsContent
          settings={settings}
          onUpdateSettings={updateSettings}
          onClose={() => closeWindow('options')}
        />
      </Win98Window>

      {/* Companion Window: About CrummyHunt 98 */}
      <Win98Window
        win={aboutWin}
        active={activeWindowId === 'about'}
        icon={<CrummyHuntIcon size={14} />}
        resizable={false}
        showMaximize={false}
        showMinimize={false}
        onFocus={() => focusWindow('about')}
        onClose={() => closeWindow('about')}
        onMove={(x, y) => moveWindow('about', x, y)}
      >
        <AboutDialogContent
          totalRamMb={totalRamMb}
          onOpenSource={() => {
            openWindow('browser');
            navigateActiveTab('about:source');
          }}
          onClose={() => closeWindow('about')}
        />
      </Win98Window>

      {/* Authentic Windows 98 Taskbar */}
      <Taskbar
        windows={windows}
        activeWindowId={activeWindowId}
        totalRamMb={totalRamMb}
        hasYoutubeActive={hasYoutubeActive}
        osLabel={activeOsRow.osName.split(' ')[0] + ' ' + (activeOsRow.osName.split(' ')[1] || '')}
        onSelectWindow={selectWindowFromTaskbar}
        onOpenWindow={openWindow}
        onOpenUrl={navigateActiveTab}
        onTrimRam={handleTrimRam}
      />
    </div>
  );
}
