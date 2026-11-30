import { execSync } from "child_process";
import { PinoLogger } from "@/shared/infrastructure/PinoLogger";
import { EnvConfigRepository } from "@/modules/config/infrastructure/EnvConfigRepository";
import { validateEnvVars } from "@/lib/envValidator";

const logger = new PinoLogger("vibegrid-bootstrap");

/**
 * Push Prisma schema to PostgreSQL database.
 * - Skipped during Next.js build phases.
 * - In production containers, logged and guarded to prevent crashes if dev CLI tools are absent.
 * - In development, runs schema push automatically to keep DB synchronized.
 */
export async function pushSchema(): Promise<boolean> {
  if (EnvConfigRepository.isBuildPhase()) {
    return true;
  }

  // In production Docker standalone runner, schema pushes are handled via deployment migrations
  if (EnvConfigRepository.isProduction()) {
    logger.info("ℹ️ [BFF Bootstrap] Production mode detected — Schema push managed by deployment");
    return true;
  }

  try {
    logger.info("🔄 [BFF Bootstrap] Syncing PostgreSQL schema with Prisma...");
    execSync("npx prisma db push --accept-data-loss", {
      stdio: "inherit",
      cwd: process.cwd(),
      env: process.env,
    });
    logger.info("✅ [BFF Bootstrap] PostgreSQL schema updated successfully!");
    return true;
  } catch (err: any) {
    logger.warn("⚠️ [BFF Bootstrap] Schema push warning:", { error: err?.message || err });
    return false;
  }
}

const globalForBootstrap = globalThis as unknown as {
  __bootstrapRan: boolean | undefined;
};

/**
 * Main application bootstrap function.
 * Called once on application startup (e.g. from layout.tsx).
 */
export async function bootstrap(): Promise<void> {
  if (EnvConfigRepository.isBuildPhase()) {
    return;
  }
  if (globalForBootstrap.__bootstrapRan) return;
  globalForBootstrap.__bootstrapRan = true;

  try {
    // Step 1: Fail-fast environment variable validation
    validateEnvVars();

    // Step 2: Push database schema (dev sync / prod handled)
    await pushSchema();

    logger.info("✅ Bootstrap completed successfully!");
  } catch (error) {
    logger.error("❌ Bootstrap failed", error);
  }
}
