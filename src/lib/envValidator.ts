import { PinoLogger } from "@/shared/infrastructure/PinoLogger";

const logger = new PinoLogger("vibegrid-env-validator");

/**
 * Required environment variables for the BFF application.
 * The app will NOT start if any of these are missing.
 *
 * NOTE: Worker-related vars (RABBITMQ_URL, MINIO_*, OUTBOX_*) are
 *       intentionally excluded — they will be enforced once workers are wired.
 */
const requiredEnvVars = [
  // ── Core Database & Cache ───────────────────────────────────────────────
  "DATABASE_URL",
  "REDIS_URL",
  "REDIS_PASSWORD",
  "NODE_ENV",

  // ── Backend API Endpoints (Local Dev) ───────────────────────────────────
  "BASE_API_URL_DEV",
  "IMG_BASE_SSR_DEV",
  "IMG_BASE_CSR_DEV",

  // ── Backend API Endpoints (Docker Dev) ──────────────────────────────────
  "BASE_API_URL_DOCKER_DEV",
  "IMG_BASE_SSR_DOCKER_DEV",
  "IMG_BASE_CSR_DOCKER_DEV",

  // ── Backend API Endpoints (Production) ──────────────────────────────────
  "BASE_API_URL_PROD",
  "IMG_BASE_SSR_PROD",
  "IMG_BASE_CSR_PROD",

  // ── Cookie TTL Configuration ────────────────────────────────────────────
  "COOKIE_ACCESS_TOKEN_MAX_AGE_SEC",
  "COOKIE_REFRESH_TOKEN_MAX_AGE_SEC",

  // ── JWT RS256 Public Key (Edge Verification) ────────────────────────────
  "JWT_PUBLIC_KEY",

  // ── SEO & Analytics (Pillar 7-B) ────────────────────────────────────────
  "NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION",
  "NEXT_PUBLIC_BING_SITE_VERIFICATION",
  "NEXT_PUBLIC_GA_MEASUREMENT_ID",
  "NEXT_PUBLIC_SITE_URL",

  // ── Logging ─────────────────────────────────────────────────────────────
  "LOG_DIR",
  "LOG_LEVEL",
];

export function validateEnvVars(): void {
  const missing: string[] = [];

  requiredEnvVars.forEach((envVar) => {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  });

  if (missing.length > 0) {
    logger.error("❌ Missing required environment variables", {
      missing: missing.join(", "),
    });
    process.exit(1);
  }

  logger.info("✅ All required environment variables are set");
}
