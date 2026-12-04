import type { VercelRequest, VercelResponse } from '@vercel/node';
import dns from 'node:dns/promises';
import net from 'node:net';
import { Readable } from 'stream';

const MAX_REDIRECTS = 5;
const MAX_PLAYLIST_BYTES = 5 * 1024 * 1024; // 5 MB safety limit

function isPrivateOrBlockedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  if (!normalized) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (normalized.startsWith('::ffff:')) {
    const mappedV4 = normalized.slice(7);
    if (net.isIPv4(mappedV4)) {
      return isPrivateOrBlockedIp(mappedV4);
    }
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // Unique local fc00::/7
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true; // Link-local fe80::/10
    }
    return false;
  }

  return true;
}

async function validateExternalVideoUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Invalid URL scheme');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Credentials in URL are not allowed');
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Blocked local or internal host');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('Blocked private IP address');
    }
    return parsed;
  }

  try {
    const resolved = await dns.lookup(hostname, { all: true });
    if (resolved.length === 0) {
      throw new Error('Unable to resolve target host');
    }
    for (const addr of resolved) {
      if (isPrivateOrBlockedIp(addr.address)) {
        throw new Error('Target host resolves to a private network address');
      }
    }
  } catch (err: any) {
    if (err?.message?.includes('private') || err?.message?.includes('Blocked') || err?.message?.includes('Unable to resolve')) {
      throw err;
    }
    throw new Error('Unable to validate target host');
  }

  return parsed;
}

function buildProxyUrl(resolvedHref: string): string {
  return `/api/v1/video-proxy?url=${encodeURIComponent(resolvedHref)}`;
}

function rewriteHlsPlaylist(playlistText: string, baseUrl: string): string {
  const lines = playlistText.split(/\r?\n/);

  return lines
    .map((rawLine) => {
      const trimmed = rawLine.trim();
      if (!trimmed) return rawLine;

      // Tag lines may contain URI="..." attributes (e.g. #EXT-X-MEDIA, #EXT-X-KEY, #EXT-X-MAP, #EXT-X-I-FRAME-STREAM-INF)
      if (trimmed.startsWith('#')) {
        return rawLine.replace(/URI="([^"]+)"/gi, (_match, rawUri: string) => {
          try {
            const resolved = new URL(rawUri, baseUrl).href;
            return `URI="${buildProxyUrl(resolved)}"`;
          } catch {
            return `URI="${rawUri}"`;
          }
        });
      }

      // Media segment or child playlist URI line
      try {
        const resolved = new URL(trimmed, baseUrl).href;
        return buildProxyUrl(resolved);
      } catch {
        return rawLine;
      }
    })
    .join('\n');
}

