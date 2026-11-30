import { NextRequest, NextResponse } from 'next/server';
import { cacheService } from '@/shared/infrastructure/di-container';
import { RateLimitOptions } from '@/shared/application/ports/ICacheService';
import { EnvConfigRepository } from '@/modules/config/infrastructure/EnvConfigRepository';

export interface RateLimitConfig extends RateLimitOptions {
  keyPrefix?: string;
}

export function getClientIp(req: NextRequest): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const ips = forwardedFor.split(',').map(ip => ip.trim());
    if (ips[0]) return ips[0];
  }

  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  return '127.0.0.1';
}

function isBypassIp(ip: string): boolean {
  // Allow loopback and Docker internal network to avoid throttling internal health checks, warmers, and local tests
  if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return true;
  if (ip.startsWith('172.20.0.') || ip.startsWith('172.18.0.') || ip.startsWith('172.17.0.')) return true;
  return false;
}

export async function checkRateLimit(
  req: NextRequest,
  config: RateLimitConfig
): Promise<{ allowed: boolean; response?: NextResponse }> {
  const ip = getClientIp(req);

  // Development / Internal loopback bypass
  if (!EnvConfigRepository.isProduction() && isBypassIp(ip)) {
    return { allowed: true };
  }

  const prefix = config.keyPrefix || 'rate_limit:bff';
  const key = `${prefix}:${ip}`;

  const result = await cacheService.rateLimit(key, {
    windowSeconds: config.windowSeconds,
    maxRequests: config.maxRequests,
  });

  if (!result.allowed) {
    return {
      allowed: false,
      response: NextResponse.json(
        {
          success: false,
          error: 'Too many requests. Please try again later.',
          retryAfter: result.resetSeconds,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(result.resetSeconds),
            'X-RateLimit-Limit': String(config.maxRequests),
            'X-RateLimit-Remaining': String(result.remainingRequests),
            'X-RateLimit-Reset': String(result.resetSeconds),
          },
        }
      ),
    };
  }

  return { allowed: true };
}
