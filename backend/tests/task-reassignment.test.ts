import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import app from "../src/app";
import pool from "../src/config/db";
import redisConnection from "../src/config/redis";
import { createTestToken } from "./helpers/auth";
import {
  getNotificationQueue,
  closeNotificationQueue,
} from "../src/queues/notificationQueue";
import {
  getEmailQueue,
  closeEmailQueue,
} from "../src/queues/emailQueue";

describe("WorkSphere Task Reassignment", () => {
  const organizationId = "e3ecee4b-ff71-44f0-8d5c-6a0213932822";
  const ownerId = "38dc76a7-5773-4063-b986-d5e63b127d4d";

  const testUserId = randomUUID();
  const projectId = randomUUID();
  const taskId = randomUUID();

  let token: string;
  let notificationJobId: string;
  let emailJobId: string;

  before(async () => {
    token = await createTestToken({
      userId: ownerId,
      organizationId,
      role: "owner",
    });

    await pool.query(
      `INSERT INTO users (id, organization_id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, 'member')`,
      [
        testUserId,
        organizationId,
        "Temporary Reassignment Test User",
        `reassignment-${testUserId}@example.invalid`,
        "test-only-not-a-real-password-hash",
      ]
    );

    await pool.query(
      `INSERT INTO projects (id, organization_id, name, created_by)
       VALUES ($1, $2, $3, $4)`,
      [projectId, organizationId, "Temporary Reassignment Test Project", ownerId]
    );

    await pool.query(
      `INSERT INTO tasks
         (id, organization_id, project_id, title, version)
       VALUES ($1, $2, $3, $4, 1)`,
      [taskId, organizationId, projectId, "Temporary Reassignment Test Task"]
    );
  });

  after(async () => {
    try {
      for (const [queueGetter, jobId] of [
        [getNotificationQueue, notificationJobId],
        [getEmailQueue, emailJobId],
      ] as const) {
        if (!jobId) continue;
        try {
          const job = await (await queueGetter()).getJob(jobId);
          if (job) await job.remove();
        } catch (error) {
          console.error("Test queue cleanup warning:", error);
        }
      }
      await pool.query("DELETE FROM tasks WHERE id = $1", [taskId]);
      await pool.query("DELETE FROM projects WHERE id = $1", [projectId]);
      await pool.query("DELETE FROM users WHERE id = $1", [testUserId]);
    } finally {
      await Promise.allSettled([closeNotificationQueue(), closeEmailQueue()]);
      await redisConnection.quit().catch(() => undefined);
      await pool.end();
    }
  });
  it("queues reassignment notifications and permits clearing the assignee", async () => {
    notificationJobId = `task-assigned-${taskId}-${testUserId}-v2`;
    emailJobId = `task-assigned-email-${taskId}-${testUserId}-v2`;

    const assignResponse = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ assignedTo: testUserId, version: 1 });

    assert.equal(assignResponse.status, 200);

    const assignedTask = await pool.query(
      "SELECT assigned_to, version FROM tasks WHERE id = $1",
      [taskId]
    );

    assert.equal(assignedTask.rows[0].assigned_to, testUserId);
    assert.equal(assignedTask.rows[0].version, 2);

    const notificationJob = await (await getNotificationQueue()).getJob(
      notificationJobId
    );
    const emailJob = await (await getEmailQueue()).getJob(emailJobId);

    assert.ok(notificationJob, "Reassignment notification should be queued");
    assert.ok(emailJob, "Reassignment email should be queued");

    const clearResponse = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ assignedTo: null, version: 2 });

    assert.equal(clearResponse.status, 200);

    const clearedTask = await pool.query(
      "SELECT assigned_to, version FROM tasks WHERE id = $1",
      [taskId]
    );

    assert.equal(clearedTask.rows[0].assigned_to, null);
    assert.equal(clearedTask.rows[0].version, 3);
  });
});
