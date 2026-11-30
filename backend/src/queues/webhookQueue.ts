import { Queue } from "bullmq";

export const WEBHOOK_QUEUE = "worksphere-webhooks";

export interface WebhookJobData {
  webhookId: string;
  organizationId: string;
  eventId: string;
  eventType: string;
  payload: Record<string, unknown>;
}

let webhookQueue: Queue<WebhookJobData> | null = null;

export async function getWebhookQueue(): Promise<Queue<WebhookJobData>> {
  if (!webhookQueue) {
    const { default: redisConnection } = await import("../config/redis.js");

    webhookQueue = new Queue<WebhookJobData>(WEBHOOK_QUEUE, {
      connection: redisConnection,
      defaultJobOptions: {
        attempts: 5,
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

  return webhookQueue;
}

export async function closeWebhookQueue(): Promise<void> {
  if (webhookQueue) {
    await webhookQueue.close();
    webhookQueue = null;
  }
}