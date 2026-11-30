import { Worker, Job } from "bullmq";
import https from "node:https";
import { lookup } from "node:dns/promises";
import pool from "../config/db";
import { decryptWebhookSecret, signWebhookPayload } from "../integrations/webhookSecurity";
import { validateWebhookUrl, isPublicAddress } from "../integrations/webhookUrlValidation";
import { WEBHOOK_QUEUE, WebhookJobData } from "../queues/webhookQueue";
import redisConnection from "../config/redis";

function sendHttpsRequest(
  endpoint: string,
  body: string,
  headers: Record<string, string>
): Promise<{ status: number; responseBody: string }> {
  return new Promise(async (resolve, reject) => {
    try {
      const url = new URL(endpoint);
      const records = await lookup(url.hostname, { all: true, verbatim: true });

      if (
        records.length === 0 ||
        records.some((record) => !isPublicAddress(record.address, record.family))
      ) {
        throw new Error("Webhook hostname resolved to a private or reserved IP address.");
      }

      const selected = records[0];

      const request = https.request(
        {
          protocol: "https:",
          hostname: url.hostname,
          port: 443,
          path: `${url.pathname}${url.search}`,
          method: "POST",
          headers: {
            ...headers,
            "Content-Length": Buffer.byteLength(body),
          },
          timeout: 5000,
          // Pin the connection to the address checked during validation.
          lookup: ((_hostname: string, _options: unknown, callback: (error: NodeJS.ErrnoException | null, address: string, family: number) => void) => {
            callback(null, selected.address, selected.family);
          }) as never,
          servername: url.hostname,
        },
        (response) => {
          let responseBody = "";

          response.on("data", (chunk: Buffer | string) => {
            if (responseBody.length < 4096) {
              responseBody += chunk.toString().slice(0, 4096 - responseBody.length);
            }
          });

          response.on("end", () => {
            const status = response.statusCode ?? 0;
            if (status >= 200 && status < 300) {
              resolve({ status, responseBody });
            } else {
              reject(new Error(`Webhook endpoint returned HTTP ${status}: ${responseBody}`));
            }
          });
        }
      );

      request.on("timeout", () => request.destroy(new Error("Webhook request timed out.")));
      request.on("error", reject);
      request.end(body);
    } catch (error) {
      reject(error);
    }
  });
}

async function deliverWebhook(job: Job<WebhookJobData>): Promise<void> {
  const { webhookId, organizationId, eventId, eventType, payload } = job.data;
  const attemptNumber = job.attemptsMade + 1;

  const result = await pool.query(
    `SELECT endpoint_url, encrypted_secret, secret_iv, secret_auth_tag
     FROM organization_webhooks
     WHERE id = $1 AND organization_id = $2 AND is_active = TRUE`,
    [webhookId, organizationId]
  );

  if (result.rowCount !== 1) {
    throw new Error("Webhook does not exist, is inactive, or is outside the organization.");
  }

  const webhook = result.rows[0];
  const endpoint = await validateWebhookUrl(webhook.endpoint_url);
  const secret = decryptWebhookSecret(
    webhook.encrypted_secret,
    webhook.secret_iv,
    webhook.secret_auth_tag
  );

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const rawBody = JSON.stringify({
    id: eventId,
    type: eventType,
    createdAt: new Date().toISOString(),
    data: payload,
  });

  const signature = signWebhookPayload(secret, timestamp, rawBody);

  try {
    const response = await sendHttpsRequest(endpoint, rawBody, {
      "Content-Type": "application/json",
      "User-Agent": "WorkSphere-Webhooks/1.0",
      "X-WorkSphere-Event": eventType,
      "X-WorkSphere-Delivery": eventId,
      "X-WorkSphere-Timestamp": timestamp,
      "X-WorkSphere-Signature": `sha256=${signature}`,
    });

    await pool.query(
      `INSERT INTO webhook_deliveries
       (webhook_id, event_id, event_type, attempt_number,
        response_status, response_body, delivered_at, next_attempt_at)
       VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, NULL)
       ON CONFLICT (webhook_id, event_id, attempt_number)
       DO UPDATE SET response_status = EXCLUDED.response_status,
                     response_body = EXCLUDED.response_body,
                     delivered_at = EXCLUDED.delivered_at,
                     error_message = NULL,
                     next_attempt_at = NULL`,
      [webhookId, eventId, eventType, attemptNumber, response.status, response.responseBody]
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown webhook delivery error.";

    await pool.query(
      `INSERT INTO webhook_deliveries
       (webhook_id, event_id, event_type, attempt_number, error_message, next_attempt_at)
       VALUES ($1, $2, $3, $4, $5,
               CASE WHEN $4 < 5
                    THEN CURRENT_TIMESTAMP + (LEAST(300, 2 ^ $4) * INTERVAL '1 second')
                    ELSE NULL END)
       ON CONFLICT (webhook_id, event_id, attempt_number)
       DO UPDATE SET error_message = EXCLUDED.error_message,
                     next_attempt_at = EXCLUDED.next_attempt_at`,
      [webhookId, eventId, eventType, attemptNumber, message.slice(0, 2000)]
    );

    throw error;
  }
}

export const webhookWorker = new Worker<WebhookJobData>(
  WEBHOOK_QUEUE,
  deliverWebhook,
  {
    connection: redisConnection,
    concurrency: 5,
  }
);

webhookWorker.on("failed", (job, error) => {
  console.error(`Webhook delivery ${job?.id ?? "unknown"} failed:`, error.message);
});

webhookWorker.on("completed", (job) => {
  console.log(`Webhook delivery ${job.id} completed.`);
});