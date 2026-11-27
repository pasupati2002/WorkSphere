
import { Router } from "express";
import pool from "../config/db";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";

const router = Router();

// CREATE ORGANIZATION
router.post("/", async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Organization name is required",
      });
    }

    const result = await pool.query(
      `INSERT INTO organizations (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), description || null]
    );

    return res.status(201).json({
      success: true,
      message: "Organization created successfully",
      organization: result.rows[0],
    });
  } catch (error) {
    console.error("Create organization error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create organization",
    });
  }
});

// GET ORGANIZATION MEMBERS
// This route MUST be before GET /:id
router.get(
  "/members",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  async (req, res) => {
    try {
      const authenticatedReq = req as AuthenticatedRequest;

      const organizationId = authenticatedReq.user!.organizationId;

      const result = await pool.query(
        `SELECT id, name, email, role, created_at
         FROM users
         WHERE organization_id = $1
         ORDER BY created_at DESC`,
        [organizationId]
      );

      return res.status(200).json({
        success: true,
        count: result.rows.length,
        members: result.rows,
      });
    } catch (error) {
      console.error("Get organization members error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve organization members",
      });
    }
  }
);

// GET ORGANIZATION BY ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT * FROM organizations WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Organization not found",
      });
    }

    return res.status(200).json({
      success: true,
      organization: result.rows[0],
    });
  } catch (error) {
    console.error("Get organization error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve organization",
    });
  }
});

export default router;
