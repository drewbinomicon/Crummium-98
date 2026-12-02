import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const CrummyHuntIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Low-res 16x16 Win98 pixel-art icon: 2 defined ants approaching half-eaten cookie & crumbs from 2 angles */}
    <rect x="0" y="0" width="16" height="16" fill="#f4f0e0" />
    {/* Classic subtle Win98 pixel border */}
    <rect x="0" y="0" width="16" height="1" fill="#808080" />
    <rect x="0" y="0" width="1" height="16" fill="#808080" />
    <rect x="15" y="0" width="1" height="16" fill="#404040" />
    <rect x="0" y="15" width="16" height="1" fill="#404040" />

    {/* Half-eaten pixel chocolate-chip cookie on right with jagged bite */}
    <rect x="11" y="3" width="3" height="1" fill="#7a4518" />
    <rect x="10" y="4" width="4" height="2" fill="#d99a3e" />
    <rect x="11" y="6" width="3" height="4" fill="#d99a3e" />
    <rect x="10" y="10" width="4" height="2" fill="#d99a3e" />
    <rect x="11" y="12" width="3" height="1" fill="#7a4518" />
    <rect x="14" y="4" width="1" height="8" fill="#7a4518" />
    <rect x="10" y="6" width="1" height="4" fill="#7a4518" />
    {/* Chocolate chips */}
    <rect x="12" y="4" width="1" height="1" fill="#3d1e0a" />
    <rect x="13" y="7" width="1" height="1" fill="#3d1e0a" />
    <rect x="12" y="10" width="1" height="1" fill="#3d1e0a" />

    {/* Cookie crumbs in center */}
    <rect x="8" y="6" width="1" height="1" fill="#d99a3e" />
    <rect x="9" y="8" width="1" height="1" fill="#c9842c" />
    <rect x="7" y="8" width="1" height="1" fill="#7a4518" />
    <rect x="8" y="10" width="1" height="1" fill="#d99a3e" />

    {/* Ant #1 (upper-left angled down-right toward crumbs: abdomen + thorax + head + legs) */}
    <rect x="2" y="2" width="2" height="2" fill="#111111" />
    <rect x="4" y="4" width="1" height="1" fill="#111111" />
    <rect x="5" y="4" width="2" height="2" fill="#111111" />
    {/* Legs & antennae */}
    <rect x="4" y="2" width="1" height="1" fill="#111111" />
    <rect x="2" y="4" width="1" height="1" fill="#111111" />
    <rect x="4" y="6" width="1" height="1" fill="#111111" />
    <rect x="7" y="4" width="1" height="1" fill="#111111" />

    {/* Ant #2 (lower-left angled up-right toward crumbs: abdomen + thorax + head + legs) */}
    <rect x="2" y="12" width="2" height="2" fill="#111111" />
    <rect x="4" y="11" width="1" height="1" fill="#111111" />
    <rect x="5" y="10" width="2" height="2" fill="#111111" />
    {/* Legs & antennae */}
    <rect x="2" y="11" width="1" height="1" fill="#111111" />
    <rect x="4" y="9" width="1" height="1" fill="#111111" />
    <rect x="5" y="13" width="1" height="1" fill="#111111" />
    <rect x="7" y="11" width="1" height="1" fill="#111111" />
  </svg>
);

export const CrummiumIcon = CrummyHuntIcon;

export const Win98FlagIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="5" height="5" fill="#ff0000" />
    <rect x="8" y="2" width="5" height="5" fill="#008000" />
    <rect x="2" y="8" width="5" height="5" fill="#0000ff" />
    <rect x="8" y="8" width="5" height="5" fill="#ffff00" />
    <rect x="1" y="2" width="1" height="12" fill="#000000" />
    <rect x="7" y="2" width="1" height="11" fill="#000000" />
    <rect x="2" y="7" width="11" height="1" fill="#000000" />
  </svg>
);

export const BackIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="6" y="3" width="2" height="10" fill="#008000" />
    <rect x="4" y="5" width="2" height="6" fill="#008000" />
    <rect x="2" y="7" width="2" height="2" fill="#008000" />
    <rect x="8" y="6" width="6" height="4" fill="#008000" />
    <rect x="6" y="4" width="1" height="4" fill="#00ff00" />
    <rect x="4" y="6" width="2" height="2" fill="#00ff00" />
    <rect x="8" y="6" width="5" height="1" fill="#00ff00" />
  </svg>
);

