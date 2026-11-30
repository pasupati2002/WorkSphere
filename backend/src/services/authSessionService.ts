import crypto from "crypto";
import pool from "../config/db";

export function generateRefreshToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashRefreshToken(token: string): string {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

export async function createAuthSession(
  userId: string,
  organizationId: string
): Promise<{
  sessionId: string;
  refreshToken: string;
} | null> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const activeUser = await client.query(
      `SELECT id
       FROM users
       WHERE id = $1
         AND organization_id = $2
         AND is_active = TRUE
       FOR UPDATE`,
      [userId, organizationId]
    );

    if (activeUser.rows.length === 0) {
      await client.query("COMMIT");
      return null;
    }

    const refreshToken = generateRefreshToken();
    const tokenHash = hashRefreshToken(refreshToken);

    const sessionResult = await client.query(
      `INSERT INTO auth_sessions
        (user_id, organization_id, refresh_token_hash, expires_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP + INTERVAL '7 days')
       RETURNING id`,
      [userId, organizationId, tokenHash]
    );

    const sessionId = sessionResult.rows[0].id;

    await client.query(
      `INSERT INTO auth_refresh_tokens
        (session_id, token_hash, expires_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '7 days')`,
      [sessionId, tokenHash]
    );

    await client.query("COMMIT");

    return { sessionId, refreshToken };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export type RefreshResult =
  | {
      status: "rotated";
      sessionId: string;
      userId: string;
      organizationId: string;
      role: string;
      refreshToken: string;
    }
  | {
      status: "invalid" | "reuse";
    };

export async function rotateRefreshToken(
  refreshToken: string
): Promise<RefreshResult> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tokenHash = hashRefreshToken(refreshToken);

    const result = await client.query(
      `SELECT
         h.id AS history_id,
         h.used_at,
         h.expires_at AS token_expires_at,
         s.id AS session_id,
         s.user_id,
         s.organization_id,
         s.revoked_at,
         s.expires_at AS session_expires_at,
         u.role,
         u.is_active
       FROM auth_refresh_tokens h
       INNER JOIN auth_sessions s ON s.id = h.session_id
       INNER JOIN users u
         ON u.id = s.user_id
        AND u.organization_id = s.organization_id
       WHERE h.token_hash = $1
       FOR UPDATE OF h, s`,
      [tokenHash]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      return { status: "invalid" };
    }

    const record = result.rows[0];

    if (!record.is_active) {
      await client.query("UPDATE auth_sessions SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = $1", [record.session_id]);
      await client.query("COMMIT");
      return { status: "invalid" };
    }

    if (record.used_at) {
      await client.query(
        `UPDATE auth_sessions
         SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [record.session_id]
      );

      await client.query("COMMIT");
      return { status: "reuse" };
    }

    if (
      record.revoked_at ||
      new Date(record.token_expires_at).getTime() <= Date.now() ||
      new Date(record.session_expires_at).getTime() <= Date.now()
    ) {
      await client.query("ROLLBACK");
      return { status: "invalid" };
    }

    await client.query(
      `UPDATE auth_refresh_tokens
       SET used_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [record.history_id]
    );

    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashRefreshToken(newRefreshToken);

    await client.query(
      `INSERT INTO auth_refresh_tokens
        (session_id, token_hash, expires_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '7 days')`,
      [record.session_id, newTokenHash]
    );

    await client.query(
      `UPDATE auth_sessions
       SET refresh_token_hash = $1,
           expires_at = CURRENT_TIMESTAMP + INTERVAL '7 days',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [newTokenHash, record.session_id]
    );

    await client.query("COMMIT");

    return {
      status: "rotated",
      sessionId: record.session_id,
      userId: record.user_id,
      organizationId: record.organization_id,
      role: record.role,
      refreshToken: newRefreshToken,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
