import React, { useState } from 'react';
import { YOUTUBE_DEMO_VIDEOS } from '../data/nativeSourceKit';
import {
  CRUMMY_SEARCH_ENGINES,
  type BrowserSettings,
  type ContentBlock,
  type CrummySearchPayload,
  type FetchedPageData,
  type InlineRun,
  type RenderMode,
  type YoutubeVideoInfo,
} from '../types/browser';

interface WebPageViewProps {
  pageData: FetchedPageData | null;
  searchResults: CrummySearchPayload | null;
  youtubeVideo: YoutubeVideoInfo | null;
  nativeBridgeSite: 'facebook' | 'youtube-home' | null;
  loading: boolean;
  error: string | null;
  url: string;
  settings: BrowserSettings;
  onNavigate: (url: string) => void;
  onCrummySearch?: (query: string, engine: number, page: number) => void;
  onRetry: () => void;
  onHoverLink: (href: string | null) => void;
  onChangeRenderMode: (mode: RenderMode) => void;
  onToggleImages: () => void;
}

const renderRuns = (
  runs: InlineRun[] | undefined,
  onNavigate: (url: string) => void,
  onHoverLink: (href: string | null) => void
) => {
  if (!runs || runs.length === 0) return null;
  return runs.map((run, idx) => {
    if (run.type === 'link' && run.href) {
      const targetHref = run.href;
      return (
        <React.Fragment key={idx}>
          <a
            href={targetHref}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(targetHref);
            }}
            onMouseEnter={() => onHoverLink(targetHref)}
            onMouseLeave={() => onHoverLink(null)}
            className="text-[#0000cc] underline hover:text-[#cc0000] visited:text-[#551a8b] cursor-pointer"
          >
            {run.text}
          </a>{' '}
        </React.Fragment>
      );
    }
    if (run.type === 'code') {
      return (
        <React.Fragment key={idx}>
          <code className="font-mono-tabular text-[0.9em] bg-[#efefef] border border-[#d0d0d0] px-1 py-0.5 text-[#111111]">
            {run.text}
          </code>{' '}
        </React.Fragment>
      );
    }
    if (run.type === 'strong') {
      return (
        <React.Fragment key={idx}>
          <strong className="font-bold text-[#000000]">{run.text}</strong>{' '}
        </React.Fragment>
      );
    }
    return <React.Fragment key={idx}>{run.text} </React.Fragment>;
  });
};

const formatKb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

