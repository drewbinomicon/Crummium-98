import React, { useRef } from 'react';
import type { WindowState } from '../types/browser';
import { CloseGlyph, MaximizeGlyph, MinimizeGlyph } from './Win98Icons';

interface Win98WindowProps {
  win: WindowState;
  active: boolean;
  icon: React.ReactNode;
  resizable?: boolean;
  showMaximize?: boolean;
  showMinimize?: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onMove: (x: number, y: number) => void;
  onResize?: (width: number, height: number) => void;
  children: React.ReactNode;
}

export const Win98Window: React.FC<Win98WindowProps> = ({
  win,
  active,
  icon,
  resizable = true,
  showMaximize = true,
  showMinimize = true,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  onResize,
  children,
}) => {
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);

  if (!win.open || win.minimized) return null;

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus();
    if (win.maximized) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };
  };

  const handleTitlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const nextX = Math.max(-win.width + 120, Math.min(window.innerWidth - 120, dragRef.current.origX + dx));
    const nextY = Math.max(0, Math.min(window.innerHeight - 64, dragRef.current.origY + dy));
    onMove(nextX, nextY);
  };

  const handleTitlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragRef.current = null;
    }
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizable || win.maximized || !onResize) return;
    e.stopPropagation();
    onFocus();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: win.width,
      origH: win.height,
    };
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current || !onResize) return;
    const nextW = Math.max(380, resizeRef.current.origW + (e.clientX - resizeRef.current.startX));
    const nextH = Math.max(260, resizeRef.current.origH + (e.clientY - resizeRef.current.startY));
    onResize(nextW, nextH);
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (resizeRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      resizeRef.current = null;
    }
  };

  const style: React.CSSProperties = win.maximized
    ? {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: 'calc(100vh - 30px)',
        zIndex: win.zIndex,
      }
    : {
        position: 'fixed',
        top: win.y,
        left: win.x,
        width: win.width,
        height: win.height,
        maxWidth: 'calc(100vw - 8px)',
        maxHeight: 'calc(100vh - 36px)',
        zIndex: win.zIndex,
      };

  return (
    <div
      style={style}
      onMouseDown={onFocus}
      className="win98-window flex flex-col p-[3px] select-none"
      role="dialog"
      aria-label={win.title}
    >
      {/* Classic Windows 98 Title Bar */}
      <div
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
        onDoubleClick={() => {
          if (showMaximize && onToggleMaximize) onToggleMaximize();
        }}
        className={`flex items-center justify-between gap-2 h-[22px] px-1.5 shrink-0 cursor-default ${
          active ? 'win98-titlebar-active' : 'win98-titlebar-inactive'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="shrink-0 flex items-center">{icon}</span>
          <span className="text-[12px] font-bold tracking-[0.01em] truncate leading-none">
            {win.title}
          </span>
        </div>

        <div className="flex items-center gap-[2px] shrink-0">
          {showMinimize && onMinimize && (
            <button
              type="button"
              onClick={onMinimize}
              title="Minimize"
              aria-label="Minimize window"
              className="win98-btn w-[16px] h-[14px]"
            >
              <MinimizeGlyph />
            </button>
          )}
          {showMaximize && onToggleMaximize && (
            <button
              type="button"
              onClick={onToggleMaximize}
              title={win.maximized ? 'Restore' : 'Maximize'}
              aria-label={win.maximized ? 'Restore window' : 'Maximize window'}
              className="win98-btn w-[16px] h-[14px]"
            >
              <MaximizeGlyph maximized={win.maximized} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Close"
            aria-label="Close window"
            className="win98-btn w-[16px] h-[14px] ml-[2px]"
          >
            <CloseGlyph />
          </button>
        </div>
      </div>

      {/* Window Client Area */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden mt-[2px]">{children}</div>

      {/* Bottom-right Win98 Resize Grip */}
      {resizable && !win.maximized && onResize && (
        <div
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          title="Drag to resize"
          className="absolute right-[3px] bottom-[3px] w-[14px] h-[14px] cursor-nwse-resize z-20 flex items-end justify-end"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="9" y="9" width="2" height="2" fill="#808080" />
            <rect x="8" y="8" width="1" height="1" fill="#ffffff" />
            <rect x="5" y="9" width="2" height="2" fill="#808080" />
            <rect x="4" y="8" width="1" height="1" fill="#ffffff" />
            <rect x="9" y="5" width="2" height="2" fill="#808080" />
            <rect x="8" y="4" width="1" height="1" fill="#ffffff" />
          </svg>
        </div>
      )}
    </div>
  );
};
