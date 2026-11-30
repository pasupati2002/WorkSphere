import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getNotificationQueue, closeNotificationQueue } from "../src/queues/notificationQueue";
import { getDeadLetterQueue, closeDeadLetterQueue } from "../src/queues/deadLetterQueue";
import { notificationWorker } from "../src/workers/notificationWorker";
import redisConnection from "../src/config/redis";

describe("Notification worker retry and dead-letter recovery", () => {
  it("retries an invalid job three times and moves it to the dead-letter queue", async () => {
    const jobId = `retry-test-${randomUUID()}`;
    const deadLetterJobId = `dead-letter-${jobId}`;
    const queue = await getNotificationQueue();
    const deadLetterQueue = await getDeadLetterQueue();

    try {
      await queue.add(
        "retry-test-invalid-notification",
        {
          organizationId: randomUUID(),
          recipientId: randomUUID(),
          type: "test",
          message: "",
          idempotencyKey: randomUUID(),
        },
        {
          jobId,
          attempts: 3,
          backoff: { type: "fixed", delay: 100 },
          removeOnFail: false,
        }
      );

      const deadline = Date.now() + 20000;
      let deadLetterJob = null;

      while (Date.now() < deadline) {
        deadLetterJob = await deadLetterQueue.getJob(deadLetterJobId);
        if (deadLetterJob) break;
        await new Promise((resolve) => setTimeout(resolve, 250));
      }

      assert.ok(deadLetterJob, "Job should reach the dead-letter queue");
      assert.equal(deadLetterJob.data.originalJobId, jobId);
      assert.equal(deadLetterJob.data.attemptsMade, 3);
      assert.match(deadLetterJob.data.failedReason, /invalid fields/i);

      const failedJob = await queue.getJob(jobId);
      assert.ok(failedJob, "Original failed job should be retained");
      assert.equal(failedJob.attemptsMade, 3);
      assert.equal(await failedJob.getState(), "failed");
    } finally {
      const originalJob = await queue.getJob(jobId);
      if (originalJob) await originalJob.remove();

      const deadLetterJob = await deadLetterQueue.getJob(deadLetterJobId);
      if (deadLetterJob) await deadLetterJob.remove();

      await notificationWorker.close();
      await closeNotificationQueue();
      await closeDeadLetterQueue();
      await redisConnection.quit().catch(() => undefined);
    }
  });
});
