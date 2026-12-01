/**
 * Single Source of Truth Config Repository for Environment Endpoints (DDD/CA Infrastructure Layer)
 *
 * Automatically resolves API Base URL, Media SSR origin, and Media CSR origin
 * directly from process.env based on NODE_ENV (development | docker_development | production)
 * without hardcoded fallback URL strings.
 */

export interface AppEndpoints {
  apiBaseUrl: string;
  publicApiBaseUrl: string;
  realtimeUrl: string;
  imgOriginSsr: string;
  imgOriginCsr: string;
  imgOrigin: string; // Dynamically returns imgOriginSsr on server, imgOriginCsr on client
}

export class EnvConfigRepository {
  public static getEndpoints(): AppEndpoints {
    const isServer = typeof window === 'undefined';
    const isProd = process.env.NODE_ENV === 'production';
    const isDockerDev = (process.env.NODE_ENV as string) === 'docker_development';

    let apiBaseUrl: string;
    let publicApiBaseUrl: string;
    let imgOriginSsr: string;
    let imgOriginCsr: string;

    if (isProd) {
      apiBaseUrl = process.env.BASE_API_URL_PROD || 'http://vibegrid_api_gateway:8000';
      publicApiBaseUrl = process.env.BASE_API_URL_PROD || 'http://vibegrid_api_gateway:8000';
      imgOriginSsr = process.env.IMG_BASE_SSR_PROD || '';
      imgOriginCsr = process.env.IMG_BASE_CSR_PROD || '';
    } else if (isDockerDev) {
      apiBaseUrl = process.env.BASE_API_URL_DOCKER_DEV || 'http://vibegrid_api_gateway:8000';
      publicApiBaseUrl = process.env.BASE_API_URL_DEV || 'http://localhost:8000';
      imgOriginSsr = process.env.IMG_BASE_SSR_DOCKER_DEV || '';
      imgOriginCsr = process.env.IMG_BASE_CSR_DOCKER_DEV || '';
    } else {
      // Default: Host native dev (NODE_ENV = development)
      apiBaseUrl = process.env.BASE_API_URL_DEV || 'http://localhost:8000';
      publicApiBaseUrl = process.env.BASE_API_URL_DEV || 'http://localhost:8000';
      imgOriginSsr = process.env.IMG_BASE_SSR_DEV || '';
      imgOriginCsr = process.env.IMG_BASE_CSR_DEV || '';
    }

    const cleanSsr = imgOriginSsr ? (imgOriginSsr.endsWith('/') ? imgOriginSsr : `${imgOriginSsr}/`) : '';
    const cleanCsr = imgOriginCsr ? (imgOriginCsr.endsWith('/') ? imgOriginCsr : `${imgOriginCsr}/`) : '';
    const imgOrigin = isServer ? cleanSsr : cleanCsr;

    // Realtime Socket URL resolution:
    // - In local dev (localhost / 127.0.0.1): connect directly to the API Gateway on port 8000
    // - In production / deployed domain (vibegrid.manakhly.tech): connect to same-origin (window.location.origin) where Nginx handles WebSocket proxying
    const realtimeUrl = typeof window !== 'undefined'
      ? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
          ? 'http://localhost:8000'
          : window.location.origin)
      : (publicApiBaseUrl || 'http://localhost:8000');

