import { describe, it } from "node:test";
import assert from "node:assert/strict";
import pool from "../src/config/db";
import {
  createAuthSession,
  rotateRefreshToken,
} from "../src/services/authSessionService";

const testUserId = "38dc76a7-5773-4063-b986-d5e63b127d4d";
const organizationId = "e3ecee4b-ff71-44f0-8d5c-6a0213932822";

async function withSession(
  run: (sessionId: string, refreshToken: string) => Promise<void>
) {
  const session = await createAuthSession(testUserId, organizationId);

  if (!session) {
    throw new Error("Test user must be active to create a session");
  }

  try {
    await run(session.sessionId, session.refreshToken);
  } finally {
    await pool.query(
      "DELETE FROM auth_sessions WHERE id = $1",
      [session.sessionId]
    );
  }
}

describe("Refresh token session security", () => {
  it("rotates a valid refresh token and accepts the replacement", async () => {
    await withSession(async (sessionId, originalToken) => {
      const first = await rotateRefreshToken(originalToken);

      assert.equal(first.status, "rotated");
      if (first.status !== "rotated") return;

      assert.equal(first.sessionId, sessionId);
      assert.notEqual(first.refreshToken, originalToken);

      const second = await rotateRefreshToken(first.refreshToken);
      assert.equal(second.status, "rotated");
    });
  });

  it("revokes the session when a previously used token is reused", async () => {
    await withSession(async (sessionId, originalToken) => {
      const first = await rotateRefreshToken(originalToken);
      assert.equal(first.status, "rotated");

      const replay = await rotateRefreshToken(originalToken);
      assert.equal(replay.status, "reuse");

      const result = await pool.query(
        "SELECT revoked_at FROM auth_sessions WHERE id = $1",
        [sessionId]
      );

      assert.ok(result.rows[0]?.revoked_at);
    });
  });

  it("rejects an expired refresh token", async () => {
    await withSession(async (_sessionId, refreshToken) => {
      const { hashRefreshToken } = await import(
        "../src/services/authSessionService"
      );

      await pool.query(
        `UPDATE auth_refresh_tokens
         SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 minute'
         WHERE token_hash = $1`,
        [hashRefreshToken(refreshToken)]
      );

      const result = await rotateRefreshToken(refreshToken);
      assert.equal(result.status, "invalid");
    });
  });

  it("rejects a refresh token belonging to a revoked session", async () => {
    await withSession(async (sessionId, refreshToken) => {
      await pool.query(
        `UPDATE auth_sessions
         SET revoked_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [sessionId]
      );

      const result = await rotateRefreshToken(refreshToken);
      assert.equal(result.status, "invalid");
    });
  });

  it("rejects an unknown refresh token", async () => {
    const result = await rotateRefreshToken(
      "this-token-does-not-exist"
    );

    assert.equal(result.status, "invalid");
  });

  it("does not create a session for an inactive account", async () => {
    const userResult = await pool.query(
      "SELECT is_active FROM users WHERE id = $1 AND organization_id = $2",
      [testUserId, organizationId]
    );

    assert.equal(userResult.rows.length, 1, "Test user must exist");

    const originalStatus = userResult.rows[0].is_active;

    try {
      await pool.query(
        "UPDATE users SET is_active = FALSE WHERE id = $1 AND organization_id = $2",
        [testUserId, organizationId]
      );

      const session = await createAuthSession(testUserId, organizationId);

      assert.equal(session, null);
    } finally {
      await pool.query(
        "UPDATE users SET is_active = $3 WHERE id = $1 AND organization_id = $2",
        [testUserId, organizationId, originalStatus]
      );
    }
  });});
