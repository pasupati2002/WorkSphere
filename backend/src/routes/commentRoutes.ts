
import { Router, Request, Response } from "express";
import pool from "../config/db";
import {
  authenticateToken,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";

const router = Router();

// ADD COMMENT TO A TASK
router.post(
  "/tasks/:taskId",
  authenticateToken,
  async (req: Request, res: Response) => {
    let client;
    let transactionStarted = false;

    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const organizationId = authenticatedReq.user!.organizationId;
      const userId = authenticatedReq.user!.userId;
      const { taskId } = req.params;
      const { content } = req.body;

      if (typeof content !== "string" || !content.trim()) {
        return res.status(400).json({
          success: false,
          message: "Comment content is required",
        });
      }

      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const taskResult = await client.query(
        `SELECT id FROM tasks
         WHERE id = $1 AND organization_id = $2`,
        [taskId, organizationId]
      );

      if (taskResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Task not found in your organization",
        });
      }

      const result = await client.query(
        `INSERT INTO task_comments (
          organization_id, task_id, user_id, content
        )
        VALUES ($1, $2, $3, $4)
        RETURNING *`,
        [organizationId, taskId, userId, content.trim()]
      );

      const comment = result.rows[0];

      await client.query(
        `INSERT INTO task_activity (
          organization_id, task_id, actor_id, action, details
        )
        VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [
          organizationId,
          taskId,
          userId,
          "comment_added",
          JSON.stringify({ commentId: comment.id }),
        ]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(201).json({
        success: true,
        message: "Comment added successfully",
        comment,
      });
    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Add comment error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to add comment",
      });
    } finally {
      client?.release();
    }
  }
);

// GET ALL COMMENTS FOR A TASK
router.get(
  "/tasks/:taskId",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const organizationId = authenticatedReq.user!.organizationId;
      const { taskId } = req.params;

      const result = await pool.query(
        `SELECT
          c.id,
          c.organization_id,
          c.task_id,
          c.user_id,
          c.content,
          c.created_at,
          c.updated_at,
          u.name AS author_name
        FROM task_comments c
        INNER JOIN users u ON c.user_id = u.id
        INNER JOIN tasks t ON c.task_id = t.id
        WHERE c.task_id = $1
          AND c.organization_id = $2
          AND t.organization_id = $2
        ORDER BY c.created_at ASC`,
        [taskId, organizationId]
      );

      return res.status(200).json({
        success: true,
        count: result.rows.length,
        comments: result.rows,
      });
    } catch (error) {
      console.error("Get comments error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve comments",
      });
    }
  }
);

// UPDATE YOUR OWN COMMENT
router.put(
  "/:commentId",
  authenticateToken,
  async (req: Request, res: Response) => {
    let client;
    let transactionStarted = false;

    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const organizationId = authenticatedReq.user!.organizationId;
      const userId = authenticatedReq.user!.userId;
      const { commentId } = req.params;
      const { content } = req.body;

      if (typeof content !== "string" || !content.trim()) {
        return res.status(400).json({
          success: false,
          message: "Comment content is required",
        });
      }

      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const existingResult = await client.query(
        `SELECT c.id, c.task_id, c.content
         FROM task_comments c
         INNER JOIN tasks t ON c.task_id = t.id
         WHERE c.id = $1
           AND c.organization_id = $2
           AND c.user_id = $3
           AND t.organization_id = $2
         FOR UPDATE OF c`,
        [commentId, organizationId, userId]
      );

      if (existingResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Comment not found or you are not its author",
        });
      }

      const existingComment = existingResult.rows[0];
      const newContent = content.trim();

      const result = await client.query(
        `UPDATE task_comments
         SET content = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
           AND organization_id = $3
           AND user_id = $4
         RETURNING *`,
        [newContent, commentId, organizationId, userId]
      );

      if (existingComment.content !== newContent) {
        await client.query(
          `INSERT INTO task_activity (
            organization_id, task_id, actor_id, action, details
          )
          VALUES ($1, $2, $3, $4, $5::jsonb)`,
          [
            organizationId,
            existingComment.task_id,
            userId,
            "comment_updated",
            JSON.stringify({ commentId }),
          ]
        );
      }

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(200).json({
        success: true,
        message: "Comment updated successfully",
        comment: result.rows[0],
      });
    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Update comment error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to update comment",
      });
    } finally {
      client?.release();
    }
  }
);

// DELETE YOUR OWN COMMENT
router.delete(
  "/:commentId",
  authenticateToken,
  async (req: Request, res: Response) => {
    let client;
    let transactionStarted = false;

    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const organizationId = authenticatedReq.user!.organizationId;
      const userId = authenticatedReq.user!.userId;
      const { commentId } = req.params;

      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const existingResult = await client.query(
        `SELECT c.id, c.task_id
         FROM task_comments c
         INNER JOIN tasks t ON c.task_id = t.id
         WHERE c.id = $1
           AND c.organization_id = $2
           AND c.user_id = $3
           AND t.organization_id = $2
         FOR UPDATE OF c`,
        [commentId, organizationId, userId]
      );

      if (existingResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Comment not found or you are not its author",
        });
      }

      const existingComment = existingResult.rows[0];

      await client.query(
        `DELETE FROM task_comments
         WHERE id = $1
           AND organization_id = $2
           AND user_id = $3`,
        [commentId, organizationId, userId]
      );

      await client.query(
        `INSERT INTO task_activity (
          organization_id, task_id, actor_id, action, details
        )
        VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [
          organizationId,
          existingComment.task_id,
          userId,
          "comment_deleted",
          JSON.stringify({ commentId }),
        ]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(200).json({
        success: true,
        message: "Comment deleted successfully",
        commentId,
      });
    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Delete comment error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to delete comment",
      });
    } finally {
      client?.release();
    }
  }
);

export default router;
