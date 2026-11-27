
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";

describe("WorkSphere Project Security", () => {
  it("should reject project requests without authentication", async () => {
    const response = await request(app).get("/api/projects");

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
    assert.equal(
      response.body.message,
      "Authentication token is required"
    );
  });
});