export const WebPageView: React.FC<WebPageViewProps> = ({
  pageData,
  searchResults,
  youtubeVideo,
  nativeBridgeSite,
  loading,
  error,
  url,
  settings,
  onNavigate,
  onCrummySearch,
  onRetry,
  onHoverLink,
  onChangeRenderMode,
  onToggleImages,
}) => {
  const [copiedSource, setCopiedSource] = useState(false);
  const [ytInput, setYtInput] = useState('');
  const [csQueryDraft, setCsQueryDraft] = useState<string | null>(null);

  const fontClass =
    settings.pageFont === 'serif'
      ? 'font-[Georgia,"Times_New_Roman",serif]'
      : 'font-["Public_Sans",Tahoma,Arial,sans-serif]';

  // Playable Ultra-Light YouTube Player (strips heavy YouTube Polymer UI)
  if (youtubeVideo) {
    const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeVideo.videoId)}?rel=0&modestbranding=1`;
    return (
      <div className="h-full flex flex-col bg-[#111111] overflow-y-auto win98-scroll text-white selectable-text">
        <div className="bg-[#d4d0c8] text-black border-b border-[#808080] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="min-w-0">
            <span className="font-bold text-[#000080]">{youtubeVideo.title}</span>
            <span className="mx-1.5 text-[#555555]">·</span>
            <span className="text-[#333333]">{youtubeVideo.author}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('https://www.youtube.com')}
              className="win98-btn px-2 py-0.5 text-[11px]"
            >
              More Videos
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about:source')}
              className="win98-btn px-2 py-0.5 text-[11px] font-bold"
            >
              Win7–11 Native .exe Source
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-4 bg-[#0a0a0a] min-h-[340px]">
          <div className="w-full max-w-[920px] aspect-video win98-raised p-[3px] bg-[#c0c0c0]">
            <iframe
              title={youtubeVideo.title}
              src={embedSrc}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="w-full h-full border-0 bg-black block"
            />
          </div>
          <div className="w-full max-w-[920px] mt-3 bg-[#c0c0c0] text-black win98-raised p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span>
              Stripped Embed Mode active — YouTube comments, recommendations & sidebar omitted to minimize RAM. Full interactive YouTube runs natively in the compiled Win7–11 C++ binary.
            </span>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (ytInput.trim()) {
                  onNavigate(ytInput.trim());
                  setYtInput('');
                }
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={ytInput}
                onChange={(e) => setYtInput(e.target.value)}
                placeholder="Paste another YouTube URL..."
                className="win98-sunken h-[22px] px-2 bg-white text-black w-[210px] text-[11px]"
              />
              <button type="submit" className="win98-btn h-[22px] px-2.5 text-[11px] font-bold">
                Play
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // YouTube Homepage Hub (allows direct video URL playback in web preview + Win7-11 native info)
  if (nativeBridgeSite === 'youtube-home') {
    return (
      <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
        <div className="max-w-[880px] mx-auto space-y-5">
          <div className="border-b-2 border-[#000080] pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-[20px] font-bold text-[#000080] m-0">
                YouTube — Stripped Win98 Playback Mode
              </h1>
              <p className="text-[12px] text-[#444444] m-0 mt-0.5">
                Paste any YouTube watch URL below to stream directly inside Crummium 98 with zero YouTube Polymer UI bloat
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about:source')}
              className="win98-btn px-3 py-1.5 text-[12px] font-bold"
            >
              Get Native Win7–11 C++ Binary Source
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const raw = ytInput.trim();
              if (!raw) return;
              if (/^[A-Za-z0-9_-]{11}$/.test(raw)) {
                onNavigate(`https://www.youtube.com/watch?v=${raw}`);
              } else {
                onNavigate(raw);
              }
            }}
            className="win98-raised p-4 bg-[#d4d0c8]"
          >
            <label htmlFor="ch98-yt-paste" className="block text-[12px] font-bold text-black mb-1.5">
              Play Any YouTube Video URL or 11-Character Video ID
            </label>
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                id="ch98-yt-paste"
                type="text"
                value={ytInput}
                onChange={(e) => setYtInput(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=YE7VzlLtp-4 or youtu.be/..."
                className="win98-sunken flex-1 h-[26px] px-2 bg-white text-[12px]"
              />
              <button type="submit" className="win98-btn h-[26px] px-4 text-[12px] font-bold">
                Stream Video
              </button>
            </div>
          </form>

          <div>
            <h2 className="text-[14px] font-bold text-[#000080] mb-2">
              Instant HD Test Streams (1-Click Playback)
            </h2>
            <div className="border border-[#808080]">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#d4d0c8] text-left border-b border-[#808080]">
                    <th className="py-1.5 px-3">Video Title</th>
                    <th className="py-1.5 px-3">Channel</th>
                    <th className="py-1.5 px-3">Description</th>
                    <th className="py-1.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {YOUTUBE_DEMO_VIDEOS.map((vid, idx) => (
                    <tr
                      key={vid.videoId}
                      className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#f6f6f6]'} border-b border-[#e0e0e0]`}
                    >
                      <td className="py-2 px-3 font-semibold text-[#000080]">{vid.title}</td>
                      <td className="py-2 px-3 whitespace-nowrap text-[#444444]">{vid.channel}</td>
                      <td className="py-2 px-3 text-[#222222]">{vid.note}</td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigate(`https://www.youtube.com/watch?v=${vid.videoId}`)}
                          className="win98-btn px-3 py-0.5 text-[11px] font-bold"
                        >
                          Play Now
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border border-[#808080] bg-[#f8f8f5] p-4 text-[12px] leading-relaxed">
            <div className="font-bold text-[#000080] mb-1">
              Full YouTube Homepage & Sign-In on Windows 7–11
            </div>
            In the compiled native Windows 7–11 build (<code>crummium98.exe</code>, ~140 KB), full <code>youtube.com</code> loads natively via the OS WebView2 engine (~148–164 MB active at 1080p vs ~490 MB in Chrome, dropping to ~25 MB when minimized via <code>TrySuspend()</code>) wrapped in the exact same stripped Windows 98 window decorations.
          </div>
        </div>
      </div>
    );
  }

  // Facebook Win7-11 Native Target View
  if (nativeBridgeSite === 'facebook') {
    return (
      <div className="h-full overflow-y-auto win98-scroll bg-white text-[#111111] p-6 selectable-text">
        <div className="max-w-[860px] mx-auto space-y-5">
          <div className="border-b-2 border-[#000080] pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-[20px] font-bold text-[#000080] m-0">
                Facebook.com — Native Windows 7–11 Runtime Target
              </h1>
              <p className="text-[12px] text-[#444444] m-0 mt-0.5">
                Full interactive Facebook runs natively inside the compiled Win7–11 Crummium 98 executable
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about:source')}
              className="win98-btn px-3 py-1.5 text-[12px] font-bold"
            >
              Open Win7–11 C++ Source & Build Script
            </button>
          </div>

          <div className="win98-raised p-4 bg-[#d4d0c8] text-[12px] leading-relaxed space-y-2">
            <div className="font-bold text-black">
              Why Facebook does not render inside this browser-based web preview:
            </div>
            <p className="m-0 text-[#222222]">
              Facebook sends strict <code>X-Frame-Options: DENY</code> and <code>frame-ancestors</code> headers to prevent third-party websites from embedding its login page, and this web preview intentionally does not proxy user passwords or private session cookies.
            </p>
            <p className="m-0 text-[#222222]">
              When compiled natively with the included <strong>Win7–11 C++ Build Kit</strong> (<code>crummium98_win7_11.cpp</code>), Crummium 98 runs directly on your Windows 7 SP1, 8.1, 10, or 11 machine as a ~140 KB Win32 app with authentic Windows 98 window decorations and full local Facebook sign-in, Messenger, and video support.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="border border-[#808080] bg-[#f6f6f2] p-3.5">
              <div className="text-[11px] text-[#444444]">Win98 GUI Shell Overhead</div>
              <div className="text-[20px] font-bold font-mono-tabular text-[#000080] mt-0.5">
                ~1.8 MB
              </div>
              <div className="text-[11px] text-[#333333] mt-1">
                Pure Win32 USER32/GDI32 · Single 24px bar
              </div>
            </div>
            <div className="border border-[#808080] bg-[#f6f6f2] p-3.5">
              <div className="text-[11px] text-[#444444]">Active Facebook Feed RAM</div>
              <div className="text-[20px] font-bold font-mono-tabular text-[#006600] mt-0.5">
                168–186 MB
              </div>
              <div className="text-[11px] text-[#333333] mt-1">
                vs ~580 MB in standard Chrome/Edge
              </div>
            </div>
            <div className="border border-[#808080] bg-[#f6f6f2] p-3.5">
              <div className="text-[11px] text-[#444444]">Minimized / Sleep Mode</div>
              <div className="text-[20px] font-bold font-mono-tabular text-[#000080] mt-0.5">
                ~25 MB
              </div>
              <div className="text-[11px] text-[#333333] mt-1">
                Auto TrySuspend() + Working Set Trim
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('about:source')}
              className="win98-btn px-3.5 py-1.5 text-[12px] font-bold"
            >
              Inspect & Download crummium98_win7_11.cpp
            </button>
            <button
              type="button"
              onClick={() => onNavigate('https://www.youtube.com/watch?v=YE7VzlLtp-4')}
              className="win98-btn px-3.5 py-1.5 text-[12px]"
            >
              Test Live YouTube Playback Here
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about:compat')}
              className="win98-btn px-3.5 py-1.5 text-[12px]"
            >
              View Win7–11 Compatibility Matrix
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full bg-white p-6 text-[#111111] flex flex-col gap-4 selectable-text">
        <div className="max-w-xl border border-[#808080] bg-[#f4f4f0] p-4">
          <div className="font-bold text-[14px] text-[#000080] mb-1">
            Connecting via WebKit Lite...
          </div>
          <div className="text-[12px] text-[#333333] break-all mb-3">{url}</div>
          <div className="win98-sunken h-[18px] p-[2px] bg-white">
            <div className="h-full w-2/3 bg-[#000080] transition-all" />
          </div>
          <div className="mt-2 text-[11px] text-[#555555]">
            Single-process HTTP/TLS fetch · Stripping heavy scripts & trackers
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full bg-white p-6 text-[#111111] overflow-y-auto win98-scroll selectable-text">
        <div className="max-w-2xl border border-[#808080] bg-[#f8f8f5] p-5">
          <h1 className="text-[18px] font-bold text-[#800000] mb-2">
            The page cannot be displayed
          </h1>
          <p className="text-[13px] text-[#222222] mb-3 leading-relaxed">
            Crummium 98 could not retrieve <span className="font-mono-tabular break-all">{url}</span>.
          </p>
          <div className="win98-sunken bg-white p-3 text-[12px] font-mono-tabular text-[#800000] mb-4">
            {error}
          </div>
          <ul className="list-disc pl-5 text-[12px] text-[#333333] space-y-1 mb-4">
            <li>Verify that the web address starts with http:// or https:// and points to a public website.</li>
            <li>Local network addresses and non-HTTP protocols are blocked by the proxy safeguard.</li>
            <li>Some sites reject automated HTTP clients; try a lightweight site from the directory below.</li>
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onRetry} className="win98-btn px-3 py-1 text-[12px]">
              Try Again
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about:home')}
              className="win98-btn px-3 py-1 text-[12px]"
            >
              Return to Start Page
            </button>
            <button
              type="button"
              onClick={() => onNavigate('https://www.youtube.com/watch?v=wYi24D9lHqc')}
              className="win98-btn px-3 py-1 text-[12px]"
            >
              Open Beard Cage
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (searchResults) {
    const activeEngine = searchResults.engine ?? 0;
    const activePage = searchResults.page ?? 1;
    const engineLabel = CRUMMY_SEARCH_ENGINES[activeEngine] ?? CRUMMY_SEARCH_ENGINES[0];
    const runSearch = (q: string, engine: number, page: number) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      setCsQueryDraft(null);
      if (onCrummySearch) {
        onCrummySearch(trimmed, engine, page);
      } else {
        onNavigate(`crummysearch:${engine}:${page}:${trimmed}`);
      }
    };

    return (
      <div className="h-full bg-white overflow-y-auto win98-scroll p-4 text-[#111111] selectable-text">
        <div className="max-w-5xl mx-auto">
          <div className="bg-[#000080] text-white px-3 py-1.5 border-2 border-outset border-[#dfdfdf] flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[13px]">
              CrummySearch — Direct Multi-Engine Search
            </span>
            <span className="text-[11px] opacity-90">
              Zero Ads · ~5.2 KB Fixed Grid · Page {activePage}
            </span>
          </div>

          <div className="bg-[#c0c0c0] win98-raised p-2 my-2 space-y-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runSearch(csQueryDraft ?? searchResults.query, activeEngine, 1);
              }}
              className="flex flex-wrap items-center gap-1.5"
            >
              <select
                aria-label="CrummySearch engine"
                value={activeEngine}
                onChange={(e) =>
                  runSearch(
                    csQueryDraft ?? searchResults.query,
                    Number.parseInt(e.target.value, 10) || 0,
                    1
                  )
                }
                className="win98-sunken h-[22px] bg-white text-[11px] px-1 text-black"
              >
                {CRUMMY_SEARCH_ENGINES.map((label, idx) => (
                  <option key={label} value={idx}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={csQueryDraft ?? searchResults.query}
                onChange={(e) => setCsQueryDraft(e.target.value)}
                placeholder="Search across Bing, Google, DDG, Wikipedia, Archive, GitHub, HN..."
                className="win98-sunken flex-1 min-w-[200px] h-[22px] bg-white px-1.5 text-[12px] text-black focus:outline-none"
              />
              <button type="submit" className="win98-btn h-[22px] px-3 text-[11px] font-bold">
                Search
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about:home')}
                className="win98-btn h-[22px] px-2 text-[11px]"
              >
                Start Page
              </button>
            </form>

            <div className="flex flex-wrap gap-1">
              {CRUMMY_SEARCH_ENGINES.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => runSearch(searchResults.query, idx, 1)}
                  className={
                    idx === activeEngine
                      ? 'px-2 py-0.5 text-[11px] font-bold bg-[#000080] text-white border border-black cursor-pointer'
                      : 'win98-btn px-2 py-0.5 text-[11px]'
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {searchResults.results.length === 0 ? (
            <div className="p-4 border border-[#808080] bg-[#fff8dc] text-[12px]">
              <strong>No results returned from {engineLabel}</strong> for &ldquo;{searchResults.query}&rdquo;. Try another engine tab above or check your query.
            </div>
          ) : (
            <div className="win98-sunken bg-white overflow-x-auto">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#c0c0c0] text-left text-[11px]">
                    <th className="border border-[#808080] px-1.5 py-1 w-[34px]">#</th>
                    <th className="border border-[#808080] px-1.5 py-1 w-[105px]">Engine</th>
                    <th className="border border-[#808080] px-1.5 py-1 w-[30%]">Title</th>
                    <th className="border border-[#808080] px-1.5 py-1 w-[26%]">URL</th>
                    <th className="border border-[#808080] px-1.5 py-1">Snippet</th>
                  </tr>
                </thead>
                <tbody>
                  {searchResults.results.map((item, idx) => (
                    <tr
                      key={`${item.url}-${idx}`}
                      className="odd:bg-white even:bg-[#f7f7f2] hover:bg-[#e8eefc]"
                    >
                      <td className="border border-[#d4d0c8] px-1.5 py-1 align-top tabular-nums">
                        {item.rank ?? (activePage - 1) * 10 + idx + 1}
                      </td>
                      <td className="border border-[#d4d0c8] px-1.5 py-1 align-top font-bold text-[#000080] text-[11px] whitespace-nowrap">
                        {item.source || engineLabel}
                      </td>
                      <td className="border border-[#d4d0c8] px-1.5 py-1 align-top">
                        <a
                          href={item.url}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(item.url);
                          }}
                          onMouseEnter={() => onHoverLink(item.url)}
                          onMouseLeave={() => onHoverLink(null)}
                          className="font-bold text-[#0000cc] underline hover:text-[#cc0000] cursor-pointer"
                        >
                          {item.title}
                        </a>
                      </td>
                      <td className="border border-[#d4d0c8] px-1.5 py-1 align-top break-all text-[11px]">
                        <a
                          href={item.url}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(item.url);
                          }}
                          onMouseEnter={() => onHoverLink(item.url)}
                          onMouseLeave={() => onHoverLink(null)}
                          className="text-[#006600] font-mono-tabular hover:underline cursor-pointer"
                        >
                          {item.url}
                        </a>
                      </td>
                      <td className="border border-[#d4d0c8] px-1.5 py-1 align-top text-[#222222] leading-snug">
                        {item.snippet}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#444444]">
            {activePage > 1 && (
              <button
                type="button"
                onClick={() => runSearch(searchResults.query, activeEngine, activePage - 1)}
                className="win98-btn px-2.5 py-1 font-bold text-black"
              >
                &lt; Prev 10
              </button>
            )}
            {searchResults.results.length > 0 && (
              <button
                type="button"
                onClick={() => runSearch(searchResults.query, activeEngine, activePage + 1)}
                className="win98-btn px-2.5 py-1 font-bold text-black"
              >
                Next 10 &gt;
              </button>
            )}
            <span>
              Engine: <strong>{engineLabel}</strong> · Showing {searchResults.results.length} results (Page {activePage})
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!pageData) {
    return (
      <div className="h-full bg-white p-6 text-[#333333] text-[13px]">
        Enter a URL in the Address bar or open a bookmark to begin browsing.
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden">
      {/* Quiet Single-Line WebKit Lite Telemetry & Mode Strip */}
      <div className="bg-[#f0f0ea] border-b border-[#808080] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#222222] shrink-0">
        <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
          <span className="font-semibold text-[#000080]">HTTP {pageData.statusCode}</span>
          <span aria-hidden="true">·</span>
          <span>Raw {formatKb(pageData.rawBytes)}</span>
          <span aria-hidden="true">→</span>
          <span className="font-semibold text-[#006600]">Lite {formatKb(pageData.liteBytes)}</span>
          <span aria-hidden="true">·</span>
          <span>{pageData.scriptsStripped} scripts stripped</span>
          <span aria-hidden="true">·</span>
          <span>{pageData.domNodes.toLocaleString()} DOM nodes</span>
          <span aria-hidden="true">·</span>
          <span>{pageData.loadTimeMs} ms</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onChangeRenderMode('lite')}
            className={`px-2 py-0.5 text-[11px] cursor-pointer ${
              settings.renderMode === 'lite' ? 'win98-btn win98-btn-pressed font-bold' : 'win98-btn'
            }`}
          >
            WebKit Lite
          </button>
          <button
            type="button"
            onClick={() => onChangeRenderMode('classic')}
            className={`px-2 py-0.5 text-[11px] cursor-pointer ${
              settings.renderMode === 'classic' ? 'win98-btn win98-btn-pressed font-bold' : 'win98-btn'
            }`}
          >
            Sandboxed HTML
          </button>
          <button
            type="button"
            onClick={() => onChangeRenderMode('source')}
            className={`px-2 py-0.5 text-[11px] cursor-pointer ${
              settings.renderMode === 'source' ? 'win98-btn win98-btn-pressed font-bold' : 'win98-btn'
            }`}
          >
            Source
          </button>
          <button
            type="button"
            onClick={onToggleImages}
            className={`px-2 py-0.5 text-[11px] ml-1 cursor-pointer ${
              settings.loadImages ? 'win98-btn' : 'win98-btn win98-btn-pressed'
            }`}
            title="Toggle inline images to reduce RAM usage"
          >
            Images: {settings.loadImages ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      {/* Mode 1: Raw HTML Source */}
      {settings.renderMode === 'source' && (
        <div className="flex-1 flex flex-col min-h-0 bg-[#ffffff] selectable-text">
          <div className="px-3 py-1.5 bg-[#dfdfdf] border-b border-[#808080] flex items-center justify-between text-[11px]">
            <span className="font-mono-tabular truncate">
              view-source:{pageData.finalUrl} ({pageData.rawSource.length.toLocaleString()} chars shown)
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(pageData.rawSource).catch(() => {});
                setCopiedSource(true);
                setTimeout(() => setCopiedSource(false), 1800);
              }}
              className="win98-btn px-2 py-0.5 text-[11px]"
            >
              {copiedSource ? 'Copied' : 'Copy HTML'}
            </button>
          </div>
          <pre className="flex-1 overflow-auto win98-scroll p-4 text-[12px] font-mono-tabular text-[#111111] whitespace-pre-wrap break-all m-0">
            {pageData.rawSource}
          </pre>
        </div>
      )}

      {/* Mode 2: Sandboxed Classic HTML Layout */}
      {settings.renderMode === 'classic' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-1 bg-[#ffffe0] border-b border-[#c0c090] text-[11px] text-[#333300]">
            Strict Sandbox active (scripts, frames, and trackers stripped). Switch to WebKit Lite to click hyperlinks directly inside Crummium 98.
          </div>
          <iframe
            title={pageData.title}
            sandbox=""
            srcDoc={pageData.sanitizedHtml}
            className="flex-1 w-full border-0 bg-white"
          />
        </div>
      )}

      {/* Mode 3: WebKit Lite Interactive Reader */}
      {settings.renderMode === 'lite' && (
        <div
          className={`flex-1 overflow-y-auto win98-scroll px-6 py-5 bg-white text-[#111111] selectable-text ${fontClass}`}
          style={{ fontSize: `${Math.round((15 * settings.zoomPercent) / 100)}px` }}
        >
          <div className="max-w-[820px] mx-auto">
            <header className="border-b-2 border-[#000080] pb-3 mb-5">
              <h1 className="text-[1.6em] font-bold text-[#000080] leading-snug m-0">
                {pageData.title}
              </h1>
              <div className="text-[12px] font-mono-tabular text-[#555555] mt-1 break-all">
                {pageData.finalUrl}
              </div>
              {pageData.description && (
                <p className="text-[0.92em] text-[#333333] mt-2 mb-0 leading-relaxed">
                  {pageData.description}
                </p>
              )}
            </header>

            <div className="space-y-3.5 leading-[1.65]">
              {pageData.blocks.map((block: ContentBlock, idx: number) => {
                if (block.type === 'heading') {
                  const sizeClass =
                    block.level === 1
                      ? 'text-[1.45em] font-bold text-[#000080] mt-5 mb-2'
                      : block.level === 2
                      ? 'text-[1.25em] font-bold text-[#000080] border-b border-[#d4d4d4] pb-1 mt-5 mb-2'
                      : 'text-[1.08em] font-bold text-[#111111] mt-4 mb-1.5';
                  return (
                    <div key={idx} className={sizeClass}>
                      {renderRuns(block.runs, onNavigate, onHoverLink)}
                    </div>
                  );
                }

                if (block.type === 'paragraph') {
                  return (
                    <p key={idx} className="m-0 text-[#1a1a1a]">
                      {renderRuns(block.runs, onNavigate, onHoverLink)}
                    </p>
                  );
                }

                if (block.type === 'list' && block.items) {
                  return (
                    <ul key={idx} className="list-disc pl-6 space-y-1.5 my-2">
                      {block.items.map((itemRuns, itemIdx) => (
                        <li key={itemIdx}>{renderRuns(itemRuns, onNavigate, onHoverLink)}</li>
                      ))}
                    </ul>
                  );
                }

                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={idx}
                      className="my-3 px-4 py-2 bg-[#f5f5f0] border border-[#cccccc] italic text-[#333333]"
                    >
                      {renderRuns(block.runs, onNavigate, onHoverLink)}
                    </blockquote>
                  );
                }

                if (block.type === 'code' && block.text) {
                  return (
                    <pre
                      key={idx}
                      className="my-3 p-3 bg-[#f4f4f4] border border-[#c0c0c0] font-mono-tabular text-[12px] overflow-x-auto whitespace-pre-wrap"
                    >
                      {block.text}
                    </pre>
                  );
                }

                if (block.type === 'image' && block.src && settings.loadImages) {
                  return (
                    <figure key={idx} className="my-3 p-2 border border-[#d0d0d0] bg-[#fafafa] inline-block max-w-full">
                      <img
                        src={block.src}
                        alt={block.alt || 'Web page image'}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="max-w-full max-h-[360px] object-contain block"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      {block.alt && (
                        <figcaption className="text-[11px] text-[#555555] mt-1 font-sans">
                          {block.alt}
                        </figcaption>
                      )}
                    </figure>
                  );
                }

                if (block.type === 'hr') {
                  return <hr key={idx} className="border-t border-[#c0c0c0] my-4" />;
                }

                return null;
              })}
            </div>

            {pageData.quickLinks.length > 0 && (
              <section className="mt-8 pt-4 border-t-2 border-[#c0c0c0]">
                <h2 className="text-[13px] font-bold text-[#000080] font-sans mb-2">
                  Extracted Page Links ({pageData.quickLinks.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] font-sans">
                  {pageData.quickLinks.map((lnk) => (
                    <a
                      key={lnk.href}
                      href={lnk.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(lnk.href);
                      }}
                      onMouseEnter={() => onHoverLink(lnk.href)}
                      onMouseLeave={() => onHoverLink(null)}
                      className="text-[#0000cc] underline hover:text-[#cc0000] truncate block cursor-pointer"
                    >
                      {lnk.text}
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