    return {
      apiBaseUrl,
      publicApiBaseUrl,
      realtimeUrl,
      imgOriginSsr: cleanSsr,
      imgOriginCsr: cleanCsr,
      imgOrigin,
    };
  }

  public static getEnvMode(): 'development' | 'docker_development' | 'production' {
    return (process.env.NODE_ENV as any) || 'development';
  }

  public static isProduction(): boolean {
    return this.getEnvMode() === 'production';
  }

  public static isCookieSecure(): boolean {
    // Only require HTTPS cookies if production API is actually using HTTPS
    return this.isProduction() && process.env.BASE_API_URL_PROD?.startsWith('https') === true;
  }

  public static getCookieConfig() {
    const accessTokenMaxAge = parseInt(process.env.COOKIE_ACCESS_TOKEN_MAX_AGE_SEC || '900', 10);
    const refreshTokenMaxAge = parseInt(process.env.COOKIE_REFRESH_TOKEN_MAX_AGE_SEC || '604800', 10);

    return {
      accessTokenMaxAge: isNaN(accessTokenMaxAge) || accessTokenMaxAge <= 0 ? 900 : accessTokenMaxAge,
      refreshTokenMaxAge: isNaN(refreshTokenMaxAge) || refreshTokenMaxAge <= 0 ? 604800 : refreshTokenMaxAge,
    };
  }

  public static getRedisUrl(): string {
    const rawUrl = process.env.REDIS_URL || '';
    if (!rawUrl) {
      return '';
    }

    try {
      if (rawUrl.includes('@') && rawUrl.startsWith('redis://')) {
        const parts = rawUrl.replace('redis://', '').split('@');
        const creds = parts[0].split(':');
        if (creds.length === 2) {
          const user = creds[0] ? encodeURIComponent(decodeURIComponent(creds[0])) : '';
          const pass = creds[1] ? encodeURIComponent(decodeURIComponent(creds[1])) : '';
          return `redis://${user}:${pass}@${parts[1]}`;
        }
      }
    } catch (e) {
      // Return raw URL if parsing fails
    }

    return rawUrl;
  }

  public static getJwtPublicKey(): string {
    const rawKey = process.env.JWT_PUBLIC_KEY || '';
    if (!rawKey) return '';
    return rawKey.replace(/\\n/g, '\n');
  }

  public static getGitHubToken(): string | undefined {
    return process.env.GITHUB_TOKEN || undefined;
  }

  public static getGaMeasurementId(): string | undefined {
    return process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || undefined;
  }

  public static getRedisPassword(): string | undefined {
    return process.env.REDIS_PASSWORD ? decodeURIComponent(process.env.REDIS_PASSWORD) : undefined;
  }

  public static getLogConfig(): { level: string; dir: string; isProduction: boolean } {
    const isProduction = this.isProduction();
    const level = process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug');
    const dir = process.env.LOG_DIR || './logs';
    return { level, dir, isProduction };
  }

  public static getRabbitMqUrl(): string {
    return process.env.RABBITMQ_URL || '';
  }

  public static getMinioConfig() {
    return {
      endpoint: process.env.MINIO_ENDPOINT || '',
      region: process.env.MINIO_REGION || 'us-east-1',
      accessKeyId: process.env.MINIO_ACCESS_KEY || '',
      secretAccessKey: process.env.MINIO_SECRET_KEY || '',
      bucketName: process.env.MINIO_LOG_BUCKET || 'vibegrid-logs',
      logDir: process.env.LOG_DIR || './logs',
    };
  }

  public static getOutboxConfig() {
    return {
      pollIntervalMs: Number(process.env.OUTBOX_POLL_INTERVAL_MS) || 1000,
      batchSize: Number(process.env.OUTBOX_BATCH_SIZE) || 20,
      maxAttempts: Number(process.env.OUTBOX_MAX_ATTEMPTS) || 5,
    };
  }

  public static getSeoConfig() {
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
    const socialSameAs = (process.env.NEXT_PUBLIC_SOCIAL_SAME_AS || '')
      .split(',')
      .map((url) => url.trim())
      .filter(Boolean);

    return {
      siteUrl,
      googleSiteVerification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '',
      bingSiteVerification: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || '',
      socialSameAs,
      mediaUrl: (process.env.IMG_BASE_CSR_PROD || process.env.IMG_BASE_SSR_PROD || '').replace(/\/$/, '') + '/',
    };
  }

  public static isBuildPhase(): boolean {
    if (typeof process === 'undefined' || !process.env) return false;
    return (
      process.env.NEXT_PHASE === 'phase-production-build' ||
      process.env.BUILDING_NEXT === '1' ||
      (Array.isArray(process.argv) && process.argv.some((arg) => arg.includes('build')))
    );
  }
}
