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

    const token = authHeader.slice("Bearer ".length);
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      res.status(500).json({
        success: false,
        message: "Authentication configuration error",
      });
      return;
    }

    const decoded = jwt.verify(token, jwtSecret);

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string" ||
      typeof decoded.organizationId !== "string" ||
      typeof decoded.role !== "string" ||
      typeof decoded.sessionId !== "string"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
      return;
    }

    const sessionResult = await pool.query(
      `SELECT id
       FROM auth_sessions
       WHERE id = $1
         AND user_id = $2
         AND organization_id = $3
         AND revoked_at IS NULL
         AND expires_at > CURRENT_TIMESTAMP`,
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

    (req as AuthenticatedRequest).user = {
      userId: decoded.userId,
      organizationId: decoded.organizationId,
      role: decoded.role,
      sessionId: decoded.sessionId,
    };

    next();
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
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
