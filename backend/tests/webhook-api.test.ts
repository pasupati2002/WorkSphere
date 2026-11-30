import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Webhook API Security", () => {
  let ownerToken: string;
  let memberToken: string;

  before(async () => {
    ownerToken = await createTestToken({
      userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
      organizationId: "e3ecee4b-ff71-44f0-8d5c-6a0213932822",
      role: "owner",
    });

    memberToken = await createTestToken({
      userId: "f0c12651-b60b-4846-9c6f-53b2c59c2425",
      organizationId: "04e9c0a8-afd3-48d8-a352-044acea0c9d5",
      role: "member",
    });
  });

  it("should reject unauthenticated webhook requests", async () => {
    const response = await request(app).get("/api/webhooks");

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
  });

  it("should reject members who lack webhook administration permissions", async () => {
    const response = await request(app)
      .get("/api/webhooks")
      .set("Authorization", `Bearer ${memberToken}`);

    assert.equal(response.status, 403);
    assert.equal(response.body.success, false);
  });

  it("should reject invalid webhook IDs in delivery history", async () => {
    const response = await request(app)
      .get("/api/webhooks/not-a-uuid/deliveries")
      .set("Authorization", `Bearer ${ownerToken}`);

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  it("should reject invalid webhook IDs when updating", async () => {
    const response = await request(app)
      .patch("/api/webhooks/not-a-uuid")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ isActive: false });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  it("should reject invalid webhook IDs when deleting", async () => {
    const response = await request(app)
      .delete("/api/webhooks/not-a-uuid")
      .set("Authorization", `Bearer ${ownerToken}`);

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });
  it("should allow an authenticated organization owner to list webhooks", async () => {
    const response = await request(app)
      .get("/api/webhooks")
      .set("Authorization", `Bearer ${ownerToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(Array.isArray(response.body.webhooks));
  });
});
