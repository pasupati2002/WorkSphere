import { randomUUID } from "node:crypto";
import pool from "../config/db";
import { getWebhookQueue } from "../queues/webhookQueue";

export type WorkSphereWebhookEvent =
  | "task.created"
  | "task.updated"
  | "task.deleted";

export async function enqueueOrganizationWebhookEvent(
  organizationId: string,
  eventType: WorkSphereWebhookEvent,
  payload: Record<string, unknown>
): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT id
       FROM organization_webhooks
       WHERE organization_id = $1
         AND is_active = TRUE
         AND $2 = ANY(subscribed_events)`,
      [organizationId, eventType]
    );

    if (result.rows.length === 0) return;

    const eventId = randomUUID();
    const queue = await getWebhookQueue();

    const deliveries = result.rows.map((webhook) =>
      queue.add(
        "deliver-webhook",
        {
          webhookId: webhook.id,
          organizationId,
          eventId,
          eventType,
          payload,
        },
        {
          jobId: `webhook-${webhook.id}-${eventId}`,
        }
      )
    );

    const outcomes = await Promise.allSettled(deliveries);
    const failed = outcomes.filter((outcome) => outcome.status === "rejected");

    if (failed.length > 0) {
      console.error(
        `${failed.length} webhook delivery job(s) could not be queued for ${eventType}.`
      );
    }
  } catch (error) {
    console.error(
      `Unable to queue ${eventType} webhook deliveries:`,
      error instanceof Error ? error.message : error
    );
  }
}