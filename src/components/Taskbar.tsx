import React, { useEffect, useState } from 'react';
import type { WindowState } from '../types/browser';
import {
  ComputerIcon,
  CrummyHuntIcon,
  RamChipIcon,
  SettingsIcon,
  SourceCodeIcon,
  Win98FlagIcon,
} from './Win98Icons';

interface TaskbarProps {
  windows: WindowState[];
  activeWindowId: WindowState['id'] | null;
  totalRamMb: number;
  hasYoutubeActive?: boolean;
  osLabel: string;
  onSelectWindow: (id: WindowState['id']) => void;
  onOpenWindow: (id: WindowState['id']) => void;
  onOpenUrl: (url: string) => void;
  onTrimRam: () => void;
}

export const Taskbar: React.FC<TaskbarProps> = ({
  windows,
  activeWindowId,
  totalRamMb,
  hasYoutubeActive = false,
  osLabel,
  onSelectWindow,
  onOpenWindow,
  onOpenUrl,
  onTrimRam,
}) => {
  const [startOpen, setStartOpen] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    }, 15_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!startOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-start-menu]') && !target.closest('[data-start-btn]')) {
        setStartOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [startOpen]);

  const getWindowIcon = (id: WindowState['id']) => {
    switch (id) {
      case 'browser':
        return <CrummyHuntIcon size={14} />;
      case 'ram-monitor':
        return <RamChipIcon size={14} />;
      case 'options':
        return <SettingsIcon size={14} />;
      case 'source-explorer':
        return <SourceCodeIcon size={14} />;
      case 'about':
        return <ComputerIcon size={14} />;
    }
  };

  return (
    <>
      {startOpen && (
        <div
          data-start-menu
          className="fixed bottom-[30px] left-[2px] z-[9999] win98-window flex w-[238px] p-[2px]"
        >
          {/* Classic vertical Windows 98 blue sidebar */}
          <div
            className="w-[24px] shrink-0 flex items-end justify-center pb-2"
            style={{
              background: 'linear-gradient(180deg, #000080 0%, #1084d0 100%)',
            }}
          >
            <span
              className="text-white font-bold text-[13px] tracking-wide whitespace-nowrap"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              Crummium <span className="font-normal">98</span>
            </span>
          </div>

          <div className="flex-1 flex flex-col py-1 bg-[#c0c0c0]">
            <button
              type="button"
              onClick={() => {
                onOpenWindow('browser');
                setStartOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-left text-[12px] text-black hover:bg-[#000080] hover:text-white cursor-pointer"
            >
              <CrummyHuntIcon size={16} />
              <span>Crummium 98 Browser</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenWindow('ram-monitor');
                setStartOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-left text-[12px] text-black hover:bg-[#000080] hover:text-white cursor-pointer"
            >
              <RamChipIcon size={16} />
              <span>System RAM Monitor</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenWindow('browser');
                onOpenUrl('about:source');
                setStartOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-left text-[12px] text-black hover:bg-[#000080] hover:text-white cursor-pointer"
            >
              <SourceCodeIcon size={16} />
              <span>Win98–11 C++ Source Kit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenWindow('browser');
                onOpenUrl('about:compat');
                setStartOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-left text-[12px] text-black hover:bg-[#000080] hover:text-white cursor-pointer"
            >
              <ComputerIcon size={16} />
              <span>Win98–11 Compatibility</span>
            </button>

            <div className="my-1 mx-2 border-t border-[#808080] border-b border-b-white h-[2px]" />

            <button
              type="button"
              onClick={() => {
                onOpenWindow('options');
                setStartOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-left text-[12px] text-black hover:bg-[#000080] hover:text-white cursor-pointer"
            >
              <SettingsIcon size={16} />
              <span>Internet Options...</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onTrimRam();
                setStartOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-left text-[12px] text-black hover:bg-[#000080] hover:text-white cursor-pointer"
            >
              <RamChipIcon size={16} />
              <span>Trim Working Set RAM</span>
            </button>

            <div className="my-1 mx-2 border-t border-[#808080] border-b border-b-white h-[2px]" />

            <button
              type="button"
              onClick={() => {
                onOpenWindow('about');
                setStartOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-left text-[12px] text-black hover:bg-[#000080] hover:text-white cursor-pointer"
            >
              <Win98FlagIcon size={16} />
              <span>About Crummium 98</span>
            </button>
          </div>
        </div>
      )}

      {/* Fixed Windows 98 Taskbar */}
      <footer className="fixed bottom-0 left-0 right-0 h-[30px] bg-[#c0c0c0] border-t-2 border-white flex items-center px-[3px] gap-1 z-[9990]">
        <button
          type="button"
          data-start-btn
          onClick={() => setStartOpen((v) => !v)}
          className={`win98-btn h-[22px] px-2 gap-1.5 font-bold text-[12px] shrink-0 ${
            startOpen ? 'win98-btn-pressed' : ''
          }`}
        >
          <Win98FlagIcon size={14} />
          <span>Start</span>
        </button>

        {/* Quick Launch separator */}
        <div className="h-[20px] w-[2px] border-l border-[#808080] border-r border-white mx-0.5 shrink-0" />

        {/* Quick Launch Icons */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenWindow('browser')}
            title="Launch Crummium 98"
            className="win98-tool-btn w-[22px] h-[22px]"
          >
            <CrummyHuntIcon size={15} />
          </button>
          <button
            type="button"
            onClick={() => onOpenWindow('ram-monitor')}
            title="System RAM Monitor"
            className="win98-tool-btn w-[22px] h-[22px]"
          >
            <RamChipIcon size={15} />
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenWindow('browser');
              onOpenUrl('about:source');
            }}
            title="Win98–11 C++ Source Kit"
            className="win98-tool-btn w-[22px] h-[22px]"
          >
            <SourceCodeIcon size={15} />
          </button>
        </div>

        <div className="h-[20px] w-[2px] border-l border-[#808080] border-r border-white mx-0.5 shrink-0" />

        {/* Open Window Task Buttons */}
        <div className="flex-1 flex items-center gap-1 min-w-0 overflow-hidden">
          {windows
            .filter((w) => w.open)
            .map((w) => {
              const isFocused = activeWindowId === w.id && !w.minimized;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectWindow(w.id)}
                  className={`h-[22px] px-2 flex items-center gap-1.5 text-[11px] max-w-[200px] min-w-[90px] truncate cursor-pointer ${
                    isFocused
                      ? 'win98-btn win98-btn-pressed win98-dither-bg font-bold'
                      : 'win98-btn font-normal'
                  }`}
                >
                  <span className="shrink-0">{getWindowIcon(w.id)}</span>
                  <span className="truncate">{w.title}</span>
                </button>
              );
            })}
        </div>

        {/* Sunken System Tray */}
        <div className="win98-sunken-panel h-[22px] px-2 flex items-center gap-2 shrink-0 text-[11px] text-black">
          <button
            type="button"
            onClick={onTrimRam}
            title="Modeled Win7-11 working set (browsers hide cross-origin YouTube iframe OS RAM; click to trim working set)"
            className="flex items-center gap-1 hover:underline cursor-pointer tabular-nums whitespace-nowrap"
          >
            <RamChipIcon size={13} />
            <span className="font-mono-tabular font-medium">
              {hasYoutubeActive
                ? `~${totalRamMb.toFixed(0)} MB YT`
                : `~${totalRamMb.toFixed(1)} MB est.`}
            </span>
          </button>
          <span className="text-[#808080]" aria-hidden="true">
            |
          </span>
          <span className="hidden sm:inline text-[#222222] whitespace-nowrap">{osLabel}</span>
          <span className="hidden sm:inline text-[#808080]" aria-hidden="true">
            |
          </span>
          <span className="tabular-nums whitespace-nowrap">{clock}</span>
        </div>
      </footer>
    </>
  );
};
