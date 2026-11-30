import { Router } from "express";
import { randomBytes } from "node:crypto";
import pool from "../config/db";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";
import { encryptWebhookSecret } from "../integrations/webhookSecurity";
import { validateWebhookUrl } from "../integrations/webhookUrlValidation";

const router = Router();

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ALLOWED_EVENTS = [
  "task.created",
  "task.updated",
  "task.deleted",
];

router.use(authenticateToken, authorizeRoles("owner", "admin"));

// Register a webhook. The signing secret is returned only once.
router.post("/", async (req, res) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const createdBy = authenticatedReq.user!.userId;

    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const endpointUrl = typeof req.body.endpointUrl === "string"
      ? req.body.endpointUrl.trim()
      : "";
    const events = req.body.events ?? ALLOWED_EVENTS;

    if (!name || name.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Webhook name must contain between 1 and 120 characters.",
      });
    }

    if (
      !Array.isArray(events) ||
      events.length === 0 ||
      events.some((event: unknown) =>
        typeof event !== "string" || !ALLOWED_EVENTS.includes(event)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Select one or more supported webhook events.",
        supportedEvents: ALLOWED_EVENTS,
      });
    }

    const validatedUrl = await validateWebhookUrl(endpointUrl);
    const secret = randomBytes(32).toString("hex");
    const encrypted = encryptWebhookSecret(secret);

    const result = await pool.query(
      `INSERT INTO organization_webhooks
       (organization_id, name, endpoint_url, encrypted_secret,
        secret_iv, secret_auth_tag, subscribed_events, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, name, endpoint_url, subscribed_events, is_active, created_at`,
      [
        organizationId,
        name,
        validatedUrl,
        encrypted.encryptedSecret,
        encrypted.iv,
        encrypted.authTag,
        events,
        createdBy,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Webhook registered. Save the signing secret now; it cannot be retrieved later.",
      webhook: result.rows[0],
      signingSecret: secret,
    });
  } catch (error) {
    console.error("Create webhook error:", error);
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to register webhook.",
    });
  }
});

// List this organization's webhook registrations.
router.get("/", async (req, res) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;

    const result = await pool.query(
      `SELECT id, name, endpoint_url, subscribed_events, is_active,
              created_at, updated_at
       FROM organization_webhooks
       WHERE organization_id = $1
       ORDER BY created_at DESC`,
      [organizationId]
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      webhooks: result.rows,
    });
  } catch (error) {
    console.error("List webhooks error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve webhooks.",
    });
  }
});

// View delivery attempts for one organization's webhook.
router.get("/:id/deliveries", async (req, res) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const webhookId = req.params.id;

    if (!UUID_PATTERN.test(webhookId)) {
      return res.status(400).json({ success: false, message: "Invalid webhook ID." });
    }

    const result = await pool.query(
      `SELECT d.id, d.event_id, d.event_type, d.attempt_number,
              d.response_status, d.response_body, d.error_message,
              d.delivered_at, d.next_attempt_at, d.created_at
       FROM webhook_deliveries d
       INNER JOIN organization_webhooks w ON w.id = d.webhook_id
       WHERE d.webhook_id = $1 AND w.organization_id = $2
       ORDER BY d.created_at DESC
       LIMIT 100`,
      [webhookId, organizationId]
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      deliveries: result.rows,
    });
  } catch (error) {
    console.error("Webhook delivery history error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve webhook delivery history.",
    });
  }
});

// Activate or deactivate a webhook.
router.patch("/:id", async (req, res) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;

    if (!UUID_PATTERN.test(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid webhook ID." });
    }

    if (typeof req.body.isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    const result = await pool.query(
      `UPDATE organization_webhooks
       SET is_active = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND organization_id = $2
       RETURNING id, name, endpoint_url, subscribed_events, is_active, updated_at`,
      [req.params.id, organizationId, req.body.isActive]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Webhook not found.",
      });
    }

    return res.status(200).json({
      success: true,
      webhook: result.rows[0],
    });
  } catch (error) {
    console.error("Update webhook error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update webhook.",
    });
  }
});

// Permanently remove a webhook registration and its delivery history.
router.delete("/:id", async (req, res) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;

    if (!UUID_PATTERN.test(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid webhook ID." });
    }

    const result = await pool.query(
      `DELETE FROM organization_webhooks
       WHERE id = $1 AND organization_id = $2
       RETURNING id`,
      [req.params.id, organizationId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Webhook not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Webhook registration deleted.",
    });
  } catch (error) {
    console.error("Delete webhook error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete webhook.",
    });
  }
});

export default router;