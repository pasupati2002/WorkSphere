import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Project Validation", () => {
  let token: string;

  before(async () => {
    token = await createTestToken({
      userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
      organizationId: "e3ecee4b-ff71-44f0-8d5c-6a0213932822",
      role: "owner",
    });
  });

  it("should reject project creation without a name", async () => {
    const response = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        description: "Project without a name",
        status: "active",
      });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  it("should return 404 for a nonexistent project", async () => {
    const response = await request(app)
      .get("/api/projects/00000000-0000-4000-8000-000000000000")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
  });
});
