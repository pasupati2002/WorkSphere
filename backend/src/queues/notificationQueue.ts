import { Queue } from "bullmq";
import { NotificationJobData } from "../workers/notificationWorker";

export const NOTIFICATION_QUEUE = "worksphere-notifications";

let notificationQueue: Queue<NotificationJobData> | null = null;

export async function getNotificationQueue(): Promise<Queue<NotificationJobData>> {
  if (!notificationQueue) {
    const { default: redisConnection } = await import("../config/redis.js");

    notificationQueue = new Queue<NotificationJobData>(NOTIFICATION_QUEUE, {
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

  return notificationQueue;
}

export async function closeNotificationQueue(): Promise<void> {
  if (notificationQueue) {
    await notificationQueue.close();
    notificationQueue = null;
  }
}
