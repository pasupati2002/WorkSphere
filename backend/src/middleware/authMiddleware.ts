
import {
  Request,
  Response,
  NextFunction,
  RequestHandler,
} from "express";
import jwt from "jsonwebtoken";
import pool from "../config/db";

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    organizationId: string;
    role: string;
    sessionId: string;
  };
}

export const authenticateToken: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication token is required",
      });
      return;
    }

    const token = authHeader.slice("Bearer ".length).trim();

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication token is required",
      });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      console.error("JWT_SECRET is not configured");

      res.status(500).json({
        success: false,
        message: "Authentication configuration error",
      });
      return;
    }

    // Accept only tokens signed using HS256.
    const decoded = jwt.verify(token, jwtSecret, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string" ||
      typeof decoded.organizationId !== "string" ||
      typeof decoded.sessionId !== "string"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
      return;
    }

    // Verify the session and retrieve the user's CURRENT role.
    // Never rely on an old role claim stored in the JWT.
    const sessionResult = await pool.query(
      `SELECT
         s.id,
         u.role
       FROM auth_sessions s
       INNER JOIN users u
         ON u.id = s.user_id
        AND u.organization_id = s.organization_id
        AND u.is_active = TRUE
       WHERE s.id = $1
         AND s.user_id = $2
         AND s.organization_id = $3
         AND s.revoked_at IS NULL
         AND s.expires_at > CURRENT_TIMESTAMP`,
      [
        decoded.sessionId,
        decoded.userId,
        decoded.organizationId,
      ]
    );

    if (sessionResult.rows.length === 0) {
      res.status(401).json({
        success: false,
        message: "Your session is invalid, revoked, or expired",
      });
      return;
    }

    const currentUser = sessionResult.rows[0];

    (req as AuthenticatedRequest).user = {
      userId: decoded.userId,
      organizationId: decoded.organizationId,
      role: currentUser.role,
      sessionId: decoded.sessionId,
    };

    next();
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.NotBeforeError
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token",
      });
      return;
    }

    console.error("Authentication middleware error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to verify authentication session",
    });
  }
};

export const authorizeRoles = (
  ...allowedRoles: string[]
): RequestHandler => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const authenticatedReq = req as AuthenticatedRequest;

    if (!authenticatedReq.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(authenticatedReq.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action",
      });
      return;
    }

    next();
  };
};
