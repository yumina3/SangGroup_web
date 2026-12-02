import { PrismaPg } from "@prisma/adapter-pg";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { PrismaClient } from "../src/generated/prisma/client.ts";

try { process.loadEnvFile?.(".env"); } catch {}

const databaseUrl = process.env.DATABASE_URL;
const redisUrl = process.env.REDIS_URL;
if (!databaseUrl || !redisUrl) {
  console.error("DATABASE_URL dan REDIS_URL wajib diisi.");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
const queue = new Queue("notifications", { connection });

try {
  const pending = await prisma.notification.findMany({
    where: { status: "pending", attempts: { lt: 5 } },
    orderBy: { createdAt: "asc" },
    take: 500,
    select: { id: true },
  });
  for (const item of pending) {
    await queue.add("deliver", { notificationId: item.id }, {
      jobId: `notification:${item.id}`,
      attempts: 5,
      backoff: { type: "exponential", delay: 5000 },
    });
  }
  console.log(`${pending.length} notifikasi PENDING dimasukkan ke antrean.`);
} finally {
  await queue.close();
  await connection.quit();
  await prisma.$disconnect();
}
