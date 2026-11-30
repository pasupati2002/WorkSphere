
import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { PoolClient } from "pg";
import pool from "../config/db";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";
import {
  createAuthSession,
  rotateRefreshToken,
} from "../services/authSessionService";

const router = Router();

function createAccessToken(payload: {
  userId: string;
  organizationId: string;
  role: string;
  sessionId: string;
}): string {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(payload, jwtSecret, { expiresIn: "15m" });
}

// CREATE ORGANIZATION AND FIRST OWNER
router.post("/register-organization", async (req, res) => {
  let client: PoolClient | undefined;
  let transactionStarted = false;

  try {
    const { organizationName, name, email, password } = req.body;

    if (
      typeof organizationName !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !organizationName.trim() ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Organization name, owner name, email and password are required",
      });
    }

    if (organizationName.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: "Organization name cannot exceed 150 characters",
      });
    }

    if (name.trim().length > 120) {
      return res.status(400).json({
        success: false,
        message: "Owner name cannot exceed 120 characters",
      });
    }

    if (email.trim().length > 255) {
      return res.status(400).json({
        success: false,
        message: "Email address is too long",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const organizationResult = await client.query(
      `INSERT INTO organizations (name)
       VALUES ($1)
       RETURNING id, name, created_at`,
      [organizationName.trim()]
    );

    const organization = organizationResult.rows[0];

    const userResult = await client.query(
      `INSERT INTO users
        (organization_id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'owner')
       RETURNING id, organization_id, name, email, role, created_at`,
      [
        organization.id,
        name.trim(),
        normalizedEmail,
        passwordHash,
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Organization account created successfully",
      organization: {
        id: organization.id,
        name: organization.name,
      },
      user: userResult.rows[0],
    });
  } catch (error: any) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Registration rollback error:", rollbackError);
      }
    }

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    if (error.code === "22001") {
      return res.status(400).json({
        success: false,
        message: "One of the provided fields is too long",
      });
    }

    console.error("Organization registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create organization account",
    });
  } finally {
    client?.release();
  }
});

// USER REGISTRATION IN AN EXISTING ORGANIZATION
// Only authenticated Owners and Admins can register users.
router.post(
  "/register",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  async (req, res) => {
    try {
      const { organizationId, name, email, password } = req.body;

      if (
        typeof organizationId !== "string" ||
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        !organizationId.trim() ||
        !name.trim() ||
        !email.trim() ||
        !password
      ) {
        return res.status(400).json({
          success: false,
          message: "Organization ID, name, email and password are required",
        });
      }

      const authenticatedReq = req as AuthenticatedRequest;
      const authenticatedOrganizationId =
        authenticatedReq.user!.organizationId;

      if (organizationId.trim() !== authenticatedOrganizationId) {
        return res.status(403).json({
          success: false,
          message: "You cannot register users in another organization",
        });
      }

      if (name.trim().length > 120) {
        return res.status(400).json({
          success: false,
          message: "Name cannot exceed 120 characters",
        });
      }

      if (email.trim().length > 255) {
        return res.status(400).json({
          success: false,
          message: "Email address is too long",
        });
      }

      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid email address",
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const result = await pool.query(
        `INSERT INTO users
          (organization_id, name, email, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING id, organization_id, name, email, role, created_at`,
        [
          authenticatedOrganizationId,
          name.trim(),
          normalizedEmail,
          passwordHash,
        ]
      );

      return res.status(201).json({
        success: true,
        message: "User registered successfully",
        user: result.rows[0],
      });
    } catch (error: any) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "This email is already registered in this organization",
        });
      }

      if (error.code === "22P02") {
        return res.status(400).json({
          success: false,
          message: "Invalid organization ID",
        });
      }

      console.error("Registration error:", error);

      return res.status(500).json({
        success: false,
        message: "Registration failed",
      });
    }
  }
);

// USER LOGIN
router.post("/login", async (req, res) => {
  try {
    const { organizationId, email, password } = req.body;

    if (
      typeof organizationId !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !organizationId.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Organization ID, email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const result = await pool.query(
      `SELECT id, organization_id, name, email, password_hash, role, is_active
       FROM users
       WHERE organization_id = $1 AND email = $2`,
      [organizationId, normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid organization ID, email or password",
      });
    }

    const user = result.rows[0];


    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid organization ID, email or password",
      });
    }

    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: "Invalid organization ID, email or password",
      });
    }

    const session = await createAuthSession(
      user.id,
      user.organization_id
    );

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Invalid organization ID, email or password",
      });
    }

    const token = createAccessToken({
      userId: user.id,
      organizationId: user.organization_id,
      role: user.role,
      sessionId: session.sessionId,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      refreshToken: session.refreshToken,
      expiresIn: 900,
      user: {
        id: user.id,
        organizationId: user.organization_id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
});

// ROTATE REFRESH TOKEN
router.post("/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (
      typeof refreshToken !== "string" ||
      !/^[a-f0-9]{64}$/i.test(refreshToken)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid refresh token is required",
      });
    }

    const result = await rotateRefreshToken(refreshToken);

    if (result.status === "reuse") {
      return res.status(401).json({
        success: false,
        message: "Refresh token reuse detected. Please sign in again.",
      });
    }

    if (result.status !== "rotated") {
      return res.status(401).json({
        success: false,
        message: "Refresh token is invalid, revoked, or expired",
      });
    }

    const token = createAccessToken({
      userId: result.userId,
      organizationId: result.organizationId,
      role: result.role,
      sessionId: result.sessionId,
    });

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      token,
      refreshToken: result.refreshToken,
      expiresIn: 900,
    });
  } catch (error) {
    console.error("Token refresh error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to refresh authentication token",
    });
  }
});

// LOG OUT AND REVOKE CURRENT SESSION
router.post("/logout", authenticateToken, async (req, res) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const { userId, organizationId, sessionId } =
      authenticatedReq.user!;

    await pool.query(
      `UPDATE auth_sessions
       SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
         AND user_id = $2
         AND organization_id = $3`,
      [sessionId, userId, organizationId]
    );

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to log out",
    });
  }
});

// GET CURRENT LOGGED-IN USER
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user!.userId;
    const organizationId = authenticatedReq.user!.organizationId;

    const result = await pool.query(
      `SELECT id, organization_id, name, email, role, created_at
       FROM users
       WHERE id = $1 AND organization_id = $2`,
      [userId, organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve user profile",
    });
  }
});

export default router;
