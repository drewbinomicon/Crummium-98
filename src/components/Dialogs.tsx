import React, { useState } from 'react';
import { OS_COMPATIBILITY_MATRIX } from '../data/nativeSourceKit';
import type { BrowserSettings, ColorSchemeId, TargetOsProfile } from '../types/browser';
import { CrummyHuntIcon, RamChipIcon } from './Win98Icons';

interface RamMonitorContentProps {
  ramHistory: number[];
  currentRamMb: number;
  baseRamMb: number;
  videoPlayerRamMb: number;
  liveJsHeapMb: number | null;
  hasYoutubeActive: boolean;
  tabCount: number;
  maxCacheMb: number;
  onTrimRam: () => void;
  onOpenMemoryPage: () => void;
}

export const RamMonitorContent: React.FC<RamMonitorContentProps> = ({
  ramHistory,
  currentRamMb,
  baseRamMb,
  videoPlayerRamMb,
  liveJsHeapMb,
  hasYoutubeActive,
  tabCount,
  maxCacheMb,
  onTrimRam,
  onOpenMemoryPage,
}) => {
  const peakMb = Math.max(...ramHistory, currentRamMb, 1);
  const maxScale = Math.max(64, Math.ceil(peakMb / 64) * 64);
  const points = ramHistory
    .map((val, idx) => {
      const x = (idx / Math.max(1, ramHistory.length - 1)) * 340;
      const y = 120 - Math.min(1, val / maxScale) * 112;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex-1 flex flex-col p-2.5 gap-2 bg-[#c0c0c0] text-black overflow-hidden">
      <div className="flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 font-bold">
          <RamChipIcon size={14} />
          <span>{hasYoutubeActive ? 'Win7–11 Est. (incl. YT Video)' : 'Win7–11 Working Set Est.'}</span>
        </div>
        <span className="font-mono-tabular font-bold text-[#000080]">
          ~{currentRamMb.toFixed(1)} MB est.
        </span>
      </div>

      {/* Classic Windows 98 System Monitor Green-on-Black Oscilloscope */}
      <div className="win98-sunken bg-black p-1.5 flex-1 min-h-[112px] flex flex-col justify-between relative">
        <span className="absolute top-1 left-2 text-[9px] font-mono-tabular text-[#00aa00] pointer-events-none">
          0–{maxScale} MB
        </span>
        <svg viewBox="0 0 340 124" className="w-full h-full" preserveAspectRatio="none">
          {/* Grid Lines */}
          {[24, 48, 72, 96].map((y) => (
            <line key={y} x1="0" y1={y} x2="340" y2={y} stroke="#004400" strokeWidth="1" />
          ))}
          {[68, 136, 204, 272].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="124" stroke="#004400" strokeWidth="1" />
          ))}
          {ramHistory.length > 1 && (
            <polyline
              fill="none"
              stroke="#00ff00"
              strokeWidth="2"
              points={points}
            />
          )}
        </svg>
        <div className="flex flex-wrap justify-between gap-x-2 text-[10px] font-mono-tabular text-[#00cc00] pt-1 border-t border-[#003300]">
          <span>Base: {baseRamMb.toFixed(1)} MB</span>
          <span>YT Player: {videoPlayerRamMb > 0 ? `~${videoPlayerRamMb.toFixed(0)} MB` : '0 MB'}</span>
          <span>
            Live JS: {liveJsHeapMb !== null ? `${liveJsHeapMb.toFixed(1)} MB` : 'N/A'}
          </span>
          <span>Tabs: {tabCount} · Cache: {maxCacheMb}M</span>
        </div>
      </div>

      <div className="text-[10px] text-[#333333] leading-snug">
        Browsers block web pages from reading cross-origin YouTube iframe OS RAM. Compile <strong>crummium98.exe</strong> (C++ Kit) for live Windows OS video-player RAM.
      </div>

      <div className="flex items-center justify-between gap-2 shrink-0">
        <button type="button" onClick={onTrimRam} className="win98-btn px-3 py-1 text-[11px] font-bold">
          Trim Working Set
        </button>
        <button type="button" onClick={onOpenMemoryPage} className="win98-btn px-3 py-1 text-[11px]">
          Detailed Tab Profiler...
        </button>
      </div>
    </div>
  );
};

interface InternetOptionsContentProps {
  settings: BrowserSettings;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onClose: () => void;
}

