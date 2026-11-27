import { randomBytes, randomUUID } from "crypto";
import jwt from "jsonwebtoken";
import pool from "../../src/config/db";

type TestUser = {
  userId: string;
  organizationId: string;
  role: "owner" | "admin" | "manager" | "member";
};

export async function createTestToken(user: TestUser): Promise<string> {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET must be configured for tests");
  }

  const sessionId = randomUUID();
  const refreshTokenHash = randomBytes(32).toString("hex");

  await pool.query(
    `INSERT INTO auth_sessions
      (id, user_id, organization_id, refresh_token_hash, expires_at)
     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP + INTERVAL '1 hour')`,
    [
      sessionId,
      user.userId,
      user.organizationId,
      refreshTokenHash,
    ]
  );

  return jwt.sign(
    {
      userId: user.userId,
      organizationId: user.organizationId,
      role: user.role,
      sessionId,
    },
    secret,
    { expiresIn: "1h" }
  );
}
