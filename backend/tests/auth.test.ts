import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app";
import pool from "../src/config/db";
import { createTestToken } from "./helpers/auth";

const testUser = {
  userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
  organizationId: "e3ecee4b-ff71-44f0-8d5c-6a0213932822",
  role: "owner" as const,
};

async function createSessionToken() {
  const token = await createTestToken(testUser);
  const decoded = jwt.decode(token);

  if (
    !decoded ||
    typeof decoded === "string" ||
    typeof decoded.sessionId !== "string"
  ) {
    throw new Error("Unable to retrieve test session ID");
  }

  return {
    token,
    sessionId: decoded.sessionId,
  };
}

describe("WorkSphere Authentication Security", () => {
  it("should reject requests without an authentication token", async () => {
    const response = await request(app).get("/api/auth/me");

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
    assert.equal(
      response.body.message,
      "Authentication token is required"
    );
  });

  it("should reject requests using a revoked session", async () => {
    const { token, sessionId } = await createSessionToken();

    try {
      await pool.query(
        `UPDATE auth_sessions
         SET revoked_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [sessionId]
      );

      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 401);
      assert.equal(response.body.success, false);
    } finally {
      await pool.query(
        "DELETE FROM auth_sessions WHERE id = $1",
        [sessionId]
      );
    }
  });

  it("should reject requests using an expired session", async () => {
    const { token, sessionId } = await createSessionToken();

    try {
      await pool.query(
        `UPDATE auth_sessions
         SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 minute'
         WHERE id = $1`,
        [sessionId]
      );

      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 401);
      assert.equal(response.body.success, false);
    } finally {
      await pool.query(
        "DELETE FROM auth_sessions WHERE id = $1",
        [sessionId]
      );
    }
  });

  it("should reject tokens whose session no longer exists", async () => {
    const { token, sessionId } = await createSessionToken();

    await pool.query(
      "DELETE FROM auth_sessions WHERE id = $1",
      [sessionId]
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
  });
});