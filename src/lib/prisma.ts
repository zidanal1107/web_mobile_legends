import { PrismaClient } from "@prisma/client";
import { PrismaTiDBCloud } from "@tidbcloud/prisma-adapter";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const log: Array<'warn' | 'error'> = process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"];

  // Mode default: koneksi TCP biasa (LOCAL MySQL/MariaDB, atau TiDB lewat public endpoint).
  // Set DATABASE_ADAPTER=tidb untuk memakai TiDB Cloud Serverless Driver via HTTPS.
  // Ini direkomendasikan di Vercel karena tidak perlu connection pool / IP allowlist.
  if (process.env.DATABASE_ADAPTER === "tidb") {
    const url = process.env.TIDB_SERVERLESS_URL || process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_ADAPTER=tidb memerlukan TIDB_SERVERLESS_URL atau DATABASE_URL");
    }
    return new PrismaClient({ adapter: new PrismaTiDBCloud({ url }), log });
  }

  return new PrismaClient({ log });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
