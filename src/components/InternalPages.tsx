import React, { useState } from 'react';
import {
  LEGACY_WIN98_SOURCE_FILES,
  LIGHTWEIGHT_WEB_DIRECTORY,
  OS_COMPATIBILITY_MATRIX,
  WIN7_11_SOURCE_FILES,
} from '../data/nativeSourceKit';
import type {
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  HistoryRecord,
  TargetOsProfile,
} from '../types/browser';
import { ComputerIcon, CrummyHuntIcon, RamChipIcon, SourceCodeIcon } from './Win98Icons';
import crummiumAntsImg from '../assets/images/crummium_two_ants_cookie_1796182062879.jpg';

interface InternalPagesProps {
  page: string;
  tabs: BrowserTab[];
  bookmarks: BookmarkItem[];
  history: HistoryRecord[];
  settings: BrowserSettings;
  totalRamMb: number;
  baseEngineRamMb: number;
  videoPlayerRamMb: number;
  liveJsHeapMb: number | null;
  onNavigate: (url: string) => void;
  onSearch: (query: string) => void;
  onDiscardTab: (tabId: string) => void;
  onTrimRam: () => void;
  onToggleMinimalGui: () => void;
  onSelectTargetOs: (os: TargetOsProfile) => void;
  onRemoveBookmark: (id: string) => void;
  onAddBookmark: (title: string, url: string) => void;
  onUpdateBookmark: (id: string, title: string, url: string) => void;
  onMoveBookmark: (id: string, direction: -1 | 1) => void;
  onClearHistory: () => void;
  onOpenWindow: (id: 'ram-monitor' | 'options' | 'about') => void;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const InternalPages: React.FC<InternalPagesProps> = ({
  page,
  tabs,
  bookmarks,
  history,
  settings,
  totalRamMb,
  baseEngineRamMb,
  videoPlayerRamMb,
  liveJsHeapMb,
  onNavigate,
  onSearch,
  onDiscardTab,
  onTrimRam,
  onToggleMinimalGui,
  onSelectTargetOs,
  onRemoveBookmark,
  onAddBookmark,
  onUpdateBookmark,
  onMoveBookmark,
  onClearHistory,
  onOpenWindow,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [selectedFileIdx, setSelectedFileIdx] = useState(0);
  const [sourceKitTab, setSourceKitTab] = useState<'win7-11' | 'legacy98'>('win7-11');
  const [copiedFile, setCopiedFile] = useState(false);
  const [newBmTitle, setNewBmTitle] = useState('');
  const [newBmUrl, setNewBmUrl] = useState('');
  const [historyFilter, setHistoryFilter] = useState('');
  const [downloadingKit, setDownloadingKit] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadZip = async (kit: 'full' | 'win7-11' | 'legacy98' | 'ps1-bat') => {
    setDownloadingKit(kit);
    setDownloadError(null);
    const filename =
      kit === 'ps1-bat'
        ? 'Crummium98-VSCommunity-PS1-BAT-Build.zip'
        : kit === 'win7-11'
        ? 'Crummium98-Win7-11-Cpp-Bundle.zip'
        : kit === 'legacy98'
        ? 'Crummium98-Legacy-Win98-Bundle.zip'
        : 'Crummium98-Complete-Bundle.zip';
    try {
      const resp = await fetch(`/api/download-bundle?kit=${encodeURIComponent(kit)}`);
      if (!resp.ok) {
        throw new Error(`Server returned HTTP ${resp.status}`);
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloadingKit(null);
    }
  };

  const handleDownloadBuildScript = async (type: 'ps1' | 'bat') => {
    const key = `script-${type}`;
    setDownloadingKit(key);
    setDownloadError(null);
    const filename = type === 'bat' ? 'build_win7_11.bat' : 'Crummium98_Build.ps1';
    try {
      const resp = await fetch(`/api/download-build-script?type=${type}`);
      if (!resp.ok) {
        throw new Error(`Server returned HTTP ${resp.status}`);
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : `${filename} download failed.`);
    } finally {
      setDownloadingKit(null);
    }
  };

  const handleDownloadIconBmp = async () => {
    setDownloadingKit('icon-bmp');
    setDownloadError(null);
    try {
      const resp = await fetch('/api/download-icon-bmp');
      if (!resp.ok) {
        throw new Error(`Server returned HTTP ${resp.status}`);
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'crummium98_icon.bmp';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Icon download failed.');
    } finally {
      setDownloadingKit(null);
    }
  };

  // 1. about:home — Crummium 98 Title Page
  if (page === 'about:home' || page === 'about:blank') {
    return (
      <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
        <div className="max-w-[960px] mx-auto space-y-6">
          {/* Header with Low-Resolution Ants & Cookie Crumbs Pixel-Art Graphic */}
          <div className="border-b-2 border-[#000080] pb-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="win98-raised p-1.5 bg-[#c0c0c0]">
                  <CrummyHuntIcon size={36} />
                </div>
                <div>
                  <h1 className="text-[22px] font-bold text-[#000080] leading-tight m-0">
                    Crummium 98: The Crummiest Browser Ever Made!
                  </h1>
                  <p className="text-[12px] text-[#333333] m-0 mt-0.5">
                    Renders modern Facebook & YouTube · Stripped to ~1.8 MB pure Win32 GUI · Authentic Windows 98 window decorations on Win7, 8.1, 10 & 11
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleMinimalGui}
                  className={`px-3 py-1.5 text-[12px] font-bold ${
                    settings.minimalGui ? 'win98-btn win98-btn-pressed' : 'win98-btn'
                  }`}
                >
                  {settings.minimalGui ? 'Restore Full Chrome' : 'Strip to Bare 98 GUI'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadZip('full')}
                  disabled={downloadingKit !== null}
                  className="win98-btn px-3 py-1.5 text-[12px] font-bold text-[#000080] gap-1.5"
                >
                  <SourceCodeIcon size={14} />
                  <span>
                    {downloadingKit === 'full' ? 'Building .ZIP...' : 'Download Complete .ZIP Bundle'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('about:source')}
                  className="win98-btn px-3 py-1.5 text-[12px] gap-1.5"
                >
                  <SourceCodeIcon size={14} />
                  <span>Browse C++ & Installer Source</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('about:compat')}
                  className="win98-btn px-3 py-1.5 text-[12px] gap-1.5"
                >
                  <ComputerIcon size={14} />
                  <span>Win7–11 Benchmarks</span>
                </button>
              </div>
            </div>

            {downloadError && (
              <div className="win98-sunken bg-[#fff2f2] text-[#990000] px-3 py-1.5 text-[11px]">
                Bundle download failed: {downloadError}
              </div>
            )}

            {/* Authentic Low-Res 1998 Pixel-Art Title Graphic: 2 Ants Approaching Cookie Crumbs & Half-Eaten Cookie */}
            <div className="win98-sunken bg-[#f4f0e0] p-2 flex flex-col md:flex-row items-center gap-4">
              <img
                src={crummiumAntsImg}
                alt="Low-resolution pixel-art of two ants crawling from different angles toward cookie crumbs and a half-eaten chocolate-chip cookie"
                className="w-full md:w-[360px] h-[165px] object-contain bg-[#f4f0e0] border border-[#808080] shrink-0"
                style={{ imageRendering: 'pixelated' }}
              />
              <div className="px-2 py-1 space-y-2 text-[12px] text-[#222222] flex-1">
                <div className="font-bold text-[14px] text-[#000080]">
                  Zero Bloat. Maximum Crumbs.
                </div>
                <p className="m-0 leading-relaxed">
                  While modern browsers feast on gigabytes of RAM, <strong>Crummium 98</strong> strips the chrome down to a 140 KB Windows 98 shell—leaving just the crumbs you need to run YouTube, Facebook, and the open web on Windows 7–11, or on real <strong>Windows 98 SE</strong> via a companion server PC.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadZip('ps1-bat')}
                    disabled={downloadingKit !== null}
                    className="win98-btn px-2.5 py-1 text-[11px] font-bold text-[#005500]"
                  >
                    {downloadingKit === 'ps1-bat'
                      ? 'Exporting .PS1 + .BAT...'
                      : 'Export .PS1 + .BAT VS Community Build (.ZIP)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadBuildScript('ps1')}
                    disabled={downloadingKit !== null}
                    className="win98-btn px-2 py-1 text-[11px] font-bold text-[#000080]"
                  >
                    {downloadingKit === 'script-ps1' ? 'Downloading...' : 'Export .PS1'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadBuildScript('bat')}
                    disabled={downloadingKit !== null}
                    className="win98-btn px-2 py-1 text-[11px] font-bold text-[#000080]"
                  >
                    {downloadingKit === 'script-bat' ? 'Downloading...' : 'Export .BAT'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadZip('win7-11')}
                    disabled={downloadingKit !== null}
                    className="win98-btn px-2.5 py-1 text-[11px] font-bold text-[#005500]"
                  >
                    {downloadingKit === 'win7-11'
                      ? 'Building C++ .ZIP...'
                      : 'Download Win7–11 C++ + Setup.exe Kit (.ZIP)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('about:win98-server')}
                    className="win98-btn px-2.5 py-1 text-[11px] font-bold text-[#000080]"
                  >
                    Win98 SE Companion Server Setup Guide →
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadIconBmp}
                    disabled={downloadingKit !== null}
                    className="win98-btn px-2.5 py-1 text-[11px] font-bold text-[#000080] gap-1"
                  >
                    <CrummyHuntIcon size={13} />
                    <span>
                      {downloadingKit === 'icon-bmp' ? 'Downloading .BMP...' : 'Download Icon (.BMP)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('about:license')}
                    className="win98-btn px-2.5 py-1 text-[11px]"
                  >
                    GNU GPL v3.0 License
                  </button>
                </div>
                <div className="font-mono-tabular text-[11px] text-[#555555]">
                  Shell: ~1.8 MB · GPU: {settings.gpuAcceleration ? 'Enabled' : 'Off (Low RAM)'} · Target: {settings.targetOs.toUpperCase()}
                </div>
              </div>
            </div>
          </div>

          {/* Search & Direct URL Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchInput.trim();
              if (!q) return;
              if (/^https?:\/\//i.test(q) || /^about:/i.test(q) || (q.includes('.') && !q.includes(' '))) {
                onNavigate(/^https?:\/\/|^about:/i.test(q) ? q : `https://${q}`);
              } else {
                onSearch(q);
              }
            }}
            className="win98-raised p-4 bg-[#d4d0c8]"
          >
            <label htmlFor="ch98-start-search" className="block text-[12px] font-bold text-black mb-1.5">
              Enter any Web URL, YouTube Video Link, or Search Query
            </label>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                id="ch98-start-search"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Paste a YouTube URL (youtube.com/watch?v=...), facebook.com, or any site..."
                className="win98-sunken flex-1 h-[26px] px-2 text-[13px] text-black bg-white focus:outline-none"
              />
              <button type="submit" className="win98-btn h-[26px] px-4 text-[12px] font-bold">
                Go / Play
              </button>
            </div>
            <div className="mt-2 text-[11px] text-[#333333] flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Quick launch:</span>
              <button
                type="button"
                onClick={() => onNavigate('https://www.youtube.com/watch?v=YE7VzlLtp-4')}
                className="text-[#0000cc] underline font-semibold cursor-pointer"
              >
                Play YouTube HD Video
              </button>
              <button
                type="button"
                onClick={() => onNavigate('https://www.youtube.com')}
                className="text-[#0000cc] underline cursor-pointer"
              >
                YouTube Hub
              </button>
              <button
                type="button"
                onClick={() => onNavigate('https://www.facebook.com')}
                className="text-[#0000cc] underline cursor-pointer"
              >
                Facebook.com (Win7–11 Target)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('https://www.biblegateway.com')}
                className="text-[#0000cc] underline cursor-pointer"
              >
                BibleGateway.com
              </button>
              <button
                type="button"
                onClick={() => onNavigate('https://afr.net')}
                className="text-[#0000cc] underline cursor-pointer"
              >
                afr.net
              </button>
            </div>
          </form>

          {/* Win7-11 Ultra-Light Metrics Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-[#808080] bg-[#f6f6f2] p-3.5">
              <div className="text-[11px] text-[#444444]">Win98 GUI Shell Footprint</div>
              <div className="text-[22px] font-bold font-mono-tabular text-[#000080] mt-0.5">
                1.8 MB · ~140 KB .exe
              </div>
              <div className="text-[11px] text-[#333333] mt-1">
                Zero Electron, zero sidebar, zero sync or extensions bloat
              </div>
            </div>

            <div className="border border-[#808080] bg-[#f6f6f2] p-3.5">
              <div className="text-[11px] text-[#444444]">YouTube 1080p / Facebook RAM</div>
              <div className="text-[22px] font-bold font-mono-tabular text-[#006600] mt-0.5">
                148–186 MB
              </div>
              <div className="text-[11px] text-[#333333] mt-1 tabular-nums">
                Drops to ~25 MB on minimize via TrySuspend()
              </div>
            </div>

            <div className="border border-[#808080] bg-[#f6f6f2] p-3.5">
              <div className="text-[11px] text-[#444444]">OS Decoration Enforcement</div>
              <div className="text-[16px] font-bold text-[#111111] mt-1">
                Win 7 SP1 → Windows 11
              </div>
              <div className="text-[11px] text-[#333333] mt-1">
                SetWindowTheme(L"", L"") + DWMWCP_DONOTROUND
              </div>
            </div>
          </div>

          {/* Curated Directory */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[14px] font-bold text-[#000080] m-0">
                Quick Test Targets (YouTube Stream, Facebook Native Target & Fast Web)
              </h2>
              <span className="text-[11px] text-[#555555]">Click any row to open</span>
            </div>
            <div className="border border-[#808080] overflow-x-auto">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#d4d0c8] text-left border-b border-[#808080]">
                    <th className="py-1.5 px-3 font-bold">Site / Target</th>
                    <th className="py-1.5 px-3 font-bold">Type</th>
                    <th className="py-1.5 px-3 font-bold text-right">Mode</th>
                    <th className="py-1.5 px-3 font-bold">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {LIGHTWEIGHT_WEB_DIRECTORY.map((site, idx) => (
                    <tr
                      key={site.url}
                      className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#f6f6f6]'} hover:bg-[#e8f0ff] border-b border-[#e0e0e0]`}
                    >
                      <td className="py-2 px-3 whitespace-nowrap">
                        <a
                          href={site.url}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(site.url);
                          }}
                          className="text-[#0000cc] underline font-semibold hover:text-[#cc0000] cursor-pointer"
                        >
                          {site.title}
                        </a>
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap text-[#444444]">{site.category}</td>
                      <td className="py-2 px-3 whitespace-nowrap text-right font-mono-tabular text-[#006600]">
                        {site.avgKb}
                      </td>
                      <td className="py-2 px-3 text-[#222222]">{site.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#c0c0c0] text-[11px] text-[#555555]">
            <span>
              Licensed under{' '}
              <button
                type="button"
                onClick={() => onNavigate('about:license')}
                className="text-[#0000cc] underline cursor-pointer font-semibold"
              >
                GNU GPL v3.0
              </button>{' '}
              · Copyright (C) 2026 Andrew D. Harris &lt;andrew2325@gmail.com&gt; with the help of Gemini!
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('about:win98-server')}
                className="text-[#0000cc] underline cursor-pointer font-semibold"
              >
                Win98 SE Server Guide
              </button>
              <button
                type="button"
                onClick={() => onOpenWindow('ram-monitor')}
                className="text-[#0000cc] underline cursor-pointer"
              >
                System RAM Monitor
              </button>
              <button
                type="button"
                onClick={() => onOpenWindow('options')}
                className="text-[#0000cc] underline cursor-pointer"
              >
                Preferences
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. about:memory — Live RAM & Working Set Profiler
  if (page === 'about:memory') {
    const budgetMb = 256;
    const pct = Math.min(100, Math.round((totalRamMb / budgetMb) * 100));

    return (
      <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
        <div className="max-w-[920px] mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#000080] pb-3">
            <div>
              <h1 className="text-[20px] font-bold text-[#000080] m-0">
                Crummium 98 — Memory & Suspension Profiler (Win7–11)
              </h1>
              <p className="text-[12px] text-[#444444] m-0 mt-0.5">
                Live breakdown of Win32 GUI shell overhead, capped renderer processes, and TrySuspend() savings
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onTrimRam} className="win98-btn px-3 py-1.5 text-[12px] font-bold">
                Suspend & Trim RAM Now
              </button>
              <button
                type="button"
                onClick={() => onOpenWindow('ram-monitor')}
                className="win98-btn px-3 py-1.5 text-[12px]"
              >
                Live Graph Window
              </button>
            </div>
          </div>

          <div className="win98-raised p-4 bg-[#d4d0c8]">
            <div className="flex items-center justify-between text-[12px] mb-1.5">
              <span className="font-bold text-black">
                256 MB Low-RAM Target Envelope (Modeled Win7–11 Estimate vs ~580 MB Chrome)
              </span>
              <span className="font-mono-tabular font-bold text-[#000080]">
                ~{totalRamMb.toFixed(1)} MB est. / {budgetMb} MB ({pct}%)
              </span>
            </div>
            <div className="win98-sunken bg-white h-[20px] p-[2px]">
              <div
                className="h-full transition-all"
                style={{
                  width: `${pct}%`,
                  backgroundColor: pct > 75 ? '#c00000' : '#000080',
                }}
              />
            </div>
            <div className="mt-2 text-[11px] text-[#222222] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 font-mono-tabular">
              <span>Win98 GUI + Engine: {baseEngineRamMb.toFixed(1)} MB</span>
              <span>
                YouTube Player: {videoPlayerRamMb > 0 ? `~${videoPlayerRamMb.toFixed(0)} MB est.` : '0.0 MB'}
              </span>
              <span>
                Live Browser JS Heap:{' '}
                {liveJsHeapMb !== null ? `${liveJsHeapMb.toFixed(1)} MB` : 'Hidden by browser'}
              </span>
              <span>Disk Cache Cap: {settings.maxCacheMb} MB</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#a0a0a0] text-[11px] text-[#333333] leading-snug">
              <strong>Why this says &ldquo;est.&rdquo; in the web preview:</strong> Web browser security sandboxes cross-origin YouTube <code>&lt;iframe&gt;</code> processes so no web page can read the video player&apos;s real OS RAM. When you compile and run <strong>crummium98.exe</strong> from{' '}
              <button
                type="button"
                onClick={() => onNavigate('about:source')}
                className="text-[#0000cc] underline cursor-pointer font-semibold"
              >
                about:source
              </button>
              , its native Win32 monitor sums real live OS memory across the Win98 shell and all WebView2 video/GPU child processes every second.
            </div>
          </div>

          <div>
            <h2 className="text-[14px] font-bold text-[#000080] mb-2">Open Tabs Memory Table</h2>
            <div className="border border-[#808080] overflow-x-auto">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#d4d0c8] text-left border-b border-[#808080]">
                    <th className="py-1.5 px-3">Tab Title</th>
                    <th className="py-1.5 px-3">Address</th>
                    <th className="py-1.5 px-3 text-right">DOM Nodes</th>
                    <th className="py-1.5 px-3 text-right">Tab Heap</th>
                    <th className="py-1.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tabs.map((tab, idx) => (
                    <tr
                      key={tab.id}
                      className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#f6f6f6]'} border-b border-[#e0e0e0]`}
                    >
                      <td className="py-2 px-3 font-medium max-w-[200px] truncate">{tab.title}</td>
                      <td className="py-2 px-3 font-mono-tabular text-[11px] text-[#444444] max-w-[260px] truncate">
                        {tab.url}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tabular">
                        {tab.pageData ? tab.pageData.domNodes.toLocaleString() : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-[#000080]">
                        {tab.discarded
                          ? '0.4 MB (Suspended)'
                          : tab.youtubeVideo
                          ? `~${tab.ramMb.toFixed(0)} MB est. (YT player)`
                          : `${tab.ramMb.toFixed(1)} MB`}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          disabled={tab.discarded}
                          onClick={() => onDiscardTab(tab.id)}
                          className="win98-btn px-2 py-0.5 text-[11px]"
                        >
                          {tab.discarded ? 'Suspended' : 'Suspend Tab'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. about:source — Complete Compilable Win7-11 Ultra-Light C++ Source Kit
  if (page === 'about:source') {
    const fileList = sourceKitTab === 'win7-11' ? WIN7_11_SOURCE_FILES : LEGACY_WIN98_SOURCE_FILES;
    const safeIdx = Math.min(selectedFileIdx, fileList.length - 1);
    const activeFile = fileList[safeIdx] ?? fileList[0];

    return (
      <div className="h-full flex flex-col bg-white text-[#111111] overflow-hidden">
        <div className="px-5 py-3 bg-[#f0f0ea] border-b border-[#808080] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div>
            <h1 className="text-[16px] font-bold text-[#000080] m-0">
              Crummium 98 Native C++ Source, Pure Win32 Installer & Build Bundle
            </h1>
            <p className="text-[11px] text-[#444444] m-0 mt-0.5">
              ~140 KB pure Win32 browser + standalone Crummium98Setup.exe wizard · Unzip and double-click build_win7_11.bat (runs build_win7_11.ps1 with Visual Studio Community)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSourceKitTab('win7-11');
                setSelectedFileIdx(0);
              }}
              className={`px-2.5 py-1 text-[11px] ${
                sourceKitTab === 'win7-11' ? 'win98-btn win98-btn-pressed font-bold' : 'win98-btn'
              }`}
            >
              Win7–11 (Browser + Installer)
            </button>
            <button
              type="button"
              onClick={() => {
                setSourceKitTab('legacy98');
                setSelectedFileIdx(0);
              }}
              className={`px-2.5 py-1 text-[11px] ${
                sourceKitTab === 'legacy98' ? 'win98-btn win98-btn-pressed font-bold' : 'win98-btn'
              }`}
            >
              Legacy Win98 SE
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(activeFile.filename, activeFile.content)}
              className="win98-btn px-2.5 py-1 text-[11px]"
            >
              Download {activeFile.filename}
            </button>
            <button
              type="button"
              onClick={() => handleDownloadZip('ps1-bat')}
              disabled={downloadingKit !== null}
              className="win98-btn px-2.5 py-1 text-[11px] font-bold text-[#005500]"
            >
              {downloadingKit === 'ps1-bat' ? 'Exporting...' : 'Export .PS1 + .BAT Build (.ZIP)'}
            </button>
            <button
              type="button"
              onClick={() => handleDownloadBuildScript('ps1')}
              disabled={downloadingKit !== null}
              className="win98-btn px-2 py-1 text-[11px] font-bold text-[#000080]"
            >
              .PS1
            </button>
            <button
              type="button"
              onClick={() => handleDownloadBuildScript('bat')}
              disabled={downloadingKit !== null}
              className="win98-btn px-2 py-1 text-[11px] font-bold text-[#000080]"
            >
              .BAT
            </button>
            <button
              type="button"
              onClick={() => handleDownloadZip('full')}
              disabled={downloadingKit !== null}
              className="win98-btn px-3 py-1 text-[11px] font-bold text-[#000080]"
            >
              {downloadingKit === 'full' ? 'Building Bundle...' : 'Download Complete Bundle (.ZIP)'}
            </button>
          </div>
        </div>

        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* File Explorer Sidebar */}
          <aside className="w-[240px] shrink-0 bg-[#dfdfdf] border-r border-[#808080] p-2 overflow-y-auto win98-scroll">
            <div className="text-[11px] font-bold text-[#333333] px-1.5 pb-1.5 border-b border-[#a0a0a0] mb-1.5">
              Project Files ({fileList.length})
            </div>
            <div className="space-y-0.5">
              {fileList.map((file, idx) => {
                const selected = idx === safeIdx;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedFileIdx(idx)}
                    className={`w-full text-left px-2 py-1.5 text-[12px] flex items-center gap-2 cursor-pointer ${
                      selected ? 'bg-[#000080] text-white font-bold' : 'text-black hover:bg-[#c8d8f0]'
                    }`}
                  >
                    <SourceCodeIcon size={14} />
                    <span className="truncate font-mono-tabular text-[11px]">{file.filename}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Code Viewer */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden selectable-text">
            <div className="px-4 py-2 bg-[#f8f8f5] border-b border-[#c0c0c0] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="font-mono-tabular font-bold text-[12px] text-[#000080]">
                  {activeFile.path}
                </div>
                <div className="text-[11px] text-[#444444]">{activeFile.description}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(activeFile.content).catch(() => {});
                  setCopiedFile(true);
                  setTimeout(() => setCopiedFile(false), 1800);
                }}
                className="win98-btn px-2.5 py-1 text-[11px] shrink-0"
              >
                {copiedFile ? 'Copied' : 'Copy Code'}
              </button>
            </div>
            <pre className="flex-1 overflow-auto win98-scroll p-4 m-0 bg-[#ffffff] font-mono-tabular text-[12px] leading-[1.55] text-[#111111]">
              {activeFile.content}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  // 4. about:compat — Windows 7 through Windows 11 Compatibility & RAM Matrix
  if (page === 'about:compat') {
    return (
      <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
        <div className="max-w-[980px] mx-auto space-y-5">
          <div className="border-b-2 border-[#000080] pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-[20px] font-bold text-[#000080] m-0">
                Windows 7 SP1 through Windows 11 — Facebook & YouTube RAM Matrix
              </h1>
              <p className="text-[12px] text-[#444444] m-0 mt-0.5">
                Stripped ~1.8 MB Win98 GUI shell + tuned WebView2 engine vs ~580 MB full Chromium/Edge
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about:source')}
              className="win98-btn px-3 py-1.5 text-[12px] font-bold"
            >
              Get Win7–11 C++ Build Files
            </button>
          </div>

          <div className="border border-[#808080] overflow-x-auto">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#d4d0c8] text-left border-b border-[#808080]">
                  <th className="py-2 px-3">Windows OS</th>
                  <th className="py-2 px-3">Win98 Decoration Hook</th>
                  <th className="py-2 px-3 text-right">GUI Shell</th>
                  <th className="py-2 px-3 text-right">YouTube 1080p</th>
                  <th className="py-2 px-3 text-right">Facebook Feed</th>
                  <th className="py-2 px-3 text-right">Suspended</th>
                  <th className="py-2 px-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody>
                {OS_COMPATIBILITY_MATRIX.map((row, idx) => {
                  const active = settings.targetOs === row.id;
                  return (
                    <tr
                      key={row.id}
                      className={`${
                        active ? 'bg-[#e6eeff]' : idx % 2 === 0 ? 'bg-white' : 'bg-[#f6f6f6]'
                      } border-b border-[#e0e0e0]`}
                    >
                      <td className="py-2 px-3 font-bold text-[#000080] whitespace-nowrap">
                        {row.osName}
                      </td>
                      <td className="py-2 px-3 text-[#222222] text-[11px]">{row.decorationMethod}</td>
                      <td className="py-2 px-3 text-right font-mono-tabular whitespace-nowrap">
                        {row.guiShellRamMb}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-[#006600] whitespace-nowrap">
                        {row.yt1080RamMb}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-[#000080] whitespace-nowrap">
                        {row.fbFeedRamMb}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tabular text-[#444444] whitespace-nowrap">
                        {row.suspendedRamMb}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectTargetOs(row.id)}
                          className={`px-2.5 py-0.5 text-[11px] ${
                            active ? 'win98-btn win98-btn-pressed font-bold' : 'win98-btn'
                          }`}
                        >
                          {active ? 'Active' : 'Select'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#808080] bg-[#f8f8f5] p-4">
              <h2 className="text-[13px] font-bold text-[#000080] m-0 mb-2">
                Why This Is the Lightest Possible Win7–11 GUI
              </h2>
              <p className="text-[12px] text-[#222222] leading-relaxed m-0">
                Full Chrome, Edge, and Firefox spend 100–250 MB on browser UI chrome, extension hosts, sync daemons, updater services, and multi-process tab isolation before you even load a website. Crummium 98 strips the entire browser UI down to a <strong>140 KB Win32 executable</strong> (~1.8 MB RAM) with classic Windows 98 beveled controls, leaving RAM strictly for Facebook or YouTube itself.
              </p>
            </div>
            <div className="border border-[#808080] bg-[#f8f8f5] p-4">
              <h2 className="text-[13px] font-bold text-[#000080] m-0 mb-2">
                How Windows 7 SP1 & Windows 11 Share One Binary
              </h2>
              <p className="text-[12px] text-[#222222] leading-relaxed m-0">
                Compiled with <code>/SUBSYSTEM:WINDOWS,6.01</code> and static CRT (<code>/MT</code>), the exact same <code>crummium98.exe</code> runs natively on Windows 7 SP1, 8.1, 10, and 11. On Windows 10/11 it binds the OS built-in Evergreen WebView2 runtime with zero extra install; on Windows 7/8.1 it automatically loads a local <code>./WebView2_Win7_Fixed109/</code> runtime folder.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 5. about:favorites — Bookmarks Manager
  if (page === 'about:favorites') {
    return (
      <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
        <div className="max-w-[820px] mx-auto space-y-5">
          <h1 className="text-[20px] font-bold text-[#000080] border-b-2 border-[#000080] pb-2 m-0">
            Organize Favorites
          </h1>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmedTitle = newBmTitle.trim();
              const trimmedUrl = newBmUrl.trim();
              if (!trimmedTitle || !trimmedUrl) return;
              const lower = trimmedUrl.toLowerCase();
              const safeUrl =
                lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('about:')
                  ? trimmedUrl
                  : `https://${trimmedUrl.replace(/^[a-z][a-z0-9+.-]*:/i, '')}`;
              onAddBookmark(trimmedTitle, safeUrl);
              setNewBmTitle('');
              setNewBmUrl('');
            }}
            className="win98-raised p-3 bg-[#d4d0c8] flex flex-wrap items-end gap-2"
          >
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] font-bold mb-1">Title</label>
              <input
                type="text"
                value={newBmTitle}
                onChange={(e) => setNewBmTitle(e.target.value)}
                placeholder="My Lightweight Site"
                className="win98-sunken w-full h-[24px] px-2 text-[12px] bg-white"
              />
            </div>
            <div className="flex-[2] min-w-[220px]">
              <label className="block text-[11px] font-bold mb-1">URL</label>
              <input
                type="text"
                value={newBmUrl}
                onChange={(e) => setNewBmUrl(e.target.value)}
                placeholder="https://example.com"
                className="win98-sunken w-full h-[24px] px-2 text-[12px] bg-white"
              />
            </div>
            <button type="submit" className="win98-btn h-[24px] px-3 text-[12px] font-bold">
              Add Favorite
            </button>
          </form>

          <div className="border border-[#808080]">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#d4d0c8] text-left border-b border-[#808080]">
                  <th className="py-1.5 px-3">Title</th>
                  <th className="py-1.5 px-3">URL</th>
                  <th className="py-1.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {bookmarks.map((bm, idx) => (
                  <tr
                    key={bm.id}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#f6f6f6]'} border-b border-[#e0e0e0]`}
                  >
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        defaultValue={bm.title}
                        onBlur={(e) => onUpdateBookmark(bm.id, e.target.value, bm.url)}
                        aria-label="Favorite title"
                        className="win98-sunken w-full h-[22px] px-1.5 text-[12px] bg-white"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        defaultValue={bm.url}
                        onBlur={(e) => onUpdateBookmark(bm.id, bm.title, e.target.value)}
                        aria-label="Favorite URL"
                        className="win98-sunken w-full h-[22px] px-1.5 font-mono-tabular text-[11px] bg-white"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onNavigate(bm.url)}
                          className="win98-btn px-2 py-0.5 text-[11px]"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveBookmark(bm.id, -1)}
                          title="Move up"
                          className="win98-btn px-1.5 py-0.5 text-[11px]"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={idx === bookmarks.length - 1}
                          onClick={() => onMoveBookmark(bm.id, 1)}
                          title="Move down"
                          className="win98-btn px-1.5 py-0.5 text-[11px]"
                        >
                          ▼
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveBookmark(bm.id)}
                          className="win98-btn px-2 py-0.5 text-[11px]"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 5b. about:win98-server — Detailed Separate Modern PC Server Setup Guide for Windows 98 SE
  if (page === 'about:win98-server') {
    return (
      <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
        <div className="max-w-[920px] mx-auto space-y-5">
          <div className="border-b-2 border-[#000080] pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-[20px] font-bold text-[#000080] m-0">
                Windows 98 SE Modern-Web Companion Server Setup Guide
              </h1>
              <p className="text-[12px] text-[#444444] m-0 mt-0.5">
                How to install a server on a separate modern PC (Windows 10/11, Linux, or Raspberry Pi) so your real Windows 98 SE machine can browse Facebook, YouTube, and modern TLS 1.3 websites
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('about:home')}
                className="win98-btn px-3 py-1.5 text-[12px]"
              >
                ← Back to Start
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about:source')}
                className="win98-btn px-3 py-1.5 text-[12px] font-bold"
              >
                Open C++ Source Kit
              </button>
            </div>
          </div>

          <div className="win98-raised p-4 bg-[#f0f0ea] text-[12px] leading-relaxed space-y-2">
            <div className="font-bold text-[#000080]">Why a Separate Modern PC Server Is Required for Windows 98 SE</div>
            <p className="m-0">
              A stock Windows 98 SE machine (Pentium II/III/4, 64–512 MB RAM, Winsock 2, no AVX/SSE2, no TLS 1.3) cannot run Facebook&apos;s React JS bundles or YouTube&apos;s VP9/AV1 video player directly on the CPU. By placing a modern PC (Windows 10/11, Linux desktop, or a Raspberry Pi 4/5) on your same local network, the modern PC handles TLS 1.3 encryption, JavaScript execution, and video decoding, then streams clean HTML or interactive frames over plain HTTP to Windows 98 SE.
            </p>
          </div>

          {/* Step 1: Network & Firewall */}
          <div className="border border-[#808080] bg-white p-4 space-y-2.5 text-[12px]">
            <h2 className="text-[14px] font-bold text-[#000080] m-0">
              Step 1 — Put Both Computers on the Same Local Network (LAN)
            </h2>
            <ol className="list-decimal pl-5 space-y-1.5 m-0 leading-relaxed">
              <li>Connect both your <strong>modern server PC</strong> and your <strong>Windows 98 SE PC</strong> to the same home router via Ethernet (recommended for smooth video).</li>
              <li>On the modern PC, find its local LAN IP address:
                <pre className="mt-1 p-2 bg-[#f4f4f0] border border-[#c0c0c0] font-mono-tabular text-[11px] overflow-x-auto">
{`# On Windows 10/11 (Command Prompt):
ipconfig   # Note your IPv4 Address, e.g. 192.168.1.50

# On Linux / Raspberry Pi:
hostname -I`}
                </pre>
              </li>
              <li>Assign a static DHCP reservation for the modern PC in your router settings so its IP (e.g. <code>192.168.1.50</code>) never changes.</li>
              <li>Verify connectivity from Windows 98 SE: open MS-DOS Prompt and run <code>ping 192.168.1.50</code>.</li>
            </ol>
          </div>

          {/* Step 2: Full Interactive Facebook & YouTube via Browservice / WRP */}
          <div className="border border-[#808080] bg-white p-4 space-y-2.5 text-[12px]">
            <h2 className="text-[14px] font-bold text-[#000080] m-0">
              Step 2 — Full Interactive Facebook &amp; YouTube on Windows 98 SE (Browservice Server)
            </h2>
            <p className="m-0 leading-relaxed">
              For full interactive <strong>Facebook</strong> (login, scrolling feed, Messenger) and <strong>YouTube</strong> (video + audio playback) on Windows 98 SE, install the open-source <strong>Browservice</strong> remote-rendering proxy on your modern PC. It runs headless Chromium on the modern PC and translates pages into lightweight HTTP/JPEG frames compatible with IE 5/6, RetroZilla, or Crummium 98 Legacy on Win98 SE.
            </p>
            <ol className="list-decimal pl-5 space-y-1.5 m-0 leading-relaxed">
              <li>Download the latest Windows or Linux release of <strong>Browservice</strong> from <code>github.com/ttalvitie/browservice/releases</code> onto the modern PC and extract it to <code>C:\browservice\</code>.</li>
              <li>Open PowerShell/Command Prompt on the modern PC and start Browservice bound to your LAN IP on port <code>8080</code>:
                <pre className="mt-1 p-2 bg-[#f4f4f0] border border-[#c0c0c0] font-mono-tabular text-[11px] overflow-x-auto">
{`cd C:\\browservice
browservice.exe --vice-opt-http-listen-addr=0.0.0.0:8080 --window-limit=4 --initial-quality=75`}
                </pre>
              </li>
              <li>Allow inbound TCP port <code>8080</code> on the modern Windows 10/11 PC&apos;s Firewall (run as Administrator):
                <pre className="mt-1 p-2 bg-[#f4f4f0] border border-[#c0c0c0] font-mono-tabular text-[11px] overflow-x-auto">
{`netsh advfirewall firewall add rule name="Crummium Win98 Browservice" dir=in action=allow protocol=TCP localport=8080`}
                </pre>
              </li>
              <li>On your <strong>Windows 98 SE PC</strong>, open Crummium 98 Legacy (or Internet Explorer 6 / RetroZilla) and navigate to:
                <pre className="mt-1 p-2 bg-[#f4f4f0] border border-[#c0c0c0] font-mono-tabular text-[11px] overflow-x-auto">
{`http://192.168.1.50:8080`}
                </pre>
              </li>
              <li>Inside the Browservice bar that appears, type <code>https://www.facebook.com</code> or <code>https://www.youtube.com</code>. All clicks, typing, logins, and scrolling work directly from Windows 98 SE while using under <strong>32 MB RAM</strong> on the Win98 PC!</li>
            </ol>
            <div className="bg-[#ffffe0] border border-[#c0c090] p-2 text-[11px]">
              <strong>Tip for YouTube Audio on Win98 SE:</strong> Browservice renders video smoothly inside Win98 SE; for low-latency audio on a Pentium III, pair it with an Icecast/MP3 audio loopback stream on the modern PC or use <code>yt-dlp</code> + <code>ffmpeg</code> to transcode YouTube URLs to 360p/480p MPEG-1 for Windows Media Player 6.4.
            </div>
          </div>

          {/* Step 3: Crummium 98 Companion Node.js Server */}
          <div className="border border-[#808080] bg-white p-4 space-y-2.5 text-[12px]">
            <h2 className="text-[14px] font-bold text-[#000080] m-0">
              Step 3 — Installing the Crummium 98 Companion Server (Lightweight HTML &amp; Strip-Proxy)
            </h2>
            <p className="m-0 leading-relaxed">
              For fast, ultra-light reading of news, BibleGateway.com, afr.net, Wikipedia, and modern HTTPS websites without image-streaming overhead, run Crummium 98&apos;s own Node.js server on your modern PC:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5 m-0 leading-relaxed">
              <li>Install <strong>Node.js 20 LTS</strong> (<code>nodejs.org</code>) on the modern PC.</li>
              <li>Copy the Crummium 98 project folder onto the modern PC, open a terminal inside it, and run:
                <pre className="mt-1 p-2 bg-[#f4f4f0] border border-[#c0c0c0] font-mono-tabular text-[11px] overflow-x-auto">
{`npm install
npm run build
npm start`}
                </pre>
              </li>
              <li>Open Windows Firewall port <code>3000</code> on the modern PC:
                <pre className="mt-1 p-2 bg-[#f4f4f0] border border-[#c0c0c0] font-mono-tabular text-[11px] overflow-x-auto">
{`netsh advfirewall firewall add rule name="Crummium 98 Companion Server" dir=in action=allow protocol=TCP localport=3000`}
                </pre>
              </li>
              <li>Point your Windows 98 SE client to <code>http://192.168.1.50:3000/api/browse?url=https://afr.net</code> (or load the companion web portal at <code>http://192.168.1.50:3000</code>). The modern PC handles TLS 1.3 and strips heavy ads/scripts before returning clean lightweight HTML.</li>
            </ol>
          </div>

          {/* Step 4: Optional Direct TLS 1.3 Proxy */}
          <div className="border border-[#808080] bg-[#f8f8f5] p-4 space-y-1.5 text-[12px]">
            <h2 className="text-[13px] font-bold text-[#000080] m-0">
              Optional Step 4 — System-Wide HTTPS/TLS 1.3 Offloading (ProxyMII / WebOne)
            </h2>
            <p className="m-0 leading-relaxed">
              If you also want older native Windows 98 apps to fetch modern HTTPS URLs transparently, install <strong>WebOne</strong> (<code>github.com/atauenis/webone</code>) on the modern PC on port <code>8081</code>, then configure Windows 98 SE&apos;s <em>Control Panel → Internet Options → Connections → LAN Settings → Proxy Server</em> to <code>192.168.1.50 : 8081</code>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 5c. about:license — GNU GPL v3.0 License & Credits
  if (page === 'about:license') {
    const gplNoticeText = `SPDX-License-Identifier: GPL-3.0-or-later

Crummium 98: The Crummiest Browser Ever Made!
Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!

This project is free software licensed under the GNU General Public License,
Version 3.0 or (at your option) any later version (GPL-3.0-or-later).

Key Rights & Conditions:
- Freedom to run Crummium 98 for any purpose.
- Freedom to study and modify the source code.
- Freedom to redistribute verbatim or modified copies under GNU GPL v3.0,
  retaining this copyright and attribution notice and providing corresponding
  source code for any distributed binaries.
- Distributed without warranty of any kind, express or implied.

Full official GNU GPL v3.0 text: https://www.gnu.org/licenses/gpl-3.0.txt
`;

    return (
      <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
        <div className="max-w-[820px] mx-auto space-y-4">
          <div className="border-b-2 border-[#000080] pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-[20px] font-bold text-[#000080] m-0">
                GNU General Public License v3.0 (GPL-3.0-or-later)
              </h1>
              <p className="text-[12px] text-[#444444] m-0 mt-0.5">
                Crummium 98: The Crummiest Browser Ever Made! · Free &amp; Open-Source Software
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => downloadTextFile('LICENSE', gplNoticeText)}
                className="win98-btn px-3 py-1.5 text-[12px] font-bold"
              >
                Download LICENSE
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about:home')}
                className="win98-btn px-3 py-1.5 text-[12px]"
              >
                ← Back to Start
              </button>
            </div>
          </div>

          <div className="win98-raised p-4 bg-[#d4d0c8] text-[12px] space-y-1">
            <div className="font-bold text-black">Copyright &amp; Attribution</div>
            <div className="font-mono-tabular text-[#000080] font-semibold">
              Copyright (C) 2026 Andrew D. Harris &lt;andrew2325@gmail.com&gt; with the help of Gemini!
            </div>
          </div>

          <pre className="win98-sunken p-4 bg-[#f8f8f5] font-mono-tabular text-[12px] leading-relaxed whitespace-pre-wrap m-0">
            {gplNoticeText}
          </pre>

          <div className="text-[12px] text-[#333333]">
            Read the complete official FSF license text at{' '}
            <button
              type="button"
              onClick={() => onNavigate('https://www.gnu.org/licenses/gpl-3.0.txt')}
              className="text-[#0000cc] underline cursor-pointer font-semibold"
            >
              https://www.gnu.org/licenses/gpl-3.0.txt
            </button>
            .
          </div>
        </div>
      </div>
    );
  }

  // 6. about:history — Browsing History
  const filteredHistory = history.filter(
    (h) =>
      h.title.toLowerCase().includes(historyFilter.toLowerCase()) ||
      h.url.toLowerCase().includes(historyFilter.toLowerCase())
  );

  return (
    <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
      <div className="max-w-[820px] mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#000080] pb-2">
          <h1 className="text-[20px] font-bold text-[#000080] m-0">Browsing History</h1>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={historyFilter}
              onChange={(e) => setHistoryFilter(e.target.value)}
              placeholder="Filter history..."
              className="win98-sunken h-[24px] px-2 text-[12px] bg-white w-[180px]"
            />
            <button
              type="button"
              onClick={onClearHistory}
              disabled={history.length === 0}
              className="win98-btn h-[24px] px-3 text-[11px]"
            >
              Clear History
            </button>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="border border-[#c0c0c0] bg-[#f8f8f8] p-4 text-[12px] text-[#444444]">
            No history entries recorded yet. Visit any page from the Address bar or Start Page to populate your history.
          </div>
        ) : (
          <div className="border border-[#808080]">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#d4d0c8] text-left border-b border-[#808080]">
                  <th className="py-1.5 px-3">Page</th>
                  <th className="py-1.5 px-3">URL</th>
                  <th className="py-1.5 px-3 text-right">Visited</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#f6f6f6]'} border-b border-[#e0e0e0]`}
                  >
                    <td className="py-1.5 px-3 font-medium">
                      <a
                        href={item.url}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(item.url);
                        }}
                        className="text-[#0000cc] underline cursor-pointer"
                      >
                        {item.title}
                      </a>
                    </td>
                    <td className="py-1.5 px-3 font-mono-tabular text-[11px] text-[#444444] truncate max-w-[280px]">
                      {item.url}
                    </td>
                    <td className="py-1.5 px-3 text-right font-mono-tabular text-[11px] text-[#555555] whitespace-nowrap">
                      {new Date(item.visitedAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
