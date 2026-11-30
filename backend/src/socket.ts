import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import pool from "./config/db";

let socketServer: Server | null = null;

export function getSocketServer(): Server | null {
  return socketServer;
}

interface SocketUser {
  userId: string;
  organizationId: string;
  role: string;
  sessionId: string;
}

export function initializeSocket(httpServer: HttpServer): Server {
  const allowedOrigins = (
    process.env.FRONTEND_URL || "http://localhost:3000"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
    },
    maxHttpBufferSize: 1e6,
  });

  socketServer = io;

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (typeof token !== "string" || !token.trim()) {
        return next(new Error("Authentication token is required."));
      }

      const jwtSecret = process.env.JWT_SECRET;

      if (!jwtSecret) {
        console.error("JWT_SECRET is not configured.");
        return next(new Error("Authentication configuration error."));
      }

      const decoded = jwt.verify(token, jwtSecret, {
        algorithms: ["HS256"],
      });

      if (
        typeof decoded === "string" ||
        typeof decoded.userId !== "string" ||
        typeof decoded.organizationId !== "string" ||
        typeof decoded.sessionId !== "string"
      ) {
        return next(new Error("Invalid authentication token."));
      }

      const sessionResult = await pool.query(
        `SELECT s.id, u.role
         FROM auth_sessions s
         INNER JOIN users u
           ON u.id = s.user_id
          AND u.organization_id = s.organization_id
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
        return next(new Error("Session is invalid, revoked, or expired."));
      }

      const user: SocketUser = {
        userId: decoded.userId,
        organizationId: decoded.organizationId,
        role: sessionResult.rows[0].role,
        sessionId: decoded.sessionId,
      };

      socket.data.user = user;

      next();
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        return next(new Error("Invalid or expired authentication token."));
      }

      console.error("Socket authentication failed:", error);
      next(new Error("Unable to verify authentication session."));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as SocketUser;

    socket.join(`organization:${user.organizationId}`);
    socket.join(`user:${user.userId}`);

    console.log("Authenticated WebSocket connection:", {
      userId: user.userId,
      organizationId: user.organizationId,
    });

    socket.on("disconnect", (reason) => {
      console.log(`WebSocket disconnected (${user.userId}):`, reason);
    });
  });

  return io;
}