export const InternetOptionsContent: React.FC<InternetOptionsContentProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'webkit' | 'appearance'>('webkit');
  const [homeDraft, setHomeDraft] = useState(settings.homePage);

  return (
    <div className="flex-1 flex flex-col p-3 bg-[#c0c0c0] text-black overflow-hidden">
      {/* Classic Win98 Property Sheet Tabs */}
      <div className="flex items-end gap-0.5 pl-1 shrink-0">
        {(
          [
            ['general', 'General'],
            ['webkit', 'WebKit & RAM'],
            ['appearance', 'Win98–11 Theme'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3 py-1 text-[11px] cursor-pointer ${
              activeTab === id ? 'win98-tab-active' : 'win98-tab'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="win98-raised flex-1 p-3.5 overflow-y-auto win98-scroll space-y-3 text-[12px]">
        {activeTab === 'general' && (
          <>
            <fieldset className="win98-fieldset p-3 space-y-2">
              <legend className="px-1 text-[11px] font-bold">Home page</legend>
              <div className="text-[11px] text-[#333333]">
                Address loaded when you launch Crummium 98 or click Home:
              </div>
              <input
                type="text"
                value={homeDraft}
                onChange={(e) => setHomeDraft(e.target.value)}
                onBlur={() => onUpdateSettings({ homePage: homeDraft.trim() || 'about:home' })}
                className="win98-sunken w-full h-[24px] px-2 text-[12px] bg-white"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHomeDraft('about:home');
                    onUpdateSettings({ homePage: 'about:home' });
                  }}
                  className="win98-btn px-2.5 py-0.5 text-[11px]"
                >
                  Use Crummium Start
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHomeDraft('https://www.youtube.com/watch?v=wYi24D9lHqc');
                    onUpdateSettings({ homePage: 'https://www.youtube.com/watch?v=wYi24D9lHqc' });
                  }}
                  className="win98-btn px-2.5 py-0.5 text-[11px]"
                >
                  Use Beard Cage
                </button>
              </div>
            </fieldset>

            <fieldset className="win98-fieldset p-3 space-y-2">
              <legend className="px-1 text-[11px] font-bold">Reading & Stripped GUI Mode</legend>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.minimalGui}
                  onChange={(e) => onUpdateSettings({ minimalGui: e.target.checked })}
                />
                <span>Ultra-Minimal GUI (strip Menu Bar, Favorites Bar & labels to 1 row)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showFavoritesBar}
                  onChange={(e) => onUpdateSettings({ showFavoritesBar: e.target.checked })}
                />
                <span>Show Quick Links / Favorites bar below Address bar</span>
              </label>
              <div className="flex items-center justify-between pt-1">
                <span>Default Page Typography:</span>
                <select
                  value={settings.pageFont}
                  onChange={(e) => onUpdateSettings({ pageFont: e.target.value as 'serif' | 'sans' })}
                  className="win98-sunken h-[22px] px-1.5 bg-white text-[11px]"
                >
                  <option value="serif">Classic Serif (Times / Georgia)</option>
                  <option value="sans">Clean Sans (Public Sans / Tahoma)</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span>Viewport Zoom:</span>
                <select
                  value={settings.zoomPercent}
                  onChange={(e) => onUpdateSettings({ zoomPercent: Number(e.target.value) })}
                  className="win98-sunken h-[22px] px-1.5 bg-white text-[11px]"
                >
                  <option value={90}>90%</option>
                  <option value={100}>100% (Default)</option>
                  <option value={110}>110%</option>
                  <option value={125}>125%</option>
                </select>
              </div>
            </fieldset>
          </>
        )}

        {activeTab === 'webkit' && (
          <>
            <fieldset className="win98-fieldset p-3 space-y-2">
              <legend className="px-1 text-[11px] font-bold">Engine & Memory Optimization Flags</legend>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.singleProcessWebKit}
                  onChange={(e) => onUpdateSettings({ singleProcessWebKit: e.target.checked })}
                />
                <span>Cap renderer processes (--renderer-process-limit=2 / single-process)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.disableJsJit}
                  onChange={(e) => onUpdateSettings({ disableJsJit: e.target.checked })}
                />
                <span>Cap V8/JSC old-space heap (256 MB max / LLInt low-RAM mode)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.blockScriptsAndTrackers}
                  onChange={(e) => onUpdateSettings({ blockScriptsAndTrackers: e.target.checked })}
                />
                <span>Strip heavy third-party trackers & telemetry automatically</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.gpuAcceleration}
                  onChange={(e) => onUpdateSettings({ gpuAcceleration: e.target.checked })}
                />
                <span>Enable GPU hardware acceleration (smoother YouTube; +~26 MB GPU process)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.loadImages}
                  onChange={(e) => onUpdateSettings({ loadImages: e.target.checked })}
                />
                <span>Decode inline web images (uncheck for ultra-low RAM)</span>
              </label>
            </fieldset>

            <fieldset className="win98-fieldset p-3 space-y-2">
              <legend className="px-1 text-[11px] font-bold">Cache Ceiling</legend>
              <div className="flex items-center justify-between text-[11px]">
                <span>Max decoded cache size:</span>
                <span className="font-mono-tabular font-bold">{settings.maxCacheMb} MB</span>
              </div>
              <input
                type="range"
                min={2}
                max={32}
                step={2}
                value={settings.maxCacheMb}
                onChange={(e) => onUpdateSettings({ maxCacheMb: Number(e.target.value) })}
                className="w-full"
              />
              <div className="text-[11px] text-[#444444]">
                Recommended: 32 MB disk cache for Win7–11 Facebook/YouTube; 4 MB for vintage Win98 SE.
              </div>
            </fieldset>
          </>
        )}

        {activeTab === 'appearance' && (
          <>
            <fieldset className="win98-fieldset p-3 space-y-2">
              <legend className="px-1 text-[11px] font-bold">Windows 98 Classic Color Scheme</legend>
              <select
                value={settings.colorScheme}
                onChange={(e) => onUpdateSettings({ colorScheme: e.target.value as ColorSchemeId })}
                className="win98-sunken w-full h-[24px] px-2 bg-white text-[12px]"
              >
                <option value="win98-standard">Windows 98 Standard (Teal Desktop + Navy Gradient)</option>
                <option value="win2000-slate">Windows 2000 Classic (Steel Blue Desktop)</option>
                <option value="rainy-day">Rainy Day (Slate Gray-Blue Titlebars)</option>
                <option value="high-contrast">High Contrast Classic (Deep Navy & Crisp White)</option>
              </select>
            </fieldset>

            <fieldset className="win98-fieldset p-3 space-y-2">
              <legend className="px-1 text-[11px] font-bold">Target Windows Profile (Win7–11)</legend>
              <select
                value={settings.targetOs}
                onChange={(e) => onUpdateSettings({ targetOs: e.target.value as TargetOsProfile })}
                className="win98-sunken w-full h-[24px] px-2 bg-white text-[12px]"
              >
                {OS_COMPATIBILITY_MATRIX.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.osName} — Shell {row.guiShellRamMb} · YT {row.yt1080RamMb}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-[#333333]">
                {OS_COMPATIBILITY_MATRIX.find((r) => r.id === settings.targetOs)?.notes}
              </div>
            </fieldset>
          </>
        )}
      </div>

      {/* Bottom Dialog Buttons */}
      <div className="flex justify-end gap-2 pt-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onUpdateSettings({ homePage: homeDraft.trim() || 'about:home' });
            onClose();
          }}
          className="win98-btn px-5 py-1 text-[12px] font-bold"
        >
          OK
        </button>
        <button type="button" onClick={onClose} className="win98-btn px-4 py-1 text-[12px]">
          Cancel
        </button>
      </div>
    </div>
  );
};

