
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";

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
});
