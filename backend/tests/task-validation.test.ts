import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Task Validation", () => {
  let token: string;

  before(async () => {
    token = await createTestToken({
      userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
      organizationId: "e3ecee4b-ff71-44f0-8d5c-6a0213932822",
      role: "owner",
    });
  });

  it("should reject task creation without a project ID", async () => {
    const response = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Test task" });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
      response.body.message,
      "Project ID and task title are required"
    );
  });

  it("should reject task creation with an invalid status", async () => {
    const response = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({
        projectId: "c8f246e7-0f22-46c8-94bf-13d3103a43cf",
        title: "Test task",
        status: "invalid_status",
      });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Invalid task status");
  });

  it("should reject task creation with an invalid priority", async () => {
    const response = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({
        projectId: "c8f246e7-0f22-46c8-94bf-13d3103a43cf",
        title: "Test task",
        priority: "invalid_priority",
      });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Invalid task priority");
  });

  it("should reject task updates with an empty title", async () => {
    const response = await request(app)
      .put("/api/tasks/438053ce-94c5-4e3d-bad2-691899a51ae3")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "   " });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Task title cannot be empty");
  });

  it("should reject task updates when version is missing", async () => {
    const response = await request(app)
      .put("/api/tasks/438053ce-94c5-4e3d-bad2-691899a51ae3")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Updated task title" });

    assert.equal(response.status, 428);
    assert.equal(response.body.success, false);
    assert.equal(
      response.body.message,
      "A valid task version is required for updates"
    );
  });

  it("should reject task updates when version is invalid", async () => {
    const response = await request(app)
      .put("/api/tasks/438053ce-94c5-4e3d-bad2-691899a51ae3")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Updated task title",
        version: 0,
      });

    assert.equal(response.status, 428);
    assert.equal(response.body.success, false);
  });
});
