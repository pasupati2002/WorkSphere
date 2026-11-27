import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Organization Audit Log", () => {
  let organizationAToken: string;
  let organizationBMemberToken: string;
  let organizationBOwnerToken: string;

  before(async () => {
    organizationAToken = await createTestToken({
      userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
      organizationId: "e3ecee4b-ff71-44f0-8d5c-6a0213932822",
      role: "owner",
    });

    organizationBMemberToken = await createTestToken({
      userId: "f0c12651-b60b-4846-9c6f-53b2c59c2425",
      organizationId: "04e9c0a8-afd3-48d8-a352-044acea0c9d5",
      role: "member",
    });

    organizationBOwnerToken = await createTestToken({
      userId: "f0c12651-b60b-4846-9c6f-53b2c59c2425",
      organizationId: "04e9c0a8-afd3-48d8-a352-044acea0c9d5",
      role: "owner",
    });
  });

  // Previously verified audit event for a deleted Organization A task
  const organizationADeletedEventId =
    "2e39367c-3ab5-414d-b72c-23dc32bbf633";

  it("should allow Organization A owners to retrieve audit history", async () => {
    const response = await request(app)
      .get("/api/tasks/activity/all")
      .set("Authorization", `Bearer ${organizationAToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(Array.isArray(response.body.activities));
    assert.equal(response.body.count, response.body.activities.length);

    const deletedEvent = response.body.activities.find(
      (activity: { id: string }) =>
        activity.id === organizationADeletedEventId
    );

    assert.ok(deletedEvent, "Expected deleted-task audit event to be present");
    assert.equal(deletedEvent.action, "task_deleted");
    assert.equal(deletedEvent.task_id, null);
  });

  it("should deny Organization B members access to organization audit history", async () => {
    const response = await request(app)
      .get("/api/tasks/activity/all")
      .set("Authorization", `Bearer ${organizationBMemberToken}`);

    assert.equal(response.status, 403);
  });

  it("should prevent Organization B owners from seeing Organization A audit events", async () => {
    const response = await request(app)
      .get("/api/tasks/activity/all")
      .set("Authorization", `Bearer ${organizationBOwnerToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(Array.isArray(response.body.activities));

    const organizationAEvent = response.body.activities.find(
      (activity: { id: string }) =>
        activity.id === organizationADeletedEventId
    );

    assert.equal(organizationAEvent, undefined);
  });
});