interface AboutDialogContentProps {
  totalRamMb: number;
  onOpenSource: () => void;
  onClose: () => void;
}

export const AboutDialogContent: React.FC<AboutDialogContentProps> = ({
  totalRamMb,
  onOpenSource,
  onClose,
}) => (
  <div className="flex-1 flex flex-col p-4 bg-[#c0c0c0] text-black justify-between">
    <div className="space-y-3">
      <div
        className="p-3.5 text-white flex items-center gap-3 border border-[#808080]"
        style={{ background: 'linear-gradient(90deg, #000080 0%, #1084d0 100%)' }}
      >
        <div className="win98-raised p-1.5 bg-[#c0c0c0]">
          <CrummyHuntIcon size={32} />
        </div>
        <div>
          <div className="text-[16px] font-bold leading-tight">Crummium 98</div>
          <div className="text-[11px] text-[#e0eeff]">
            The Crummiest Browser Ever Made! · Windows 7–11 Edition
          </div>
        </div>
      </div>

      <div className="text-[12px] leading-relaxed space-y-1.5">
        <p className="m-0">
          Built for the lightest possible GUI footprint, wrapped in authentic Windows 98 non-client window decorations.
        </p>
        <p className="m-0 font-mono-tabular text-[11px] text-[#222222]">
          Modeled Working Set: ~{totalRamMb.toFixed(1)} MB est.
          <br />
          License: GNU GPL v3.0 (GPL-3.0-or-later)
          <br />
          Credit: Andrew D. Harris &lt;andrew2325@gmail.com&gt; with the help of Gemini!
        </p>
      </div>
    </div>

    <div className="flex items-center justify-between pt-3 border-t border-[#808080]">
      <button
        type="button"
        onClick={() => {
          onOpenSource();
          onClose();
        }}
        className="win98-btn px-3 py-1 text-[11px]"
      >
        View C++ Source Kit
      </button>
      <button type="button" onClick={onClose} className="win98-btn px-6 py-1 text-[12px] font-bold">
        OK
      </button>
    </div>
  </div>
);
