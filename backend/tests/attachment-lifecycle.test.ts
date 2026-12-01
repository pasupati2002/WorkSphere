import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "crypto";
import app from "../src/app";
import pool from "../src/config/db";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Attachment Upload Lifecycle", () => {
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
      `INSERT INTO projects (id, organization_id, name, created_by)
       VALUES ($1, $2, $3, $4)`,
      [projectId, organizationId, "Attachment Lifecycle Test Project", ownerId]
    );

    await pool.query(
      `INSERT INTO tasks (id, organization_id, project_id, title)
       VALUES ($1, $2, $3, $4)`,
      [taskId, organizationId, projectId, "Attachment Lifecycle Test Task"]
    );
  });

  after(async () => {
    await pool.query("DELETE FROM tasks WHERE id = $1", [taskId]);
    await pool.query("DELETE FROM projects WHERE id = $1", [projectId]);
  });

  it("uploads, lists, downloads, and deletes an attachment", async () => {
    const pngSignature = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10,
    ]);

    let attachmentId: string | undefined;
    let deleted = false;

    try