import dns from 'node:dns/promises';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import express, { type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_RESPONSE_BYTES = 1_500_000;
const FETCH_TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 4;

interface InlineRun {
  type: 'text' | 'link' | 'code' | 'strong';
  text: string;
  href?: string;
}

interface ContentBlock {
  type: 'heading' | 'paragraph' | 'list' | 'quote' | 'code' | 'image' | 'hr';
  level?: number;
  runs?: InlineRun[];
  items?: InlineRun[][];
  text?: string;
  src?: string;
  alt?: string;
}

interface PageLink {
  text: string;
  href: string;
}

interface BrowsePayload {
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

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) {
    return isPrivateIpv4(ip);
  }
  if (ipVersion === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // fc00::/7 ULA
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // fe80::/10 link-local
    }
    if (lower.startsWith('ff')) return true; // multicast
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      if (net.isIP(mapped) === 4) {
        return isPrivateIpv4(mapped);
      }
      return true;
    }
    return false;
  }
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/\.$/, '');
  if (
    lower === 'localhost' ||
    lower === 'metadata.google.internal' ||
    lower === 'metadata' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.arpa')
  ) {
    return true;
  }
  return false;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format. Include http:// or https://.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are permitted.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not permitted.');
  }

  const hostname = parsed.hostname;
  if (!hostname || isBlockedHostname(hostname)) {
    throw new Error('Access to local or internal hostnames is blocked.');
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Access to private or reserved IP ranges is blocked.');
    }
    return parsed;
  }

  let addresses: Array<{ address: string; family: number }>;
  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error(`Could not resolve hostname "${hostname}".`);
  }

  if (!addresses.length) {
    throw new Error(`No DNS records found for "${hostname}".`);
  }

  for (const record of addresses) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Destination resolves to a private or restricted network address.');
    }
  }

  return parsed;
}

async function fetchPublicResource(
  initialUrl: string
): Promise<{ finalUrl: string; status: number; contentType: string; bodyText: string; rawBytes: number }> {
  let currentUrl = (await validatePublicUrl(initialUrl)).toString();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows; U; Windows NT 5.1; en-US) AppleWebKit/534.57.2 (KHTML, like Gecko) Crummium/98.1 Safari/534.57.2',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5',
          'Accept-Language': 'en-US,en;q=0.8',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error(`Redirect (${response.status}) missing Location header.`);
        }
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = (await validatePublicUrl(nextUrl)).toString();
        continue;
      }

      const contentType = response.headers.get('content-type') || 'text/html; charset=utf-8';
      const reader = response.body?.getReader();
      if (!reader) {
        return {
          finalUrl: currentUrl,
          status: response.status,
          contentType,
          bodyText: '',
          rawBytes: 0,
        };
      }

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          if (totalBytes + value.byteLength > MAX_RESPONSE_BYTES) {
            const allowed = MAX_RESPONSE_BYTES - totalBytes;
            if (allowed > 0) {
              chunks.push(value.subarray(0, allowed));
              totalBytes += allowed;
            }
            await reader.cancel();
            break;
          }
          chunks.push(value);
          totalBytes += value.byteLength;
        }
      }

      const combined = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }

      const bodyText = new TextDecoder('utf-8', { fatal: false }).decode(combined);
      return {
        finalUrl: currentUrl,
        status: response.status,
        contentType,
        bodyText,
        rawBytes: totalBytes,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Request timed out after 8 seconds.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many HTTP redirects.');
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&copy;/gi, '©')
    .replace(/&reg;/gi, '®')
    .replace(/&bull;/gi, '•')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    });
}

function resolveSafeHref(rawHref: string, baseUrl: string): string | null {
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:')) {
    return null;
  }
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

function stripTagsToText(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function parseInlineRuns(fragment: string, baseUrl: string): InlineRun[] {
  const runs: InlineRun[] = [];
  const tokenRegex = /<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>|<code\b[^>]*>([\s\S]*?)<\/code>|<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(fragment)) !== null) {
    if (match.index > lastIndex) {
      const before = stripTagsToText(fragment.slice(lastIndex, match.index));
      if (before) {
        runs.push({ type: 'text', text: before });
      }
    }

    if (match[4] !== undefined) {
      const rawHref = match[1] ?? match[2] ?? match[3] ?? '';
      const safeHref = resolveSafeHref(rawHref, baseUrl);
      const label = stripTagsToText(match[4]);
      if (label) {
        if (safeHref) {
          runs.push({ type: 'link', text: label, href: safeHref });
        } else {
          runs.push({ type: 'text', text: label });
        }
      }
    } else if (match[5] !== undefined) {
      const codeText = stripTagsToText(match[5]);
      if (codeText) runs.push({ type: 'code', text: codeText });
    } else if (match[6] !== undefined) {
      const strongText = stripTagsToText(match[6]);
      if (strongText) runs.push({ type: 'strong', text: strongText });
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < fragment.length) {
    const tail = stripTagsToText(fragment.slice(lastIndex));
    if (tail) runs.push({ type: 'text', text: tail });
  }

  return runs;
}

