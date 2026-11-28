import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_CONFIG } from '@/lib/auth/cookie.config';
import { getCurrentSession } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  const referer = req.headers.get('referer');
  const host = req.headers.get('host');

  if (!host) return false;

  const isLocalDevHost = (h: string) => {
    const hostname = h.split(':')[0].toLowerCase();
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
  };

  const currentHost = host.toLowerCase();

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost === currentHost) return true;
      if (isLocalDevHost(originHost) && isLocalDevHost(currentHost)) return true;
      return false;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      if (refererHost === currentHost) return true;
      if (isLocalDevHost(refererHost) && isLocalDevHost(currentHost)) return true;
      return false;
    } catch {
      return false;
    }
  }

  // If both origin and referer are absent (direct internal BFF / same-site navigation)
  const secFetchSite = req.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  return true;
}

export async function GET(req: NextRequest) {
  try {
    // 1. Enforce same-origin guard to block cross-site token reflection
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ success: false, error: 'Forbidden: Cross-site access blocked' }, { status: 403 });
    }

    // 2. Validate active user session
    const session = await getCurrentSession();
    if (!session.isAuthenticated || !session.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // 3. Extract access token from cookie or session
    const accessToken = req.cookies.get(COOKIE_CONFIG.accessToken.name)?.value || session.accessToken;
    if (!accessToken) {
      return NextResponse.json({ success: false, error: 'Unauthorized: No active token found' }, { status: 401 });
    }

    // 4. Return token for real-time WebSocket handshake
    return NextResponse.json({
      success: true,
      token: accessToken,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'Internal error' }, { status: 500 });
  }
}

