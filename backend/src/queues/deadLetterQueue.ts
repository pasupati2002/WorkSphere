import { Queue } from "bullmq";
import type { NotificationJobData } from "../workers/notificationWorker";

export const DEAD_LETTER_QUEUE = "worksphere-notifications-dead-letter";

export interface DeadLetterJobData {
  originalJobId: string;
  originalJobName: string;
  originalData: NotificationJobData;
  failedReason: string;
  attemptsMade: number;
  failedAt: string;
}

let deadLetterQueue: Queue<DeadLetterJobData> | null = null;

export async function getDeadLetterQueue(): Promise<Queue<DeadLetterJobData>> {
  if (!deadLetterQueue) {
    const { default: redisConnection } = await import("../config/redis.js");

    deadLetterQueue = new Queue<DeadLetterJobData>(DEAD_LETTER_QUEUE, {
      connection: redisConnection,
      defaultJobOptions: {
        removeOnComplete: false,
        removeOnFail: false,
      },
    });
  }

  return deadLetterQueue;
}

export async function closeDeadLetterQueue(): Promise<void> {
  if (deadLetterQueue) {
    await deadLetterQueue.close();
    deadLetterQueue = null;
  }
}