// lib/prisma.ts
import { PrismaClient } from "@prisma/client";
import { EnvConfigRepository } from "@/modules/config/infrastructure/EnvConfigRepository";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma || new PrismaClient();

if (!EnvConfigRepository.isProduction()) globalForPrisma.prisma = prisma;
