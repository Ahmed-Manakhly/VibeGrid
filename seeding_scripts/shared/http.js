/**
 * Shared Seeding HTTP Helper
 * ============================================================
 * Provides robust HTTP client functionality for standalone seeding scripts:
 * - GET, POST, PUT, PATCH, DELETE
 * - Cookie management / Cookie jar
 * - Transient error retries (408, 429, 500, 502, 503, 504)
 * - Timeout handling
 * - Loud failure reporting
 * ============================================================
 */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const TRANSIENT_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);

class HttpClient {
  constructor(baseUrl = '') {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.cookies = new Map();
  }

  /**
   * Format cookie map into Cookie header string
   */
  getCookieHeader() {
    const pairs = [];
    for (const [name, value] of this.cookies.entries()) {
      pairs.push(`${name}=${value}`);
    }
    return pairs.join('; ');
  }

  /**
   * Parse Set-Cookie header and store in cookie map
   */
  parseSetCookies(responseHeaders) {
    const rawCookies = responseHeaders.getSetCookie 
      ? responseHeaders.getSetCookie() 
      : [responseHeaders.get('set-cookie') || ''];
      
    for (const header of rawCookies) {
      if (!header) continue;
      const parts = header.split(';')[0].split('=');
      if (parts.length >= 2) {
        const name = parts[0].trim();
        const value = parts.slice(1).join('=').trim();
        if (name && value) {
          this.cookies.set(name, value);
        }
      }
    }
  }

  /**
   * Execute HTTP Request with retry and timeout policy
   */
  async request(method, path, options = {}) {
    const {
      body = null,
      headers = {},
      authBearer = null,
      timeoutMs = 30000,
      maxRetries = 5,
      retryDelayMs = 500,
    } = options;

    const url = path.startsWith('http') ? path : `${this.baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;

    const requestHeaders = {
      'Content-Type': 'application/json',
      ...headers,
    };

    const cookieStr = this.getCookieHeader();
    if (cookieStr) {
      requestHeaders['Cookie'] = cookieStr;
    }

    if (authBearer) {
      requestHeaders['Authorization'] = `Bearer ${authBearer}`;
    }

    let attempt = 0;
    let lastError = null;
    const maxAttempts = 1 + Math.max(0, maxRetries);

    while (attempt < maxAttempts) {
      attempt++;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const init = {
          method,
          headers: requestHeaders,
          signal: controller.signal,
        };

        if (body !== null && method !== 'GET' && method !== 'HEAD') {
          init.body = typeof body === 'string' || body instanceof Buffer || body instanceof Uint8Array
            ? body
            : JSON.stringify(body);
        }

        const res = await fetch(url, init);
        clearTimeout(timeoutId);

        this.parseSetCookies(res.headers);

        const contentType = res.headers.get('content-type') || '';
        let data = null;
        let rawBody = '';

        if (contentType.includes('application/json')) {
          try {
            data = await res.json();
          } catch {
            data = null;
          }
        } else {
          rawBody = await res.text();
        }

        const result = {
          status: res.status,
          ok: res.ok,
          headers: res.headers,
          data,
          rawBody,
          cookies: new Map(this.cookies),
        };

        if (!res.ok && TRANSIENT_STATUS_CODES.has(res.status) && attempt < maxAttempts) {
          let waitMs = retryDelayMs * attempt;

          if (res.status === 429) {
            const headerRetryAfter = parseInt(res.headers.get('retry-after') || '', 10);
            const bodyRetryAfter = Number(data?.retryAfter);
            const retryAfterSec = Number.isFinite(headerRetryAfter) && headerRetryAfter > 0
              ? headerRetryAfter
              : (Number.isFinite(bodyRetryAfter) && bodyRetryAfter > 0 ? bodyRetryAfter : 0);

            // Wait slightly past the rate-limit window reset so the retry succeeds on the next attempt
            waitMs = retryAfterSec > 0
              ? Math.min((retryAfterSec + 2) * 1000, 120000)
              : Math.min(5000 * attempt, 30000);
          }

          console.warn(`⚠️ [HTTP ${method} ${url}] Transient error ${res.status}. Retrying (${attempt}/${maxAttempts - 1}) in ${waitMs}ms...`);
          await sleep(waitMs);
          continue;
        }

        return result;

      } catch (err) {
        clearTimeout(timeoutId);
        lastError = err;
        const isAbort = err.name === 'AbortError';

        if ((isAbort || err.message.includes('fetch failed')) && attempt < maxAttempts) {
          console.warn(`⚠️ [HTTP ${method} ${url}] Network/Timeout error (${err.message}). Retrying (${attempt}/${maxAttempts - 1}) in ${retryDelayMs}ms...`);
          await sleep(retryDelayMs * attempt);
          continue;
        }

        throw new Error(`[HTTP FAIL] ${method} ${url} failed: ${err.message}`);
      }
    }

    throw new Error(`[HTTP FAIL] ${method} ${url} failed after ${attempt - 1} retries: ${lastError?.message || 'Unknown error'}`);
  }

  get(path, options = {}) {
    return this.request('GET', path, options);
  }

  post(path, body, options = {}) {
    return this.request('POST', path, { ...options, body });
  }

  put(path, body, options = {}) {
    return this.request('PUT', path, { ...options, body });
  }

  patch(path, body, options = {}) {
    return this.request('PATCH', path, { ...options, body });
  }

  del(path, options = {}) {
    return this.request('DELETE', path, options);
  }
}

module.exports = { HttpClient };
