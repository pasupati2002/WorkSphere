import { Worker, Job } from "bullmq";
import redisConnection from "../config/redis";
import { NOTIFICATION_QUEUE } from "../queues/notificationQueue";
import { getDeadLetterQueue } from "../queues/deadLetterQueue";
import pool from "../config/db";
import { getSocketServer } from "../socket";
import { emitToUser } from "../realtime";

export interface NotificationJobData {
  organizationId: string;
  recipientId: string;
  type: string;
  message: string;
  idempotencyKey: string;
  metadata?: Record<string, unknown>;
}

export const notificationWorker = new Worker<NotificationJobData>(
  NOTIFICATION_QUEUE,
  async (job: Job<NotificationJobData>) => {
    const {
      organizationId,
      recipientId,
      type,
      message,
      idempotencyKey,
      metadata = {},
    } = job.data;

    if (
      !organizationId ||
      !recipientId ||
      !type ||
      type.length > 80 ||
      !message?.trim() ||
      !idempotencyKey ||
      idempotencyKey.length > 200
    ) {
      throw new Error("Notification job contains missing or invalid fields.");
    }

    if (
      typeof metadata !== "object" ||
      metadata === null ||
      Array.isArray(metadata)
    ) {
      throw new Error("Notification metadata must be a JSON object.");
    }

    const result = await pool.query(
      `INSERT INTO notifications (
         organization_id,
         recipient_id,
         notification_type,
         message,
         idempotency_key,
         metadata
       )
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (organization_id, idempotency_key)
       DO NOTHING
       RETURNING id, notification_type, message, metadata, created_at`,
      [
        organizationId,
        recipientId,
        type,
        message,
        idempotencyKey,
        JSON.stringify(metadata),
      ]
    );

    if (result.rowCount === 0) {
      return { persisted: true, duplicate: true };
    }

    const io = getSocketServer();
    if (io) {
      emitToUser(io, recipientId, "notification:created", {
        id: result.rows[0].id,
        type: result.rows[0].notification_type,
        message: result.rows[0].message,
        metadata: result.rows[0].metadata,
        createdAt: result.rows[0].created_at,
      });
    }

    console.log("Notification saved:", {
      jobId: job.id,
      notificationId: result.rows[0].id,
      organizationId,
      recipientId,
      type,
    });

    return {
      persisted: true,
      duplicate: false,
      notificationId: result.rows[0].id,
    };
  },
  {
    connection: redisConnection,
    concurrency: 5,
  }
);

notificationWorker.on("completed", (job) => {
  console.log(`Notification job ${job.id} completed.`);
});

notificationWorker.on("failed", async (job, error) => {
  console.error(
    `Notification job ${job?.id ?? "unknown"} failed:`,
    error.message
  );

  if (!job) {
    return;
  }

  const configuredAttempts = Number(job.opts.attempts ?? 1);

  if (job.attemptsMade < configuredAttempts) {
    return;
  }

  try {
    const deadLetterQueue = await getDeadLetterQueue();
    const deadLetterJobId = `dead-letter-${job.id}`;

    await deadLetterQueue.add(
      "notification-permanently-failed",
      {
        originalJobId: String(job.id),
        originalJobName: job.name,
        originalData: job.data,
        failedReason: error.message,
        attemptsMade: job.attemptsMade,
        failedAt: new Date().toISOString(),
      },
      {
        jobId: deadLetterJobId,
      }
    );

    console.error(
      `Notification job ${job.id} moved to dead-letter queue after ${job.attemptsMade} attempts.`
    );
  } catch (deadLetterError) {
    console.error(
      `Unable to move notification job ${job.id} to dead-letter queue:`,
      deadLetterError instanceof Error
        ? deadLetterError.message
        : deadLetterError
    );
  }
});

notificationWorker.on("error", (error) => {
  console.error("Notification worker error:", error.message);
});