function sanitizeForSandboxFrame(rawHtml: string, baseUrl: string, stripImages: boolean): {
  sanitizedHtml: string;
  scriptsStripped: number;
  trackersBlocked: number;
} {
  let scriptsStripped = 0;
  let trackersBlocked = 0;

  let html = rawHtml;

  // Count and strip scripts, iframes, objects, embeds, applets, base, meta refresh
  html = html.replace(/<script\b[\s\S]*?<\/script>/gi, (m) => {
    scriptsStripped++;
    if (/analytics|gtag|doubleclick|facebook|pixel|tracker|adservice|googlesyndication/i.test(m)) {
      trackersBlocked++;
    }
    return '';
  });
  html = html.replace(/<noscript\b[\s\S]*?<\/noscript>/gi, '');
  html = html.replace(/<(?:iframe|frame|frameset|object|embed|applet|base)\b[\s\S]*?(?:<\/(?:iframe|frame|frameset|object|embed|applet)>|\/>|>)/gi, () => {
    trackersBlocked++;
    return '';
  });
  html = html.replace(/<style\b[\s\S]*?<\/style>/gi, '');
  html = html.replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*>/gi, '');
  html = html.replace(/<link\b[^>]*rel\s*=\s*["']?(?:preload|prefetch|dns-prefetch|modulepreload|stylesheet)["']?[^>]*>/gi, '');

  // Strip event handlers (on*) and unsafe URI schemes (quoted or unquoted)
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/\b(href|src|action)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi, (_m, attr, dq, sq, uq) => {
    const rawVal = dq ?? sq ?? uq ?? '';
    const safe = resolveSafeHref(rawVal, baseUrl);
    if (!safe) {
      return `${attr}="#"`;
    }
    if (attr.toLowerCase() === 'src' && /pixel|beacon|doubleclick|analytics|1x1/i.test(safe)) {
      trackersBlocked++;
      return 'src=""';
    }
    return `${attr}="${safe.replace(/"/g, '&quot;')}"`;
  });

  if (stripImages) {
    html = html.replace(/<img\b[^>]*>/gi, '');
  }

  // Extract body inner content if present
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const bodyContent = bodyMatch ? bodyMatch[1] : html;

  const csp =
    "default-src 'none'; img-src https: http:; style-src 'unsafe-inline'; font-src 'none'; script-src 'none'; form-action 'none';";

  const wrapped = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="${csp}" />
<style>
  body {
    font-family: "Times New Roman", Georgia, serif;
    font-size: 15px;
    line-height: 1.55;
    color: #111111;
    background: #ffffff;
    margin: 18px 24px;
    max-width: 880px;
  }
  a { color: #0000ee; text-decoration: underline; }
  a:visited { color: #551a8b; }
  img { max-width: 100%; height: auto; border: 1px solid #cccccc; }
  pre, code { font-family: "Courier New", monospace; font-size: 13px; background: #f2f2f2; padding: 1px 4px; }
  pre { padding: 10px; overflow-x: auto; border: 1px solid #c0c0c0; }
  table { border-collapse: collapse; margin: 12px 0; max-width: 100%; }
  th, td { border: 1px solid #808080; padding: 4px 8px; text-align: left; }
  th { background: #dfdfdf; }
  h1, h2, h3 { font-family: Tahoma, Arial, sans-serif; color: #000080; margin-top: 1.2em; }
  nav, footer, aside { font-size: 13px; color: #444444; }
</style>
</head>
<body>${bodyContent}</body>
</html>`;

  return { sanitizedHtml: wrapped, scriptsStripped, trackersBlocked };
}

function parseLightweightDocument(
  rawHtml: string,
  finalUrl: string,
  contentType: string
): {
  title: string;
  description: string;
  domNodes: number;
  blocks: ContentBlock[];
  quickLinks: PageLink[];
} {
  if (contentType.toLowerCase().includes('text/plain')) {
    const lines = rawHtml.slice(0, 40_000);
    return {
      title: finalUrl,
      description: 'Plain text document',
      domNodes: 2,
      blocks: [{ type: 'code', text: lines }],
      quickLinks: [],
    };
  }

  const domNodes = (rawHtml.match(/<[a-z][a-z0-9-]*\b/gi) || []).length;

  const titleMatch = rawHtml.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTagsToText(titleMatch[1]) || finalUrl : finalUrl;

  const descMatch =
    rawHtml.match(/<meta\b[^>]*name\s*=\s*["']description["'][^>]*content\s*=\s*["']([^"']*)["'][^>]*>/i) ||
    rawHtml.match(/<meta\b[^>]*content\s*=\s*["']([^"']*)["'][^>]*name\s*=\s*["']description["'][^>]*>/i);
  const description = descMatch ? decodeHtmlEntities(descMatch[1]).trim() : '';

  // Remove non-content tags before extracting readable blocks
  const cleaned = rawHtml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1>/gi, '');

  const bodyMatch = cleaned.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const bodyHtml = bodyMatch ? bodyMatch[1] : cleaned;

  // Collect quick navigation links from the page
  const quickLinks: PageLink[] = [];
  const seenHrefs = new Set<string>();
  const linkRegex = /<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>/gi;
  let linkMatch: RegExpExecArray | null;
  while ((linkMatch = linkRegex.exec(bodyHtml)) !== null && quickLinks.length < 30) {
    const rawHref = linkMatch[1] ?? linkMatch[2] ?? linkMatch[3] ?? '';
    const safeHref = resolveSafeHref(rawHref, finalUrl);
    const label = stripTagsToText(linkMatch[4]);
    if (safeHref && label.length >= 2 && label.length <= 90 && !seenHrefs.has(safeHref)) {
      seenHrefs.add(safeHref);
      quickLinks.push({ text: label, href: safeHref });
    }
  }

  // Extract structured content blocks
  const blocks: ContentBlock[] = [];
  const blockRegex =
    /<(h[1-4])\b[^>]*>([\s\S]*?)<\/\1>|<p\b[^>]*>([\s\S]*?)<\/p>|<(?:ul|ol)\b[^>]*>([\s\S]*?)<\/(?:ul|ol)>|<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>|<pre\b[^>]*>([\s\S]*?)<\/pre>|<img\b[^>]*>|<hr\b[^>]*>/gi;

  let m: RegExpExecArray | null;
  while ((m = blockRegex.exec(bodyHtml)) !== null && blocks.length < 120) {
    const full = m[0];
    if (m[1]) {
      const level = Number(m[1].slice(1));
      const runs = parseInlineRuns(m[2], finalUrl);
      if (runs.length > 0) {
        blocks.push({ type: 'heading', level, runs });
      }
    } else if (m[3] !== undefined) {
      const runs = parseInlineRuns(m[3], finalUrl);
      const joined = runs.map((r) => r.text).join(' ').trim();
      if (joined.length > 0) {
        blocks.push({ type: 'paragraph', runs });
      }
    } else if (m[4] !== undefined) {
      const items: InlineRun[][] = [];
      const liRegex = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      while ((liMatch = liRegex.exec(m[4])) !== null && items.length < 35) {
        const runs = parseInlineRuns(liMatch[1], finalUrl);
        if (runs.length > 0) items.push(runs);
      }
      if (items.length > 0) {
        blocks.push({ type: 'list', items });
      }
    } else if (m[5] !== undefined) {
      const runs = parseInlineRuns(m[5], finalUrl);
      if (runs.length > 0) {
        blocks.push({ type: 'quote', runs });
      }
    } else if (m[6] !== undefined) {
      const text = decodeHtmlEntities(m[6].replace(/<[^>]+>/g, '')).trim();
      if (text) {
        blocks.push({ type: 'code', text: text.slice(0, 4000) });
      }
    } else if (full.toLowerCase().startsWith('<img')) {
      const srcMatch = full.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const altMatch = full.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const rawSrc = srcMatch ? srcMatch[1] ?? srcMatch[2] ?? '' : '';
      const safeSrc = resolveSafeHref(rawSrc, finalUrl);
      const alt = altMatch ? decodeHtmlEntities(altMatch[1] ?? altMatch[2] ?? '').trim() : '';
      if (safeSrc && !/pixel|1x1|doubleclick|spacer|blank\.gif/i.test(safeSrc)) {
        blocks.push({ type: 'image', src: safeSrc, alt: alt || 'Page image' });
      }
    } else if (full.toLowerCase().startsWith('<hr')) {
      blocks.push({ type: 'hr' });
    }
  }

  // Fallback for table-based or div-heavy retro pages (e.g., Hacker News, 68k.news)
  if (blocks.length < 3) {
    const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch: RegExpExecArray | null;
    while ((trMatch = trRegex.exec(bodyHtml)) !== null && blocks.length < 60) {
      const runs = parseInlineRuns(trMatch[1], finalUrl);
      const joined = runs.map((r) => r.text).join(' ').trim();
      if (joined.length >= 12) {
        blocks.push({ type: 'paragraph', runs });
      }
    }
  }

  if (blocks.length === 0) {
    const plain = stripTagsToText(bodyHtml).slice(0, 6000);
    if (plain) {
      blocks.push({ type: 'paragraph', runs: [{ type: 'text', text: plain }] });
    }
  }

  return { title, description, domNodes, blocks, quickLinks };
}

interface ZipEntryInput {
  name: string;
  data: Buffer;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBuffer(entries: ZipEntryInput[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((Math.floor(now.getSeconds() / 2)) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const rawData = entry.data;
    const crc = computeCrc32(rawData);

    const isAlreadyCompressed = /\.(jpg|jpeg|png|webp|zip|gz)$/i.test(entry.name);
    let method = 0;
    let payload = rawData;
    if (!isAlreadyCompressed && rawData.length > 64) {
      const deflated = zlib.deflateRawSync(rawData, { level: 6 });
      if (deflated.length < rawData.length) {
        method = 8;
        payload = deflated;
      }
    }

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // General purpose flag: UTF-8 filename
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field length

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 filename flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // Extra length
    centralHeader.writeUInt16LE(0, 32); // Comment length
    centralHeader.writeUInt16LE(0, 34); // Disk start
    centralHeader.writeUInt16LE(0, 36); // Internal attrs
    centralHeader.writeUInt32LE(0, 38); // External attrs
    centralHeader.writeUInt32LE(offset, 42); // Local header offset

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // End of central directory signature
  eocd.writeUInt16LE(0, 4); // Disk number
  eocd.writeUInt16LE(0, 6); // Central dir start disk
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20); // Comment length

  return Buffer.concat([...localParts, centralDir, eocd]);
}

async function collectDirFilesForZip(
  absDir: string,
  zipPrefix: string,
  out: ZipEntryInput[]
): Promise<void> {
  const dirEntries = await fs.readdir(absDir, { withFileTypes: true });
  for (const dirent of dirEntries) {
    if (
      dirent.name === 'node_modules' ||
      dirent.name === 'dist' ||
      dirent.name === '.git' ||
      dirent.name === 'crummium_ants_crumbs_1796181088735.jpg'
    ) {
      continue;
    }
    const fullPath = path.join(absDir, dirent.name);
    const zipPath = zipPrefix ? `${zipPrefix}/${dirent.name}` : dirent.name;
    if (dirent.isDirectory()) {
      await collectDirFilesForZip(fullPath, zipPath, out);
    } else if (dirent.isFile()) {
      let data = await fs.readFile(fullPath);
      const lowerName = dirent.name.toLowerCase();
      if (lowerName.endsWith('.bat') || lowerName.endsWith('.ps1')) {
        data = Buffer.from(data.toString('utf8').replace(/\r?\n/g, '\r\n'), 'utf8');
      }
      out.push({ name: zipPath, data });
    }
  }
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', engine: 'Crummium-98-Win7-11' });
  });

  app.get('/api/download-icon-bmp', async (_req: Request, res: Response) => {
    try {
      const bmpPath = path.join(__dirname, 'win7_11', 'crummium98_icon.bmp');
      const buf = await fs.readFile(bmpPath);
      res.setHeader('Content-Type', 'image/bmp');
      res.setHeader('Content-Disposition', 'attachment; filename="crummium98_icon.bmp"');
      res.setHeader('Content-Length', String(buf.length));
      res.send(buf);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load crummium98_icon.bmp.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/download-build-script', async (req: Request, res: Response) => {
    const rawType = typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : 'ps1';
    const isBat = rawType === 'bat';
    try {
      if (isBat) {
        const scriptPath = path.join(__dirname, 'win7_11', 'build_win7_11.bat');
        const rawText = await fs.readFile(scriptPath, 'utf8');
        const crlfBuf = Buffer.from(rawText.replace(/\r?\n/g, '\r\n'), 'utf8');
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="build_win7_11.bat"');
        res.setHeader('Content-Length', String(crlfBuf.length));
        res.send(crlfBuf);
        return;
      }

      // Build a 100% self-contained single-file PowerShell script that embeds all win7_11 sources,
      // icons, .rc files, LICENSE, and build_win7_11.bat so it compiles directly from ANY folder!
      const payloadEntries: ZipEntryInput[] = [];
      await collectDirFilesForZip(path.join(__dirname, 'win7_11'), '', payloadEntries);
      const payloadZip = createZipBuffer(payloadEntries);
      const payloadB64 = payloadZip.toString('base64');
      const wrappedB64 = payloadB64.replace(/.{1,120}/g, '$&\r\n').trimEnd();

      const selfContainedPs1 = [
        '<#',
        '.SYNOPSIS',
        '    Crummium 98: Self-Contained Visual Studio Community Builder (.PS1)',
        '    License: GNU GPL v3.0 (GPL-3.0-or-later)',
        '    Copyright (C) 2026 Andrew D. Harris <andrew2325@gmail.com> with the help of Gemini!',
        '',
        '.DESCRIPTION',
        '    Run this single .ps1 file from ANY folder (including Downloads):',
        '      powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\\Crummium98_Build.ps1',
        '    It unpacks all Crummium 98 C++ sources, icons, LICENSE, and build_win7_11.bat into',
        '    .\\Crummium98_Build\\, loads Visual Studio Community (vcvars64.bat), downloads the',
        '    WebView2 SDK if missing, and compiles crummium98.exe + Crummium98Setup.exe.',
        '#>',
        '[CmdletBinding()]',
        'param(',
        '    [switch]$NoPause,',
        '    [string]$OutDir = ""',
        ')',
        '',
        '$ErrorActionPreference = "Stop"',
        '$baseDir = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }',
        '$targetDir = if ($OutDir) { $OutDir } else { Join-Path $baseDir "Crummium98_Build" }',
        '',
        'Write-Host "=================================================================" -ForegroundColor Cyan',
        'Write-Host "  Crummium 98: Self-Contained Visual Studio Community Builder    " -ForegroundColor Cyan',
        'Write-Host "=================================================================" -ForegroundColor Cyan',
        'Write-Host ""',
        '',
        '$EmbeddedZipBase64 = @\'',
        wrappedB64,
        '\'@',
        '',
        'try {',
        '    Write-Host "[0/4] Unpacking Crummium 98 C++ sources, icons & build_win7_11.bat to: $targetDir" -ForegroundColor Yellow',
        '    if (-not (Test-Path -LiteralPath $targetDir)) {',
        '        New-Item -ItemType Directory -Path $targetDir -Force | Out-Null',
        '    }',
        '    $cleanB64 = $EmbeddedZipBase64 -replace "\\s+", ""',
        '    $zipBytes = [System.Convert]::FromBase64String($cleanB64)',
        '    $tmpZip = Join-Path ([System.IO.Path]::GetTempPath()) ("crummium98_src_" + [Guid]::NewGuid().ToString("N") + ".zip")',
        '    try {',
        '        [System.IO.File]::WriteAllBytes($tmpZip, $zipBytes)',
        '        if (Get-Command Expand-Archive -ErrorAction SilentlyContinue) {',
        '            Expand-Archive -LiteralPath $tmpZip -DestinationPath $targetDir -Force',
        '        } else {',
        '            Add-Type -AssemblyName System.IO.Compression.FileSystem',
        '            $archive = [System.IO.Compression.ZipFile]::OpenRead($tmpZip)',
        '            try {',
        '                foreach ($entry in $archive.Entries) {',
        '                    $destFile = Join-Path $targetDir $entry.FullName',
        '                    $destParent = Split-Path -Parent $destFile',
        '                    if ($destParent -and -not (Test-Path -LiteralPath $destParent)) {',
        '                        New-Item -ItemType Directory -Path $destParent -Force | Out-Null',
        '                    }',
        '                    if (-not $entry.FullName.EndsWith("/")) {',
        '                        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destFile, $true)',
        '                    }',
        '                }',
        '            } finally {',
        '                $archive.Dispose()',
        '            }',
        '        }',
        '    } finally {',
        '        Remove-Item -LiteralPath $tmpZip -Force -ErrorAction SilentlyContinue',
        '    }',
        '',
        '    # Reuse an existing webview2 folder next to this script if present',
        '    $siblingWv2 = Join-Path $baseDir "webview2"',
        '    $targetWv2  = Join-Path $targetDir "webview2"',
        '    if ((Test-Path -LiteralPath (Join-Path $siblingWv2 "build\\native\\include\\WebView2.h")) -and (-not (Test-Path -LiteralPath (Join-Path $targetWv2 "build\\native\\include\\WebView2.h")))) {',
        '        Write-Host "[SDK] Reusing existing WebView2 SDK from $siblingWv2" -ForegroundColor Gray',
        '    }',
        '',
        '    $innerBuildPs1 = Join-Path $targetDir "build_win7_11.ps1"',
        '    if (-not (Test-Path -LiteralPath $innerBuildPs1)) {',
        '        throw "Extraction succeeded, but build_win7_11.ps1 was missing inside $targetDir."',
        '    }',
        '',
        '    if ($NoPause) {',
        '        & $innerBuildPs1 -NoPause',
        '    } else {',
        '        & $innerBuildPs1 -NoPause',
        '        if ($LASTEXITCODE -eq 0) {',
        '            Write-Host ""',
        '            Write-Host "All source files + build_win7_11.bat are saved in: $targetDir" -ForegroundColor Cyan',
        '            Read-Host "Press Enter to exit"',
        '        }',
        '    }',
        '    exit $LASTEXITCODE',
        '}',
        'catch {',
        '    Write-Host ""',
        '    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red',
        '    if (-not $NoPause) {',
        '        Write-Host ""',
        '        Read-Host "Press Enter to exit"',
        '    }',
        '    exit 1',
        '}',
        '',
      ].join('\r\n');

      const crlfBuf = Buffer.from(selfContainedPs1, 'utf8');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="Crummium98_Build.ps1"');
      res.setHeader('Content-Length', String(crlfBuf.length));
      res.send(crlfBuf);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate build script.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/download-bundle', async (req: Request, res: Response) => {
    const rawKit = typeof req.query.kit === 'string' ? req.query.kit.trim().toLowerCase() : 'full';
    const kit: 'full' | 'win7-11' | 'legacy98' | 'ps1-bat' =
      rawKit === 'win7-11' || rawKit === 'legacy98' || rawKit === 'ps1-bat' ? rawKit : 'full';

    try {
      const entries: ZipEntryInput[] = [];
      const rootFolder = 'Crummium98';

      if (kit === 'ps1-bat') {
        await collectDirFilesForZip(
          path.join(__dirname, 'win7_11'),
          rootFolder,
          entries
        );
      } else if (kit === 'full' || kit === 'win7-11') {
        await collectDirFilesForZip(
          path.join(__dirname, 'win7_11'),
          `${rootFolder}/win7_11`,
          entries
        );
        for (const rootLauncher of ['build_win7_11.bat', 'build_win7_11.ps1']) {
          try {
            const launcherText = await fs.readFile(path.join(__dirname, rootLauncher), 'utf8');
            entries.push({
              name: `${rootFolder}/${rootLauncher}`,
              data: Buffer.from(launcherText.replace(/\r?\n/g, '\r\n'), 'utf8'),
            });
          } catch {
            // Optional root launcher
          }
        }
      }

      if (kit === 'full' || kit === 'legacy98') {
        await collectDirFilesForZip(
          path.join(__dirname, 'legacy_win98'),
          `${rootFolder}/legacy_win98`,
          entries
        );
      }

      // Include root README.md, LICENSE, and pixel-art graphic (without duplicating existing entries)
      for (const topFile of ['README.md', 'LICENSE']) {
        const entryName = `${rootFolder}/${topFile}`;
        if (entries.some((e) => e.name === entryName)) continue;
        try {
          const buf = await fs.readFile(path.join(__dirname, topFile));
          entries.push({ name: entryName, data: buf });
        } catch {
          // Optional top-level file
        }
      }

      try {
        const imgBuf = await fs.readFile(
          path.join(__dirname, 'src', 'assets', 'images', 'crummium_two_ants_cookie_1796182062879.jpg')
        );
        entries.push({ name: `${rootFolder}/assets/crummium98_ants_cookie.jpg`, data: imgBuf });
      } catch {
        // Optional image asset
      }

      // Full bundle also packages the Win98 SE Companion Node.js Server
      if (kit === 'full') {
        const companionRootFiles = [
          'package.json',
          'tsconfig.json',
          'vite.config.ts',
          'index.html',
          'server.ts',
          'LICENSE',
          'README.md',
        ];
        for (const file of companionRootFiles) {
          try {
            const buf = await fs.readFile(path.join(__dirname, file));
            entries.push({ name: `${rootFolder}/companion_server/${file}`, data: buf });
          } catch {
            // Skip missing optional file
          }
        }
        try {
          await collectDirFilesForZip(
            path.join(__dirname, 'src'),
            `${rootFolder}/companion_server/src`,
            entries
          );
          await collectDirFilesForZip(
            path.join(__dirname, 'win7_11'),
            `${rootFolder}/companion_server/win7_11`,
            entries
          );
          await collectDirFilesForZip(
            path.join(__dirname, 'legacy_win98'),
            `${rootFolder}/companion_server/legacy_win98`,
            entries
          );
        } catch {
          // Skip if dir missing
        }
      }

      const zipBuf = createZipBuffer(entries);
      const downloadName =
        kit === 'ps1-bat'
          ? 'Crummium98-VSCommunity-PS1-BAT-Build.zip'
          : kit === 'win7-11'
          ? 'Crummium98-Win7-11-Cpp-Bundle.zip'
          : kit === 'legacy98'
          ? 'Crummium98-Legacy-Win98-Bundle.zip'
          : 'Crummium98-Complete-Bundle.zip';

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.setHeader('Content-Length', String(zipBuf.length));
      res.send(zipBuf);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to build ZIP bundle.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/browse', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const stripImages = req.query.images === '0';

    if (!rawUrl || rawUrl.length > 2048) {
      res.status(400).json({ error: 'Please provide a valid http:// or https:// URL.' });
      return;
    }

    const startTime = Date.now();
    try {
      const fetched = await fetchPublicResource(rawUrl);
      const loadTimeMs = Math.max(1, Date.now() - startTime);

      const { sanitizedHtml, scriptsStripped, trackersBlocked } = sanitizeForSandboxFrame(
        fetched.bodyText,
        fetched.finalUrl,
        stripImages
      );
      const parsed = parseLightweightDocument(fetched.bodyText, fetched.finalUrl, fetched.contentType);
      const liteBytes = Buffer.byteLength(JSON.stringify(parsed.blocks), 'utf8');

      // Realistic single-process WebKit Lite tab RAM estimate (base WebCore view + DOM + image buffer)
      const domHeapMb = Math.min(14, (parsed.domNodes * 1.4) / 1024);
      const payloadMb = Math.min(8, (fetched.rawBytes * 2.2) / (1024 * 1024));
      const estimatedRamMb = Number((2.4 + domHeapMb + payloadMb).toFixed(1));

      const payload: BrowsePayload = {
        url: rawUrl,
        finalUrl: fetched.finalUrl,
        title: parsed.title,
        description: parsed.description,
        statusCode: fetched.status,
        contentType: fetched.contentType,
        fetchedAt: new Date().toISOString(),
        loadTimeMs,
        rawBytes: fetched.rawBytes,
        liteBytes,
        scriptsStripped,
        trackersBlocked,
        domNodes: parsed.domNodes,
        estimatedRamMb,
        blocks: parsed.blocks,
        quickLinks: parsed.quickLinks,
        sanitizedHtml,
        rawSource: fetched.bodyText.slice(0, 60_000),
      };

      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch the requested page.';
      res.status(400).json({ error: message });
    }
  });

  app.get('/api/search', async (req: Request, res: Response) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query || query.length > 200) {
      res.status(400).json({ error: 'Search query must be between 1 and 200 characters.' });
      return;
    }

    const rawEngine = Number.parseInt(String(req.query.engine ?? '0'), 10);
    const engine = Number.isFinite(rawEngine) && rawEngine >= 0 && rawEngine <= 7 ? rawEngine : 0;
    const rawPage = Number.parseInt(String(req.query.page ?? '1'), 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 && rawPage <= 50 ? rawPage : 1;

    interface CrummyItem {
      rank: number;
      source: string;
      title: string;
      url: string;
      snippet: string;
      wordcount?: number;
      timestamp?: string;
    }

    const MAX_RESULTS = 10;
    const results: CrummyItem[] = [];
    const seenUrls = new Set<string>();
    const addItem = (
      source: string,
      title: string,
      url: string,
      snippet: string,
      extra?: { wordcount?: number; timestamp?: string }
    ) => {
      if (results.length >= MAX_RESULTS) return;
      const cleanTitle = decodeHtmlEntities(stripTagsToText(title)).trim();
      const cleanUrl = decodeHtmlEntities(url).trim();
      if (!cleanTitle || !/^https?:\/\//i.test(cleanUrl) || seenUrls.has(cleanUrl)) return;
      seenUrls.add(cleanUrl);
      const cleanSnippet = decodeHtmlEntities(stripTagsToText(snippet)).trim() || cleanUrl;
      results.push({
        rank: (page - 1) * MAX_RESULTS + results.length + 1,
        source,
        title: cleanTitle.slice(0, 110),
        url: cleanUrl.slice(0, 260),
        snippet: cleanSnippet.slice(0, 190),
        ...extra,
      });
    };

    const fetchWithTimeout = async (url: string, timeoutMs = 6000): Promise<string | null> => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const resp = await fetch(url, {
          signal: ctrl.signal,
          headers: {
            'User-Agent': 'Crummium98/1.0 (CrummySearch Direct Multi-Engine)',
            Accept: 'application/json, application/rss+xml, application/xml, text/xml, */*',
          },
        });
        if (!resp.ok) return null;
        return await resp.text();
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    };

    const parseRssItems = (xml: string, source: string, skipCount: number, maxAdd: number) => {
      const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
      let m: RegExpExecArray | null;
      let seen = 0;
      let added = 0;
      const extractTag = (block: string, tag: string): string => {
        const r = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
        const mm = block.match(r);
        if (!mm) return '';
        return mm[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, '$1').trim();
      };
      while ((m = itemRegex.exec(xml)) !== null && added < maxAdd && results.length < MAX_RESULTS) {
        const block = m[1];
        const title = extractTag(block, 'title');
        const link = extractTag(block, 'link');
        const desc = extractTag(block, 'description');
        if (!title || !link) continue;
        if (seen < skipCount) {
          seen++;
          continue;
        }
        const before = results.length;
        addItem(source, title, link, desc || title);
        if (results.length > before) added++;
        seen++;
      }
    };

    const encodedQ = encodeURIComponent(query);

    const fetchBingRss = async (maxAdd: number) => {
      const first = (page - 1) * MAX_RESULTS + 1;
      const xml = await fetchWithTimeout(
        `https://www.bing.com/search?format=rss&q=${encodedQ}&first=${first}`
      );
      if (xml) parseRssItems(xml, 'Bing', 0, maxAdd);
    };

    const fetchGoogleNewsRss = async (maxAdd: number) => {
      const xml = await fetchWithTimeout(
        `https://news.google.com/rss/search?q=${encodedQ}&hl=en-US&gl=US&ceid=US:en`
      );
      if (xml) parseRssItems(xml, 'Google News', (page - 1) * maxAdd, maxAdd);
    };

    const fetchWikipedia = async (maxAdd: number) => {
      const offset = (page - 1) * MAX_RESULTS;
      const raw = await fetchWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodedQ}&srlimit=${maxAdd}&sroffset=${offset}&format=json`
      );
      if (!raw) return;
      try {
        const data = JSON.parse(raw) as {
          query?: {
            search?: Array<{
              title: string;
              snippet: string;
              wordcount: number;
              timestamp: string;
            }>;
          };
        };
        for (const item of data.query?.search ?? []) {
          if (results.length >= MAX_RESULTS) break;
          addItem(
            'Wikipedia',
            item.title,
            `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
            item.snippet || 'Wikipedia encyclopedia article',
            { wordcount: item.wordcount, timestamp: item.timestamp }
          );
        }
      } catch {
        // Ignore parse failure
      }
    };

    const fetchDuckDuckGo = async (maxAdd: number) => {
      const raw = await fetchWithTimeout(
        `https://api.duckduckgo.com/?q=${encodedQ}&format=json&no_html=1&skip_disambig=1`
      );
      if (!raw) return;
      try {
        const data = JSON.parse(raw) as {
          Heading?: string;
          AbstractText?: string;
          AbstractURL?: string;
          RelatedTopics?: Array<{
            Text?: string;
            FirstURL?: string;
            Topics?: Array<{ Text?: string; FirstURL?: string }>;
          }>;
        };
        let added = 0;
        if (data.AbstractURL && (data.Heading || data.AbstractText)) {
          addItem(
            'DuckDuckGo',
            data.Heading || query,
            data.AbstractURL,
            data.AbstractText || data.AbstractURL
          );
          added++;
        }
        const flat: Array<{ Text?: string; FirstURL?: string }> = [];
        for (const t of data.RelatedTopics ?? []) {
          if (t.FirstURL && t.Text) flat.push(t);
          if (Array.isArray(t.Topics)) {
            for (const sub of t.Topics) {
              if (sub.FirstURL && sub.Text) flat.push(sub);
            }
          }
        }
        for (const t of flat) {
          if (added >= maxAdd || results.length >= MAX_RESULTS) break;
          const text = t.Text ?? '';
          const sep = text.indexOf(' - ');
          const title = sep > 0 ? text.slice(0, sep) : text.slice(0, 72);
          const before = results.length;
          addItem('DuckDuckGo', title, t.FirstURL ?? '', text);
          if (results.length > before) added++;
        }
      } catch {
        // Ignore parse failure
      }
    };

    const fetchArchiveOrg = async (maxAdd: number) => {
      const raw = await fetchWithTimeout(
        `https://archive.org/advancedsearch.php?q=${encodedQ}&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=description&rows=${maxAdd}&page=${page}&output=json`
      );
      if (!raw) return;
      try {
        const data = JSON.parse(raw) as {
          response?: {
            docs?: Array<{
              identifier?: string;
              title?: string | string[];
              description?: string | string[];
            }>;
          };
        };
        for (const doc of data.response?.docs ?? []) {
          if (results.length >= MAX_RESULTS) break;
          if (!doc.identifier) continue;
          const title = Array.isArray(doc.title) ? doc.title[0] : doc.title || doc.identifier;
          const desc = Array.isArray(doc.description)
            ? doc.description[0]
            : doc.description || 'Internet Archive item';
          addItem(
            'Archive.org',
            title,
            `https://archive.org/details/${encodeURIComponent(doc.identifier)}`,
            desc
          );
        }
      } catch {
        // Ignore parse failure
      }
    };

    const fetchGitHub = async (maxAdd: number) => {
      const raw = await fetchWithTimeout(
        `https://api.github.com/search/repositories?q=${encodedQ}&sort=stars&order=desc&per_page=${maxAdd}&page=${page}`
      );
      if (!raw) return;
      try {
        const data = JSON.parse(raw) as {
          items?: Array<{
            full_name?: string;
            html_url?: string;
            description?: string | null;
          }>;
        };
        for (const item of data.items ?? []) {
          if (results.length >= MAX_RESULTS) break;
          if (!item.full_name || !item.html_url) continue;
          addItem(
            'GitHub',
            item.full_name,
            item.html_url,
            item.description || 'Open-source GitHub repository'
          );
        }
      } catch {
        // Ignore parse failure
      }
    };

    const fetchHackerNews = async (maxAdd: number) => {
      const raw = await fetchWithTimeout(
        `https://hn.algolia.com/api/v1/search?query=${encodedQ}&tags=story&hitsPerPage=${maxAdd}&page=${Math.max(0, page - 1)}`
      );
      if (!raw) return;
      try {
        const data = JSON.parse(raw) as {
          hits?: Array<{
            title?: string;
            url?: string | null;
            author?: string;
            objectID?: string;
          }>;
        };
        for (const hit of data.hits ?? []) {
          if (results.length >= MAX_RESULTS) break;
          if (!hit.title) continue;
          const url =
            hit.url ||
            (hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : '');
          if (!url) continue;
          addItem('Hacker News', hit.title, url, `Hacker News story by ${hit.author || 'user'}`);
        }
      } catch {
        // Ignore parse failure
      }
    };

    try {
      switch (engine) {
        case 0: // All Engines (Meta-Search)
          await fetchBingRss(3);
          await fetchGoogleNewsRss(3);
          await fetchWikipedia(2);
          await fetchHackerNews(2);
          if (results.length < MAX_RESULTS) {
            await fetchArchiveOrg(MAX_RESULTS - results.length);
          }
          break;
        case 1: // Bing
          await fetchBingRss(MAX_RESULTS);
          if (results.length < MAX_RESULTS) {
            await fetchWikipedia(MAX_RESULTS - results.length);
          }
          break;
        case 2: // Google (News & Web)
          await fetchGoogleNewsRss(MAX_RESULTS);
          if (results.length < MAX_RESULTS) {
            await fetchBingRss(MAX_RESULTS - results.length);
          }
          break;
        case 3: // DuckDuckGo
          await fetchDuckDuckGo(MAX_RESULTS);
          if (results.length < MAX_RESULTS) {
            await fetchBingRss(MAX_RESULTS - results.length);
          }
          if (results.length < MAX_RESULTS) {
            await fetchWikipedia(MAX_RESULTS - results.length);
          }
          break;
        case 4: // Wikipedia
          await fetchWikipedia(MAX_RESULTS);
          break;
        case 5: // Internet Archive
          await fetchArchiveOrg(MAX_RESULTS);
          break;
        case 6: // GitHub Repositories
          await fetchGitHub(MAX_RESULTS);
          break;
        case 7: // Hacker News
          await fetchHackerNews(MAX_RESULTS);
          break;
      }

      res.json({ query, engine, page, results });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Search failed.';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/youtube-info', async (req: Request, res: Response) => {
    const videoId = typeof req.query.v === 'string' ? req.query.v.trim() : '';
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      res.status(400).json({ error: 'Invalid YouTube video ID.' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);
    try {
      const oembedUrl = new URL('https://www.youtube.com/oembed');
      oembedUrl.searchParams.set('url', `https://www.youtube.com/watch?v=${videoId}`);
      oembedUrl.searchParams.set('format', 'json');

      const response = await fetch(oembedUrl.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Crummium98-Win7-11/1.0',
        },
      });
      if (!response.ok) {
        res.json({
          videoId,
          title: `YouTube Video (${videoId})`,
          author: 'YouTube',
        });
        return;
      }
      const data = (await response.json()) as { title?: string; author_name?: string };
      res.json({
        videoId,
        title: data.title || `YouTube Video (${videoId})`,
        author: data.author_name || 'YouTube',
      });
    } catch {
      res.json({
        videoId,
        title: `YouTube Video (${videoId})`,
        author: 'YouTube',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Crummium 98 server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start Crummium 98 server:', err);
  process.exit(1);
});
