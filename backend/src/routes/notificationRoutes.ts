import { Router, Response } from "express";
import pool from "../config/db";
import {
  authenticateToken,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";

const router = Router();

router.get("/", authenticateToken, async (req, res: Response) => {
  const authenticatedReq = req as AuthenticatedRequest;
  const user = authenticatedReq.user!;

  const limit = Number(req.query.limit ?? 20);
  const offset = Number(req.query.offset ?? 0);
  const unreadFilter = req.query.unread;

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !Number.isInteger(offset) ||
    offset < 0
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid pagination parameters.",
    });
    return;
  }

  if (
    unreadFilter !== undefined &&
    unreadFilter !== "true" &&
    unreadFilter !== "false"
  ) {
    res.status(400).json({
      success: false,
      message: "The unread filter must be true or false.",
    });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT
         id,
         notification_type,
         message,
         metadata,
         read_at,
         created_at
       FROM notifications
       WHERE organization_id = $1
         AND recipient_id = $2
         AND (
           $3::boolean IS NULL
           OR (read_at IS NULL) = $3
         )
       ORDER BY created_at DESC
       LIMIT $4 OFFSET $5`,
      [
        user.organizationId,
        user.userId,
        unreadFilter === undefined ? null : unreadFilter === "true",
        limit,
        offset,
      ]
    );

    res.status(200).json({
      success: true,
      notifications: result.rows,
      pagination: {
        limit,
        offset,
        returned: result.rowCount,
      },
    });
  } catch (error) {
    console.error("Notification retrieval failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve notifications.",
    });
  }
});

router.patch("/:id/read", authenticateToken, async (req, res: Response) => {
  const authenticatedReq = req as AuthenticatedRequest;
  const user = authenticatedReq.user!;
  const notificationId = req.params.id;

  if (
    typeof notificationId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      notificationId
    )
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid notification ID.",
    });
    return;
  }

  try {
    const result = await pool.query(
      `UPDATE notifications
       SET read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
       WHERE id = $1
         AND organization_id = $2
         AND recipient_id = $3
       RETURNING id, notification_type, message, read_at, created_at`,
      [
        notificationId,
        user.organizationId,
        user.userId,
      ]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      notification: result.rows[0],
    });
  } catch (error) {
    console.error("Mark notification as read failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update notification.",
    });
  }
});

export default router;