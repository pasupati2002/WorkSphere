
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";

describe("WorkSphere API Health Check", () => {
  it("should return HTTP 200 when the API is healthy", async () => {
    const response = await request(app).get("/api/health");

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(
      response.body.message,
      "WorkSphere backend is running!"
    );
    assert.ok(response.body.timestamp);
  });
});