async function fetchWithSafeRedirects(
  initialUrl: string,
  method: string,
  headers: Record<string, string>
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const validated = await validateExternalVideoUrl(currentUrl);
    const response = await fetch(validated.href, {
      method,
      headers,
      redirect: 'manual',
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        return { response, finalUrl: validated.href };
      }
      currentUrl = new URL(location, validated.href).href;
      continue;
    }

    return { response, finalUrl: validated.href };
  }

  throw new Error('Too many redirects');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Safari, Chrome HLS.js, and WebKit require explicit CORS and Range headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type, Accept, User-Agent');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges, Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawUrl = (req.query?.url as string) || '';
  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing "url" parameter' });
  }

  try {
    // Clean and normalize target URL without corrupting legitimate encoded query params
    let targetUrl = rawUrl.trim();
    if (/^https?%3A%2F%2F/i.test(targetUrl)) {
      try {
        targetUrl = decodeURIComponent(targetUrl);
      } catch {}
    }

    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
      return res.status(400).json({ error: 'Invalid URL scheme' });
    }

    let parsedUrl: URL;
    try {
      parsedUrl = await validateExternalVideoUrl(targetUrl);
    } catch (validationErr: any) {
      return res.status(400).json({ error: validationErr?.message || 'Malformed or blocked video URL' });
    }

    const cleanInitialPath = parsedUrl.pathname.toLowerCase();
    const looksLikePlaylist = cleanInitialPath.endsWith('.m3u8');

    const upstreamHeaders: Record<string, string> = {
      'User-Agent':
        (req.headers['user-agent'] as string) ||
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
      'Accept': '*/*',
      // Prevent CDN from compressing binary chunks so Range byte offsets stay exact
      'Accept-Encoding': 'identity',
    };

    // Forward Range header for media files/segments (avoid partial playlist slicing)
    const rangeHeader = req.headers.range;
    if (rangeHeader && !looksLikePlaylist) {
      upstreamHeaders['Range'] = String(rangeHeader);
    }

    const { response: upstreamRes, finalUrl } = await fetchWithSafeRedirects(
      parsedUrl.href,
      req.method === 'HEAD' ? 'HEAD' : 'GET',
      upstreamHeaders
    );

    let status = upstreamRes.status;
    let contentType = upstreamRes.headers.get('content-type') || 'video/mp4';
    const finalPath = new URL(finalUrl).pathname.toLowerCase();
    const contentTypeLower = contentType.toLowerCase();
    const isPlaylist =
      finalPath.endsWith('.m3u8') ||
      contentTypeLower.includes('mpegurl') ||
      contentTypeLower.includes('m3u8');

    if (isPlaylist && upstreamRes.ok) {
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');

      if (req.method === 'HEAD') {
        return res.status(200).end();
      }

      const declaredLen = Number(upstreamRes.headers.get('content-length') || 0);
      if (declaredLen > MAX_PLAYLIST_BYTES) {
        return res.status(413).json({ error: 'Playlist exceeds maximum size limit' });
      }

      const playlistText = await upstreamRes.text();
      if (Buffer.byteLength(playlistText, 'utf8') > MAX_PLAYLIST_BYTES) {
        return res.status(413).json({ error: 'Playlist exceeds maximum size limit' });
      }
      const rewritten = rewriteHlsPlaylist(playlistText, finalUrl);
      return res.status(200).send(rewritten);
    }

    // Normalize octet-stream / generic binary types for Safari & WebKit
    if (
      contentTypeLower.includes('octet-stream') ||
      contentTypeLower === 'application/x-download' ||
      contentTypeLower.includes('application/octet')
    ) {
      if (finalPath.endsWith('.webm')) contentType = 'video/webm';
      else if (finalPath.endsWith('.m3u8')) contentType = 'application/vnd.apple.mpegurl';
      else if (finalPath.endsWith('.ts')) contentType = 'video/mp2t';
      else if (finalPath.endsWith('.m4s')) contentType = 'video/iso.segment';
      else if (finalPath.endsWith('.mov')) contentType = 'video/mp4';
      else contentType = 'video/mp4';
    }

    const contentLength = upstreamRes.headers.get('content-length');
    let contentRange = upstreamRes.headers.get('content-range');
    const acceptRanges = upstreamRes.headers.get('accept-ranges') || 'bytes';

    res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');

    if (contentRange) {
      res.setHeader('Content-Range', contentRange);
    }
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    // In case upstream responded with 200 OK despite a Range request,
    // Safari expects 206 Partial Content for byte-range probes.
    if (status === 200 && rangeHeader && !looksLikePlaylist && contentLength) {
      const match = String(rangeHeader).match(/bytes=(\d+)-(\d*)/);
      if (match) {
        const totalSize = parseInt(contentLength, 10);
        const start = parseInt(match[1], 10);
        const end = match[2] ? parseInt(match[2], 10) : totalSize - 1;
        status = 206;
        contentRange = `bytes ${start}-${end}/${totalSize}`;
        res.setHeader('Content-Range', contentRange);
        res.setHeader('Content-Length', String(end - start + 1));
      }
    }

    res.status(status);

    if (req.method === 'HEAD' || !upstreamRes.body) {
      return res.end();
    }

    // Pipe response stream to client
    const nodeReadable = Readable.fromWeb(upstreamRes.body as any);
    nodeReadable.pipe(res);

    nodeReadable.on('error', (err) => {
      console.warn('[video-proxy] Stream piping notice:', err?.message);
      if (!res.headersSent) {
        res.status(500).end();
      }
    });
  } catch (err: any) {
    console.error('[video-proxy] Exception proxying video:', err);
    if (!res.headersSent) {
      return res.status(502).json({ error: 'Failed to proxy video', message: err?.message });
    }
  }
}
