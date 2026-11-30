import { Queue } from "bullmq";

export const EMAIL_QUEUE = "worksphere-emails";

export interface EmailJobData {
  organizationId: string;
  recipientId: string;
  taskId: string;
  taskTitle: string;
}

let emailQueue: Queue<EmailJobData> | null = null;

export async function getEmailQueue(): Promise<Queue<EmailJobData>> {
  if (!emailQueue) {
    const { default: redisConnection } = await import("../config/redis.js");

    emailQueue = new Queue<EmailJobData>(EMAIL_QUEUE, {
      connection: redisConnection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: {
          age: 86400,
          count: 1000,
        },
        removeOnFail: false,
      },
    });
  }

  return emailQueue;
}

export async function closeEmailQueue(): Promise<void> {
  if (emailQueue) {
    await emailQueue.close();
    emailQueue = null;
  }
}