export const ForwardIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="8" y="3" width="2" height="10" fill="#008000" />
    <rect x="10" y="5" width="2" height="6" fill="#008000" />
    <rect x="12" y="7" width="2" height="2" fill="#008000" />
    <rect x="2" y="6" width="6" height="4" fill="#008000" />
    <rect x="3" y="6" width="6" height="1" fill="#00ff00" />
    <rect x="9" y="4" width="1" height="4" fill="#00ff00" />
  </svg>
);

export const StopIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="4" y="2" width="8" height="12" fill="#c00000" />
    <rect x="2" y="4" width="12" height="8" fill="#c00000" />
    <rect x="4" y="3" width="8" height="1" fill="#ff4040" />
    <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
    <rect x="9" y="5" width="2" height="2" fill="#ffffff" />
    <rect x="7" y="7" width="2" height="2" fill="#ffffff" />
    <rect x="5" y="9" width="2" height="2" fill="#ffffff" />
    <rect x="9" y="9" width="2" height="2" fill="#ffffff" />
  </svg>
);

export const RefreshIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="4" y="2" width="8" height="2" fill="#000080" />
    <rect x="11" y="3" width="2" height="4" fill="#000080" />
    <rect x="9" y="5" width="5" height="2" fill="#000080" />
    <rect x="4" y="12" width="8" height="2" fill="#008000" />
    <rect x="3" y="9" width="2" height="4" fill="#008000" />
    <rect x="2" y="9" width="5" height="2" fill="#008000" />
  </svg>
);

export const HomeIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="7" y="2" width="2" height="2" fill="#800000" />
    <rect x="5" y="4" width="6" height="2" fill="#800000" />
    <rect x="3" y="6" width="10" height="2" fill="#800000" />
    <rect x="1" y="7" width="14" height="1" fill="#800000" />
    <rect x="3" y="8" width="10" height="6" fill="#ffffc0" />
    <rect x="3" y="8" width="1" height="6" fill="#808080" />
    <rect x="12" y="8" width="1" height="6" fill="#808080" />
    <rect x="3" y="13" width="10" height="1" fill="#808080" />
    <rect x="6" y="10" width="4" height="4" fill="#804000" />
  </svg>
);

export const FavoritesIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="2" y="3" width="5" height="2" fill="#c0a000" />
    <rect x="1" y="5" width="14" height="9" fill="#ffff00" />
    <rect x="1" y="5" width="14" height="1" fill="#808000" />
    <rect x="1" y="13" width="14" height="1" fill="#808000" />
    <rect x="1" y="5" width="1" height="9" fill="#808000" />
    <rect x="14" y="5" width="1" height="9" fill="#808000" />
    <rect x="7" y="7" width="2" height="5" fill="#ff0000" />
    <rect x="5" y="9" width="6" height="2" fill="#ff0000" />
  </svg>
);

export const HistoryIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="4" y="1" width="8" height="14" fill="#008080" />
    <rect x="2" y="3" width="12" height="10" fill="#008080" />
    <rect x="4" y="3" width="8" height="10" fill="#ffffff" />
    <rect x="3" y="4" width="10" height="8" fill="#ffffff" />
    <rect x="7" y="4" width="2" height="5" fill="#000000" />
    <rect x="8" y="8" width="4" height="2" fill="#000080" />
  </svg>
);

export const RamChipIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="1" y="4" width="14" height="8" fill="#008000" />
    <rect x="1" y="4" width="14" height="1" fill="#004000" />
    <rect x="1" y="11" width="14" height="1" fill="#004000" />
    <rect x="3" y="6" width="3" height="4" fill="#202020" />
    <rect x="7" y="6" width="3" height="4" fill="#202020" />
    <rect x="11" y="6" width="2" height="4" fill="#202020" />
    <rect x="2" y="12" width="1" height="2" fill="#e0b000" />
    <rect x="4" y="12" width="1" height="2" fill="#e0b000" />
    <rect x="6" y="12" width="1" height="2" fill="#e0b000" />
    <rect x="8" y="12" width="1" height="2" fill="#e0b000" />
    <rect x="10" y="12" width="1" height="2" fill="#e0b000" />
    <rect x="12" y="12" width="1" height="2" fill="#e0b000" />
  </svg>
);

