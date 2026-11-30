import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import app from "../src/app";
import pool from "../src/config/db";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere task update concurrency", () => {
  const organizationId = "e3ecee4b-ff71-44f0-8d5c-6a0213932822";
  const ownerId = "38dc76a7-5773-4063-b986-d5e63b127d4d";
  const projectId = randomUUID();
  const taskId = randomUUID();
  let token: string;

  before(async () => {
    token = await createTestToken({
      userId: ownerId,
      organizationId,
      role: "owner",
    });

    await pool.query(
      "INSERT INTO projects (id, organization_id, name, created_by) VALUES ($1, $2, $3, $4)",
      [projectId, organizationId, "Concurrency Test Project", ownerId]
    );

    await pool.query(
      "INSERT INTO tasks (id, organization_id, project_id, title, version) VALUES ($1, $2, $3, $4, 1)",
      [taskId, organizationId, projectId, "Concurrency Test Task"]
    );
  });

  after(async () => {
    try {
      await pool.query("DELETE FROM tasks WHERE id = $1", [taskId]);
      await pool.query("DELETE FROM projects WHERE id = $1", [projectId]);
    } finally {
      await pool.end();
    }
  });

  it("rejects an update that uses a stale task version", async () => {
    const firstResponse = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "First accepted update", version: 1 });

    assert.equal(firstResponse.status, 200);

    const staleResponse = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Stale update must be rejected", version: 1 });

    assert.equal(staleResponse.status, 409);
    assert.equal(staleResponse.body.currentVersion, 2);

    const savedTask = await pool.query(
      "SELECT title, version FROM tasks WHERE id = $1 AND organization_id = $2",
      [taskId, organizationId]
    );

    assert.equal(savedTask.rows[0].title, "First accepted update");
    assert.equal(savedTask.rows[0].version, 2);
  });
});
