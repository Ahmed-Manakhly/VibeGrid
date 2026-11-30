import { prisma } from "@/shared/infrastructure/prisma";
import { PrismaOutboxRepository } from "@/modules/outbox/infrastructure/PrismaOutboxRepository";
import { OutboxRelayWorker } from "./OutboxRelayWorker";
import { EnvConfigRepository } from "@/modules/config/infrastructure/EnvConfigRepository";

async function main() {
  const rabbitUrl = EnvConfigRepository.getRabbitMqUrl();
  const outboxConfig = EnvConfigRepository.getOutboxConfig();

  const outboxRepo = new PrismaOutboxRepository(prisma);
  const worker = new OutboxRelayWorker(outboxRepo, {
    rabbitUrl,
    exchangeName: "domain.events",
    pollIntervalMs: outboxConfig.pollIntervalMs,
    batchSize: outboxConfig.batchSize,
    maxAttempts: outboxConfig.maxAttempts,
  });

  await worker.start();

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}. Shutting down Outbox Relay Worker...`);
    await worker.stop();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("Fatal error starting Outbox Relay Worker:", err);
  process.exit(1);
});
