import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Multi-Tenant Isolation", () => {
  let organizationBToken: string;
  let organizationAToken: string;

  before(async () => {
    organizationBToken = await createTestToken({
      userId: "f0c12651-b60b-4846-9c6f-53b2c59c2425",
      organizationId: "04e9c0a8-afd3-48d8-a352-044acea0c9d5",
      role: "member",
    });

    organizationAToken = await createTestToken({
      userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
      organizationId: "e3ecee4b-ff71-44f0-8d5c-6a0213932822",
      role: "owner",
    });
  });

  // Existing task belonging to Organization A
  const taskId = "438053ce-94c5-4e3d-bad2-691899a51ae3";

  it("should prevent Organization B from accessing Organization A's project", async () => {
    const response = await request(app)
      .get("/api/projects/c8f246e7-0f22-46c8-94bf-13d3103a43cf")
      .set("Authorization", `Bearer ${organizationBToken}`);

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Project not found");
  });

  it("should prevent Organization B from viewing Organization A's task", async () => {
    const response = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${organizationBToken}`);

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Task not found");
  });

  it("should prevent Organization B from updating Organization A's task", async () => {
    const response = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${organizationBToken}`)
      .send({
        title: "Unauthorized Organization B Update",
        version: 2,
      });

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Task not found");
  });

  it("should prevent Organization B from deleting Organization A's task", async () => {
    const response = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${organizationBToken}`);

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Task not found");
  });

  it("should confirm Organization A's task still exists after Organization B's attempts", async () => {
    const response = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${organizationAToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.task.id, taskId);
  });
});
