
import { Router, Response } from "express";
import pool from "../config/db";
import { getNotificationQueue } from "../queues/notificationQueue";
import { getEmailQueue } from "../queues/emailQueue";
import { enqueueOrganizationWebhookEvent } from "../integrations/webhookEventService";
import type { Server } from "socket.io";
import { emitToOrganization } from "../realtime";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";

const router = Router();

// POST /api/tasks
// Create a task and record its creation activity.
router.post(
  "/",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    const client = await pool.connect();

    try {
      const {
        projectId,
        title,
        description,
        status,
        priority,
        assignedTo,
        dueDate,
      } = req.body;

      const organizationId = req.user!.organizationId;
      const actorId = req.user!.userId;

      if (
        !projectId ||
        typeof title !== "string" ||
        !title.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Project ID and task title are required",
        });
      }

      const validStatuses = [
        "todo",
        "in_progress",
        "review",
        "completed",
      ];

      const validPriorities = [
        "low",
        "medium",
        "high",
        "urgent",
      ];

      const taskStatus = status || "todo";
      const taskPriority = priority || "medium";

      if (!validStatuses.includes(taskStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status",
        });
      }

      if (!validPriorities.includes(taskPriority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority",
        });
      }

      await client.query("BEGIN");

      const projectResult = await client.query(
        `SELECT id
         FROM projects
         WHERE id = $1 AND organization_id = $2`,
        [projectId, organizationId]
      );

      if (projectResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Project not found in your organization",
        });
      }

      if (assignedTo) {
        const assigneeResult = await client.query(
          `SELECT id
           FROM users
           WHERE id = $1 AND organization_id = $2`,
          [assignedTo, organizationId]
        );

        if (assigneeResult.rows.length === 0) {
          await client.query("ROLLBACK");

          return res.status(400).json({
            success: false,
            message:
              "Assigned user does not belong to your organization",
          });
        }
      }

      const result = await client.query(
        `INSERT INTO tasks (
            organization_id,
            project_id,
            title,
            description,
            status,
            priority,
            assigned_to,
            due_date
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          organizationId,
          projectId,
          title.trim(),
          description || null,
          taskStatus,
          taskPriority,
          assignedTo || null,
          dueDate || null,
        ]
      );

      const task = result.rows[0];

      await client.query(
        `INSERT INTO task_activity (
            organization_id,
            task_id,
            actor_id,
            action,
            details
         )
         VALUES ($1, $2, $3, $4, $5)`,
        [
          organizationId,
          task.id,
          actorId,
          "task_created",
          JSON.stringify({
            title: task.title,
            status: task.status,
            priority: task.priority,
          }),
        ]
      );

      await client.query("COMMIT");

      const io = req.app.get("io") as Server | undefined;
      if (io) {
        emitToOrganization(io, organizationId, "task:created", { task });
      }

      if (task.assigned_to && task.assigned_to !== actorId) {
        try {
          await (await getNotificationQueue()).add(
            "task-assigned",
            {
              organizationId,
              recipientId: task.assigned_to,
              type: "task_assigned",
              message: `You have been assigned a task: ${task.title}`,
              idempotencyKey: `task-assigned-${task.id}-${task.assigned_to}`,
              metadata: {
                taskId: task.id,
                projectId: task.project_id,
                taskTitle: task.title,
              },
            },
            {
              jobId: `task-assigned-${task.id}-${task.assigned_to}`,
            }
          );
        } catch (queueError) {
          console.error("Unable to queue task assignment notification:", queueError);
        }
      }

      if (task.assigned_to && task.assigned_to !== actorId) {
        try {
          await (await getEmailQueue()).add(
            "task-assignment-email",
            {
              organizationId,
              recipientId: task.assigned_to,
              taskId: task.id,
              taskTitle: task.title,
            },
            {
              jobId: `task-assigned-email-${task.id}-${task.assigned_to}`,
            }
          );
        } catch (emailQueueError) {
          console.error("Unable to queue task assignment email:", emailQueueError);
        }
      }
      return res.status(201).json({
        success: true,
        message: "Task created successfully",
        task,
      });
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Task creation rollback error:", rollbackError);
      }

      console.error("Task creation error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to create task",
      });
    } finally {
      client.release();
    }
  }
);

// GET /api/tasks
// Retrieve tasks belonging to the authenticated organization.
router.get(
  "/",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const organizationId = req.user!.organizationId;

      const result = await pool.query(
        `SELECT
            t.*,
            u.name AS assignee_name,
            p.name AS project_name
         FROM tasks t
         LEFT JOIN users u ON t.assigned_to = u.id
         LEFT JOIN projects p ON t.project_id = p.id
         WHERE t.organization_id = $1
         ORDER BY t.created_at DESC`,
        [organizationId]
      );

      return res.status(200).json({
        success: true,
        count: result.rows.length,
        tasks: result.rows,
      });
    } catch (error) {
      console.error("Task retrieval error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve tasks",
      });
    }
  }
);

// GET /api/tasks/activity/all
// Retrieve organization-wide activity, including deleted tasks.
router.get(
  "/activity/all",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const organizationId = req.user!.organizationId;

      const result = await pool.query(
        `SELECT
            ta.id,
            ta.task_id,
            ta.actor_id,
            ta.action,
            ta.details,
            ta.created_at,
            u.name AS actor_name
         FROM task_activity ta
         LEFT JOIN users u ON ta.actor_id = u.id
         WHERE ta.organization_id = $1
         ORDER BY ta.created_at DESC, ta.id DESC
         LIMIT 100`,
        [organizationId]
      );

      return res.status(200).json({
        success: true,
        count: result.rows.length,
        activities: result.rows,
      });
    } catch (error) {
      console.error("Organization activity retrieval error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve organization activity",
      });
    }
  }
);

// GET /api/tasks/:id/activity
// Retrieve activity for a specific existing task.
router.get(
  "/:id/activity",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const organizationId = req.user!.organizationId;

      const taskResult = await pool.query(
        `SELECT id
         FROM tasks
         WHERE id = $1 AND organization_id = $2`,
        [id, organizationId]
      );

      if (taskResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      const result = await pool.query(
        `SELECT
            ta.id,
            ta.task_id,
            ta.actor_id,
            ta.action,
            ta.details,
            ta.created_at,
            u.name AS actor_name
         FROM task_activity ta
         LEFT JOIN users u ON ta.actor_id = u.id
         WHERE ta.task_id = $1
           AND ta.organization_id = $2
         ORDER BY ta.created_at DESC, ta.id DESC
         LIMIT 50`,
        [id, organizationId]
      );

      return res.status(200).json({
        success: true,
        count: result.rows.length,
        activities: result.rows,
      });
    } catch (error) {
      console.error("Task activity retrieval error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve task activity",
      });
    }
  }
);

// GET /api/tasks/:id
// Retrieve a specific task belonging to the authenticated organization.
router.get(
  "/:id",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const organizationId = req.user!.organizationId;

      const result = await pool.query(
        `SELECT
            t.*,
            u.name AS assignee_name,
            p.name AS project_name
         FROM tasks t
         LEFT JOIN users u ON t.assigned_to = u.id
         LEFT JOIN projects p ON t.project_id = p.id
         WHERE t.id = $1 AND t.organization_id = $2`,
        [id, organizationId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      return res.status(200).json({
        success: true,
        task: result.rows[0],
      });
    } catch (error) {
      console.error("Task retrieval error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve task",
      });
    }
  }
);

// PUT /api/tasks/:id
// Update a task using optimistic concurrency control.
router.put(
  "/:id",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    const client = await pool.connect();

    try {
      const { id } = req.params;
      const organizationId = req.user!.organizationId;
      const actorId = req.user!.userId;

      const {
        title,
        description,
        status,
        priority,
        assignedTo,
        dueDate,
        version,
      } = req.body;

      if (
        title !== undefined &&
        (typeof title !== "string" || !title.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Task title cannot be empty",
        });
      }

      if (
        version === undefined ||
        version === null ||
        !Number.isInteger(version) ||
        version < 1
      ) {
        return res.status(428).json({
          success: false,
          message: "A valid task version is required for updates",
        });
      }

      const validStatuses = [
        "todo",
        "in_progress",
        "review",
        "completed",
      ];

      const validPriorities = [
        "low",
        "medium",
        "high",
        "urgent",
      ];

      if (
        status !== undefined &&
        !validStatuses.includes(status)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status",
        });
      }

      if (
        priority !== undefined &&
        !validPriorities.includes(priority)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority",
        });
      }

      if (assignedTo) {
        const assigneeResult = await pool.query(
          `SELECT id
           FROM users
           WHERE id = $1 AND organization_id = $2`,
          [assignedTo, organizationId]
        );

        if (assigneeResult.rows.length === 0) {
          return res.status(400).json({
            success: false,
            message:
              "Assigned user does not belong to your organization",
          });
        }
      }

      await client.query("BEGIN");

      const existingResult = await client.query(
        `SELECT *
         FROM tasks
         WHERE id = $1 AND organization_id = $2
         FOR UPDATE`,
        [id, organizationId]
      );

      if (existingResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      const existingTask = existingResult.rows[0];

      if (existingTask.version !== version) {
        await client.query("ROLLBACK");

        return res.status(409).json({
          success: false,
          message: "Task has been modified by another user",
          currentVersion: existingTask.version,
        });
      }

      const updateResult = await client.query(
        `UPDATE tasks
         SET
            title = COALESCE($1, title),
            description = COALESCE($2, description),
            status = COALESCE($3, status),
            priority = COALESCE($4, priority),
            assigned_to = CASE WHEN $5::boolean THEN $6::uuid ELSE assigned_to END,
            due_date = COALESCE($7, due_date),
            version = version + 1,
            updated_at = CURRENT_TIMESTAMP
         WHERE id = $8
           AND organization_id = $9
           AND version = $10
         RETURNING *`,
        [
          title !== undefined ? title.trim() : null,
          description !== undefined ? description : null,
          status !== undefined ? status : null,
          priority !== undefined ? priority : null,
          assignedTo !== undefined,
          assignedTo !== undefined ? assignedTo : null,
          dueDate !== undefined ? dueDate : null,
          id,
          organizationId,
          version,
        ]
      );

      if (updateResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(409).json({
          success: false,
          message: "Task update conflict",
        });
      }

      const updatedTask = updateResult.rows[0];

      const changedFields: Record<string, unknown> = {};

      if (existingTask.title !== updatedTask.title) {
        changedFields.title = {
          from: existingTask.title,
          to: updatedTask.title,
        };
      }

      if (existingTask.description !== updatedTask.description) {
        changedFields.description = {
          from: existingTask.description,
          to: updatedTask.description,
        };
      }

      if (existingTask.status !== updatedTask.status) {
        changedFields.status = {
          from: existingTask.status,
          to: updatedTask.status,
        };
      }

      if (existingTask.priority !== updatedTask.priority) {
        changedFields.priority = {
          from: existingTask.priority,
          to: updatedTask.priority,
        };
      }

      if (existingTask.assigned_to !== updatedTask.assigned_to) {
        changedFields.assignedTo = {
          from: existingTask.assigned_to,
          to: updatedTask.assigned_to,
        };
      }

      if (
        String(existingTask.due_date || "") !==
        String(updatedTask.due_date || "")
      ) {
        changedFields.dueDate = {
          from: existingTask.due_date,
          to: updatedTask.due_date,
        };
      }

      if (Object.keys(changedFields).length > 0) {
        await client.query(
          `INSERT INTO task_activity (
              organization_id,
              task_id,
              actor_id,
              action,
              details
           )
           VALUES ($1, $2, $3, $4, $5)`,
          [
            organizationId,
            id,
            actorId,
            "task_updated",
            JSON.stringify({
              changedFields,
              previousVersion: existingTask.version,
              newVersion: updatedTask.version,
            }),
          ]
        );
      }

      await client.query("COMMIT");

      if (
        existingTask.assigned_to !== updatedTask.assigned_to &&
        updatedTask.assigned_to &&
        updatedTask.assigned_to !== actorId
      ) {
        const assignmentJobId = `task-assigned-${updatedTask.id}-${updatedTask.assigned_to}-v${updatedTask.version}`;

        try {
          await (await getNotificationQueue()).add(
            "task-assigned",
            {
              organizationId,
              recipientId: updatedTask.assigned_to,
              type: "task_assigned",
              message: `You have been assigned a task: ${updatedTask.title}`,
              idempotencyKey: assignmentJobId,
              metadata: {
                taskId: updatedTask.id,
                projectId: updatedTask.project_id,
                taskTitle: updatedTask.title,
              },
            },
            { jobId: assignmentJobId }
          );
        } catch (queueError) {
          console.error("Unable to queue reassignment notification:", queueError);
        }

        try {
          await (await getEmailQueue()).add(
            "task-assignment-email",
            {
              organizationId,
              recipientId: updatedTask.assigned_to,
              taskId: updatedTask.id,
              taskTitle: updatedTask.title,
            },
            {
              jobId: `task-assigned-email-${updatedTask.id}-${updatedTask.assigned_to}-v${updatedTask.version}`,
            }
          );
        } catch (emailQueueError) {
          console.error("Unable to queue reassignment email:", emailQueueError);
        }
      }

      const io = req.app.get("io") as Server | undefined;
      if (io) {
        emitToOrganization(io, organizationId, "task:updated", { task: updatedTask });
      }

      return res.status(200).json({
        success: true,
        message: "Task updated successfully",
        task: updatedTask,
      });
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Task update rollback error:", rollbackError);
      }

      console.error("Task update error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to update task",
      });
    } finally {
      client.release();
    }
  }
);

// DELETE /api/tasks/:id
// Delete a task while preserving its audit history.
router.delete(
  "/:id",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    const client = await pool.connect();

    try {
      const { id } = req.params;
      const organizationId = req.user!.organizationId;
      const actorId = req.user!.userId;

      await client.query("BEGIN");

      const existingResult = await client.query(
        `SELECT id, title, status, priority, version
         FROM tasks
         WHERE id = $1 AND organization_id = $2
         FOR UPDATE`,
        [id, organizationId]
      );

      if (existingResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      const task = existingResult.rows[0];

      await client.query(
        `INSERT INTO task_activity (
            organization_id,
            task_id,
            actor_id,
            action,
            details
         )
         VALUES ($1, $2, $3, $4, $5)`,
        [
          organizationId,
          task.id,
          actorId,
          "task_deleted",
          JSON.stringify({
            taskId: task.id,
            title: task.title,
            status: task.status,
            priority: task.priority,
            version: task.version,
          }),
        ]
      );

      await client.query(
        `DELETE FROM tasks
         WHERE id = $1 AND organization_id = $2`,
        [id, organizationId]
      );

      await client.query("COMMIT");

      const io = req.app.get("io") as Server | undefined;
      if (io) {
        emitToOrganization(io, organizationId, "task:deleted", { task });
      }

      return res.status(200).json({
        success: true,
        message: "Task deleted successfully",
        taskId: task.id,
        activityRecorded: true,
      });
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Task deletion rollback error:", rollbackError);
      }

      console.error("Task deletion error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to delete task",
      });
    } finally {
      client.release();
    }
  }
);

export default router;
