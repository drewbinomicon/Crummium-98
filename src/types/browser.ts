export type RenderMode = 'lite' | 'classic' | 'source';

export type TargetOsProfile =
  | 'win98se'
  | 'win2000'
  | 'winxp'
  | 'win7'
  | 'win81'
  | 'win10'
  | 'win11';

export type BrowserEdition = 'win7-11' | 'win98-11';

export type ColorSchemeId = 'win98-standard' | 'win2000-slate' | 'rainy-day' | 'high-contrast';

export interface YoutubeVideoInfo {
  videoId: string;
  title: string;
  author: string;
  originalUrl: string;
}

export interface InlineRun {
  type: 'text' | 'link' | 'code' | 'strong';
  text: string;
  href?: string;
}

export interface ContentBlock {
  type: 'heading' | 'paragraph' | 'list' | 'quote' | 'code' | 'image' | 'hr';
  level?: number;
  runs?: InlineRun[];
  items?: InlineRun[][];
  text?: string;
  src?: string;
  alt?: string;
}

export interface PageLink {
  text: string;
  href: string;
}

export interface FetchedPageData {
  url: string;
  finalUrl: string;
  title: string;
  description: string;
  statusCode: number;
  contentType: string;
  fetchedAt: string;
  loadTimeMs: number;
  rawBytes: number;
  liteBytes: number;
  scriptsStripped: number;
  trackersBlocked: number;
  domNodes: number;
  estimatedRamMb: number;
  blocks: ContentBlock[];
  quickLinks: PageLink[];
  sanitizedHtml: string;
  rawSource: string;
}

export const CRUMMY_SEARCH_ENGINES = [
  'All Engines (Meta)',
  'Bing',
  'Google (News & Web)',
  'DuckDuckGo',
  'Wikipedia',
  'Internet Archive',
  'GitHub Repositories',
  'Hacker News',
] as const;

export interface SearchResultItem {
  rank?: number;
  source?: string;
  title: string;
  snippet: string;
  wordcount?: number;
  timestamp?: string;
  url: string;
}

export interface CrummySearchPayload {
  query: string;
  engine: number;
  page: number;
  results: SearchResultItem[];
}

export interface BrowserTab {
  id: string;
  url: string;
  title: string;
  loading: boolean;
  error: string | null;
  pageData: FetchedPageData | null;
  searchResults: CrummySearchPayload | null;
  youtubeVideo: YoutubeVideoInfo | null;
  nativeBridgeSite: 'facebook' | 'youtube-home' | null;
  history: string[];
  historyIndex: number;
  ramMb: number;
  discarded: boolean;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  folder: string;
}

export interface HistoryRecord {
  id: string;
  title: string;
  url: string;
  visitedAt: string;
}

export interface BrowserSettings {
  edition: BrowserEdition;
  minimalGui: boolean;
  homePage: string;
  renderMode: RenderMode;
  loadImages: boolean;
  blockScriptsAndTrackers: boolean;
  disableJsJit: boolean;
  singleProcessWebKit: boolean;
  gpuAcceleration: boolean;
  maxCacheMb: number;
  pageFont: 'serif' | 'sans';
  zoomPercent: number;
  showFavoritesBar: boolean;
  targetOs: TargetOsProfile;
  colorScheme: ColorSchemeId;
}

export interface WindowState {
  id: 'browser' | 'ram-monitor' | 'options' | 'about' | 'source-explorer';
  title: string;
  open: boolean;
  minimized: boolean;
  maximized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
}
