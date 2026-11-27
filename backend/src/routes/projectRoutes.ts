
import { Router, Request, Response } from "express";
import pool from "../config/db";
import {
  authenticateToken,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";

const router = Router();

// CREATE PROJECT
router.post("/", authenticateToken, async (req: Request, res: Response) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const userId = authenticatedReq.user!.userId;

    const { name, description, status, startDate, dueDate } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project name is required",
      });
    }

    const allowedStatuses = ["active", "completed", "on_hold"];
    const projectStatus = status || "active";

    if (!allowedStatuses.includes(projectStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project status",
      });
    }

    const result = await pool.query(
      `INSERT INTO projects (
        organization_id, name, description, status,
        start_date, due_date, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        organizationId,
        name.trim(),
        description || null,
        projectStatus,
        startDate || null,
        dueDate || null,
        userId,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project: result.rows[0],
    });
  } catch (error) {
    console.error("Create project error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create project",
    });
  }
});

// GET ALL PROJECTS
router.get("/", authenticateToken, async (req: Request, res: Response) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;

    const result = await pool.query(
      `SELECT p.*, u.name AS creator_name
       FROM projects p
       LEFT JOIN users u ON p.created_by = u.id
       WHERE p.organization_id = $1
       ORDER BY p.created_at DESC`,
      [organizationId]
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      projects: result.rows,
    });
  } catch (error) {
    console.error("Get projects error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve projects",
    });
  }
});

// GET PROJECT BY ID
router.get("/:id", authenticateToken, async (req: Request, res: Response) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const { id } = req.params;

    const result = await pool.query(
      `SELECT *
       FROM projects
       WHERE id = $1 AND organization_id = $2`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      project: result.rows[0],
    });
  } catch (error) {
    console.error("Get project error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve project",
    });
  }
});

// UPDATE PROJECT
router.put("/:id", authenticateToken, async (req: Request, res: Response) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const { id } = req.params;

    const { name, description, status, startDate, dueDate } = req.body;

    if (name !== undefined && (typeof name !== "string" || !name.trim())) {
      return res.status(400).json({
        success: false,
        message: "Project name cannot be empty",
      });
    }

    const allowedStatuses = ["active", "completed", "on_hold"];

    if (status !== undefined && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project status",
      });
    }

    const result = await pool.query(
      `UPDATE projects
       SET
         name = COALESCE($1, name),
         description = COALESCE($2, description),
         status = COALESCE($3, status),
         start_date = COALESCE($4, start_date),
         due_date = COALESCE($5, due_date),
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND organization_id = $7
       RETURNING *`,
      [
        name === undefined ? null : name.trim(),
        description === undefined ? null : description,
        status === undefined ? null : status,
        startDate === undefined ? null : startDate,
        dueDate === undefined ? null : dueDate,
        id,
        organizationId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project: result.rows[0],
    });
  } catch (error) {
    console.error("Update project error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update project",
    });
  }
});

// DELETE PROJECT
router.delete("/:id", authenticateToken, async (req: Request, res: Response) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM projects
       WHERE id = $1 AND organization_id = $2
       RETURNING id`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully",
      projectId: result.rows[0].id,
    });
  } catch (error) {
    console.error("Delete project error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete project",
    });
  }
});

export default router;
