import { NextRequest, NextResponse } from 'next/server';
import dns from 'dns/promises';
import { checkRateLimit } from '@/shared/infrastructure/http/rate-limiter';
import { EnvConfigRepository } from '@/modules/config/infrastructure/EnvConfigRepository';

export const dynamic = 'force-dynamic';

const MAX_RESPONSE_BYTES = 512 * 1024; // 512 KB threshold to protect against memory exhaustion

function isDisallowedIp(ip: string): boolean {
  // IPv6 loopback and private checks
  if (ip === '::1' || ip === '::' || ip.startsWith('fc00:') || ip.startsWith('fe80:')) {
    return true;
  }

  // IPv4 check
  const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  const match = ip.match(ipv4Regex);
  if (match) {
    const octet1 = parseInt(match[1], 10);
    const octet2 = parseInt(match[2], 10);

    if (octet1 === 10) return true; // 10.0.0.0/8
    if (octet1 === 127) return true; // 127.0.0.0/8 loopback
    if (octet1 === 169 && octet2 === 254) return true; // 169.254.0.0/16 Link-Local / Cloud Metadata
    if (octet1 === 172 && octet2 >= 16 && octet2 <= 31) return true; // 172.16.0.0/12
    if (octet1 === 192 && octet2 === 168) return true; // 192.168.0.0/16
    if (octet1 === 0) return true; // 0.0.0.0/8
    if (octet1 >= 224) return true; // Multicast & Reserved
  }

  return false;
}

function isDisallowedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();

  // Block localhost, loopbacks, and internal domain aliases
  if (
    lower === 'localhost' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0'
  ) {
    return true;
  }

  // Block internal Docker / Kubernetes service names
  if (
    lower.startsWith('vibegrid_') ||
    lower === 'postgres' ||
    lower === 'mongo' ||
    lower === 'redis' ||
    lower === 'rabbitmq' ||
    lower === 'minio' ||
    lower === 'elasticsearch'
  ) {
    return true;
  }

  return isDisallowedIp(lower);
}

export async function GET(req: NextRequest) {
  try {
    const rateLimit = await checkRateLimit(req, {
      keyPrefix: 'rate_limit:link_preview',
      windowSeconds: 60,
      maxRequests: 30,
    });
    if (!rateLimit.allowed && rateLimit.response) {
      return rateLimit.response;
    }

    const { searchParams } = new URL(req.url);
    const targetUrl = searchParams.get('url');

    if (!targetUrl || !targetUrl.startsWith('http')) {
      return NextResponse.json({ success: false, error: 'Invalid URL' }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return NextResponse.json({ success: false, error: 'Malformed URL' }, { status: 400 });
    }

    // Protocol guard: only HTTP and HTTPS permitted
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return NextResponse.json({ success: false, error: 'Unsupported protocol' }, { status: 400 });
    }

    // Static hostname guard
    if (isDisallowedHost(parsed.hostname)) {
      return NextResponse.json(
        { success: false, error: 'Restricted host cannot be previewed' },
        { status: 403 }
      );
    }

    // Dynamic DNS resolution guard (mitigates DNS rebinding / internal CNAME resolution)
    try {
      const addresses = await dns.lookup(parsed.hostname, { all: true });
      for (const addr of addresses) {
        if (isDisallowedIp(addr.address)) {
          return NextResponse.json(
            { success: false, error: 'Restricted IP resolution cannot be previewed' },
            { status: 403 }
          );
        }
      }
    } catch {
      return NextResponse.json({ success: false, error: 'Host lookup failed' }, { status: 404 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const siteUrl = EnvConfigRepository.getSeoConfig().siteUrl || 'https://vibegrid.com';
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      redirect: 'error', // Mitigates open-redirect SSRF bypasses to internal networks
      headers: {
        'User-Agent': `Mozilla/5.0 (compatible; VibeGridBot/1.0; +${siteUrl})`,
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return NextResponse.json({ success: false, error: 'Failed to fetch URL' }, { status: 422 });
    }

    // Stream-capped read to prevent OOM/DoS from gigabyte payload responses
    const body = response.body;
    let html = '';
    if (body) {
      const reader = body.getReader();
      const decoder = new TextDecoder('utf-8');
      let totalBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.length;
          html += decoder.decode(value, { stream: true });
          if (totalBytes >= MAX_RESPONSE_BYTES) {
            reader.cancel();
            break;
          }
        }
      }
    } else {
      html = await response.text();
    }

    // Extract OpenGraph / Meta tags with basic regex to avoid heavy parser dependencies
    const getMetaTag = (property: string) => {
      const match =
        html.match(new RegExp(`<meta[^>]*property=["'](?:og:)?${property}["'][^>]*content=["']([^"']*)["']`, 'i')) ||
        html.match(new RegExp(`<meta[^>]*name=["'](?:og:)?${property}["'][^>]*content=["']([^"']*)["']`, 'i')) ||
        html.match(new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*property=["'](?:og:)?${property}["']`, 'i')) ||
        html.match(new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*name=["'](?:og:)?${property}["']`, 'i'));
      return match ? match[1] : null;
    };

    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const title = getMetaTag('title') || (titleMatch ? titleMatch[1].trim() : null);
    const description = getMetaTag('description');
    const image = getMetaTag('image');
    const siteName = getMetaTag('site_name');

    if (!title && !description && !image) {
      return NextResponse.json({ success: false, error: 'No metadata found' });
    }

    let absoluteImage = image;
    if (image && !image.startsWith('http')) {
      try {
        const parsedBase = new URL(targetUrl);
        absoluteImage = new URL(image, parsedBase.origin).toString();
      } catch {
        absoluteImage = null;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        url: targetUrl,
        title: title ? title.slice(0, 150) : null,
        description: description ? description.slice(0, 250) : null,
        image: absoluteImage,
        siteName: siteName || parsed.hostname.replace('www.', ''),
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Could not resolve preview' }, { status: 500 });
  }
}
