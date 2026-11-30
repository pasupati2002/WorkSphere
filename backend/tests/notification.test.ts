import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "crypto";
import request from "supertest";
import app from "../src/app";
import pool from "../src/config/db";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Notification API", () => {
  const organizationA = "e3ecee4b-ff71-44f0-8d5c-6a0213932822";
  const userA = "38dc76a7-5773-4063-b986-d5e63b127d4d";
  const organizationB = "04e9c0a8-afd3-48d8-a352-044acea0c9d5";
  const userB = "f0c12651-b60b-4846-9c6f-53b2c59c2425";

  const notificationId = randomUUID();
  const idempotencyKey = `notification-test-${randomUUID()}`;

  let tokenA: string;
  let tokenB: string;

  before(async () => {
    tokenA = await createTestToken({
      userId: userA,
      organizationId: organizationA,
      role: "owner",
    });

    tokenB = await createTestToken({
      userId: userB,
      organizationId: organizationB,
      role: "member",
    });

    await pool.query(
      `INSERT INTO notifications (
         id,
         organization_id,
         recipient_id,
         notification_type,
         message,
         idempotency_key,
         metadata
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [
        notificationId,
        organizationA,
        userA,
        "test_notification",
        "Temporary notification API test.",
        idempotencyKey,
        JSON.stringify({ purpose: "automated-test" }),
      ]
    );
  });

  after(async () => {
    await pool.query(
      `DELETE FROM notifications
       WHERE id = $1
         AND organization_id = $2`,
      [notificationId, organizationA]
    );
  });

  it("rejects notification retrieval without authentication", async () => {
    const response = await request(app).get("/api/notifications");

    assert.equal(response.status, 401);
  });

  it("allows a user to retrieve their own notifications", async () => {
    const response = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${tokenA}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(
      response.body.notifications.some(
        (notification: { id: string }) =>
          notification.id === notificationId
      )
    );
  });

  it("prevents another organization from viewing the notification", async () => {
    const response = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${tokenB}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(
      response.body.notifications.some(
        (notification: { id: string }) =>
          notification.id === notificationId
      ),
      false
    );
  });

  it("allows the recipient to mark their notification as read", async () => {
    const response = await request(app)
      .patch(`/api/notifications/${notificationId}/read`)
      .set("Authorization", `Bearer ${tokenA}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(response.body.notification.read_at);
  });

  it("prevents another organization from marking the notification as read", async () => {
    const response = await request(app)
      .patch(`/api/notifications/${notificationId}/read`)
      .set("Authorization", `Bearer ${tokenB}`);

    assert.equal(response.status, 404);
  });

  it("rejects an invalid notification ID", async () => {
    const response = await request(app)
      .patch("/api/notifications/not-a-uuid/read")
      .set("Authorization", `Bearer ${tokenA}`);

    assert.equal(response.status, 400);
  });
});