export const SourceCodeIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="2" y="1" width="10" height="14" fill="#ffffff" />
    <rect x="2" y="1" width="10" height="1" fill="#000000" />
    <rect x="2" y="14" width="12" height="1" fill="#000000" />
    <rect x="2" y="1" width="1" height="14" fill="#000000" />
    <rect x="13" y="4" width="1" height="11" fill="#000000" />
    <rect x="11" y="2" width="2" height="3" fill="#c0c0c0" />
    <rect x="4" y="5" width="4" height="1" fill="#000080" />
    <rect x="4" y="7" width="7" height="1" fill="#008000" />
    <rect x="5" y="9" width="6" height="1" fill="#800000" />
    <rect x="4" y="11" width="5" height="1" fill="#000080" />
  </svg>
);

export const ComputerIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="2" y="2" width="12" height="9" fill="#c0c0c0" />
    <rect x="2" y="2" width="12" height="1" fill="#ffffff" />
    <rect x="2" y="10" width="12" height="1" fill="#404040" />
    <rect x="3" y="3" width="10" height="7" fill="#008080" />
    <rect x="4" y="4" width="4" height="2" fill="#00c0c0" />
    <rect x="6" y="11" width="4" height="2" fill="#808080" />
    <rect x="3" y="13" width="10" height="2" fill="#c0c0c0" />
    <rect x="3" y="14" width="10" height="1" fill="#404040" />
  </svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="6" y="1" width="4" height="14" fill="#808080" />
    <rect x="1" y="6" width="14" height="4" fill="#808080" />
    <rect x="3" y="3" width="10" height="10" fill="#c0c0c0" />
    <rect x="5" y="5" width="6" height="6" fill="#000080" />
    <rect x="6" y="6" width="4" height="4" fill="#ffffff" />
  </svg>
);

export const PageDocIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="3" y="1" width="9" height="14" fill="#ffffff" />
    <rect x="3" y="1" width="8" height="1" fill="#808080" />
    <rect x="3" y="14" width="10" height="1" fill="#000000" />
    <rect x="3" y="1" width="1" height="14" fill="#808080" />
    <rect x="12" y="3" width="1" height="12" fill="#000000" />
    <rect x="5" y="4" width="5" height="2" fill="#000080" />
    <rect x="5" y="7" width="6" height="1" fill="#808080" />
    <rect x="5" y="9" width="6" height="1" fill="#808080" />
    <rect x="5" y="11" width="4" height="1" fill="#808080" />
  </svg>
);

export const PadlockIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
    <rect x="5" y="2" width="6" height="2" fill="#808080" />
    <rect x="4" y="4" width="2" height="3" fill="#808080" />
    <rect x="10" y="4" width="2" height="3" fill="#808080" />
    <rect x="3" y="7" width="10" height="7" fill="#e0b000" />
    <rect x="3" y="7" width="10" height="1" fill="#ffff80" />
    <rect x="3" y="13" width="10" height="1" fill="#806000" />
    <rect x="7" y="9" width="2" height="3" fill="#000000" />
  </svg>
);

export const MinimizeGlyph: React.FC = () => (
  <svg width="9" height="9" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="1" y="6" width="6" height="2" fill="#000000" />
  </svg>
);

export const MaximizeGlyph: React.FC<{ maximized?: boolean }> = ({ maximized }) =>
  maximized ? (
    <svg width="9" height="9" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="6" height="2" fill="#000000" />
      <rect x="7" y="2" width="1" height="4" fill="#000000" />
      <rect x="0" y="3" width="6" height="2" fill="#000000" />
      <rect x="0" y="5" width="1" height="3" fill="#000000" />
      <rect x="5" y="5" width="1" height="3" fill="#000000" />
      <rect x="0" y="8" width="6" height="1" fill="#000000" />
    </svg>
  ) : (
    <svg width="9" height="9" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="9" height="2" fill="#000000" />
      <rect x="0" y="2" width="1" height="6" fill="#000000" />
      <rect x="8" y="2" width="1" height="6" fill="#000000" />
      <rect x="0" y="8" width="9" height="1" fill="#000000" />
    </svg>
  );

export const CloseGlyph: React.FC = () => (
  <svg width="9" height="9" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
    <path
      d="M1 1h2v1h1v1h1V2h1V1h2v1H7v1H6v1H5v1h1v1h1v1h1v1H6V7H5V6H4v1H3v1H1V7h1V6h1V5h1V4H3V3H2V2H1V1z"
      fill="#000000"
    />
  </svg>
);
