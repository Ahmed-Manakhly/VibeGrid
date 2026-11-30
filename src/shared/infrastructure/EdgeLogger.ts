import { ILogger, LogContext } from '../application/ports/ILogger';

const SENSITIVE_KEYS = new Set([
  'authorization',
  'cookie',
  'set-cookie',
  'token',
  'accesstoken',
  'access_token',
  'refreshtoken',
  'refresh_token',
  'password',
  'newpassword',
  'oldpassword',
  'secret',
  'clientsecret',
  'otp',
  'emailtoken',
]);

function sanitizeValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (typeof value === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = sanitizeValue(val);
      }
    }
    return sanitized;
  }
  return value;
}

export class EdgeLogger implements ILogger {
  constructor(private serviceName: string = 'vibegrid-middleware') {}

  private serializeContext(context?: LogContext): string {
    if (!context) return '';
    try {
      const sanitized = sanitizeValue(context);
      return JSON.stringify(sanitized);
    } catch {
      return '[Unserializable Context]';
    }
  }

  info(message: string, context?: LogContext): void {
    const ctx = this.serializeContext(context);
    console.info(`[${this.serviceName}] ${message}`, ctx);
  }

  warn(message: string, context?: LogContext): void {
    const ctx = this.serializeContext(context);
    console.warn(`[${this.serviceName}] ${message}`, ctx);
  }

  error(message: string, errorOrContext?: Error | unknown | LogContext, context?: LogContext): void {
    const err = errorOrContext instanceof Error ? errorOrContext.message : (errorOrContext || '');
    const ctx = this.serializeContext(context);
    console.error(`[${this.serviceName}] ${message}`, err, ctx);
  }

  debug(message: string, context?: LogContext): void {
    const ctx = this.serializeContext(context);
    console.debug(`[${this.serviceName}] ${message}`, ctx);
  }

  child(bindings: LogContext): ILogger {
    return new EdgeLogger(`${this.serviceName}:${bindings.service || 'child'}`);
  }
}
