import dotenv from "dotenv";
import app from "./app";
import { notificationWorker } from "./workers/notificationWorker";
import { emailWorker } from "./workers/emailWorker";
import { closeNotificationQueue } from "./queues/notificationQueue";
import { closeEmailQueue } from "./queues/emailQueue";
import { closeDeadLetterQueue } from "./queues/deadLetterQueue";
import redisConnection from "./config/redis";
import pool from "./config/db";
import { initializeSocket } from "./socket";
import { webhookWorker } from "./workers/webhookWorker";
import { closeWebhookQueue } from "./queues/webhookQueue";

dotenv.config();

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`WorkSphere API running at http://localhost:${PORT}`);
});

const io = initializeSocket(server);
app.set("io", io);

let isShuttingDown = false;

function shutdown(signal: string): void {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.log(`${signal} received. Starting graceful shutdown...`);

  server.close(async (serverError) => {
    let shutdownFailed = Boolean(serverError);

    if (serverError) {
      console.error("HTTP server shutdown error:", serverError.message);
    }

    const resources: [string, () => Promise<unknown>][] = [
      ["Socket.IO server", () => io.close()],
      ["Notification worker", () => notificationWorker.close()],
      ["Email worker", () => emailWorker.close()],
      ["Webhook worker", () => webhookWorker.close()],
      ["Email queue", () => closeEmailQueue()],
      ["Webhook queue", () => closeWebhookQueue()],
      ["Notification queue", () => closeNotificationQueue()],
      ["Dead-letter queue", () => closeDeadLetterQueue()],
      ["Redis connection", () => redisConnection.quit()],
      ["PostgreSQL pool", () => pool.end()],
    ];

    for (const [name, closeResource] of resources) {
      try {
        await closeResource();
        console.log(`${name} closed.`);
      } catch (error) {
        shutdownFailed = true;
        console.error(
          `Failed to close ${name}:`,
          error instanceof Error ? error.message : error
        );
      }
    }

    console.log("Graceful shutdown finished.");
    process.exitCode = shutdownFailed ? 1 : 0;
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));