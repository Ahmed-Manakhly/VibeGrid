import { ILogger, LogContext } from "../application/ports/ILogger";
import { EnvConfigRepository } from "@/modules/config/infrastructure/EnvConfigRepository";

export class ClientLogger implements ILogger {
  private serviceName: string;

  constructor(serviceName: string = "VibeGrid:UI") {
    this.serviceName = serviceName;
  }

  public info(message: string, context?: LogContext): void {
    if (!EnvConfigRepository.isProduction()) {
      // eslint-disable-next-line no-console
      console.info(`[${this.serviceName}] ${message}`, context || "");
    }
  }

  public warn(message: string, context?: LogContext): void {
    // eslint-disable-next-line no-console
    console.warn(`[${this.serviceName}] ⚠️ ${message}`, context || "");
  }

  public error(message: string, errorOrContext?: Error | unknown | LogContext, context?: LogContext): void {
    const errorDetails =
      errorOrContext instanceof Error
        ? { message: errorOrContext.message, stack: errorOrContext.stack }
        : errorOrContext;

    // Structured client-side telemetry formatting safe for browser console
    // eslint-disable-next-line no-console
    console.error(`[${this.serviceName}] ❌ ${message}`, {
      error: errorDetails,
      ...(context || {}),
      timestamp: new Date().toISOString(),
    });
  }

  public debug(message: string, context?: LogContext): void {
    if (!EnvConfigRepository.isProduction()) {
      // eslint-disable-next-line no-console
      console.debug(`[${this.serviceName}] 🔍 ${message}`, context || "");
    }
  }

  public child(bindings: LogContext): ILogger {
    return new ClientLogger(`${this.serviceName}:${bindings.component || "child"}`);
  }
}

export const clientLogger = new ClientLogger("VibeGrid:UI");
