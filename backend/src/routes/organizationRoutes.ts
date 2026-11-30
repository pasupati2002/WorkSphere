
import { Router } from "express";
import pool from "../config/db";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";

const router = Router();

// CREATE ORGANIZATION
// Public organization creation is disabled.
// Use POST /api/auth/register-organization instead.
// That endpoint creates the organization and its first Owner
// together in a single database transaction.
router.post("/", async (_req, res) => {
  return res.status(403).json({
    success: false,
    message:
      "Public organization creation is disabled. Use the organization registration endpoint to create an organization and its first owner.",
  });
});

// GET ORGANIZATION MEMBERS
// Only Owners and Admins can view members of their organization.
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
// Authenticated users can only access their own organization.
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const requestedOrganizationId = req.params.id;
    const authenticatedOrganizationId =
      authenticatedReq.user!.organizationId;

    if (requestedOrganizationId !== authenticatedOrganizationId) {
      return res.status(403).json({
        success: false,
        message: "You cannot access another organization's details",
      });
    }

    const result = await pool.query(
      `SELECT id, name, description, created_at, updated_at
       FROM organizations
       WHERE id = $1`,
      [authenticatedOrganizationId]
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
  } catch (error: any) {
    if (error.code === "22P02") {
      return res.status(400).json({
        success: false,
        message: "Invalid organization ID",
      });
    }

    console.error("Get organization error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve organization",
    });
  }
});

export default router;
