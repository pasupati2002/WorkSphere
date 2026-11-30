import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Attachment API Security", () => {
  const taskId = "438053ce-94c5-4e3d-bad2-691899a51ae3";
  const attachmentId = "00000000-0000-4000-8000-000000000001";

  let organizationAToken: string;
  let organizationBToken: string;

  before(async () => {
    organizationAToken = await createTestToken({
      userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
      organizationId: "e3ecee4b-ff71-44f0-8d5c-6a0213932822",
      role: "owner",
    });

    organizationBToken = await createTestToken({
      userId: "f0c12651-b60b-4846-9c6f-53b2c59c2425",
      organizationId: "04e9c0a8-afd3-48d8-a352-044acea0c9d5",
      role: "member",
    });
  });

  it("rejects attachment uploads without authentication", async () => {
    const response = await request(app)
      .post(`/api/attachments/tasks/${taskId}`);

    assert.equal(response.status, 401);
  });

  it("prevents another organization from uploading to the task", async () => {
    const response = await request(app)
      .post(`/api/attachments/tasks/${taskId}`)
      .set("Authorization", `Bearer ${organizationBToken}`)
      .attach("file", Buffer.from("%PDF-1.7 test"), {
        filename: "test.pdf",
        contentType: "application/pdf",
      });

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
  });

  it("rejects a file whose content does not match its declared type", async () => {
    const response = await request(app)
      .post(`/api/attachments/tasks/${taskId}`)
      .set("Authorization", `Bearer ${organizationAToken}`)
      .attach("file", Buffer.from("This is not a real PNG file."), {
        filename: "invalid.png",
        contentType: "image/png",
      });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
      response.body.message,
      "The file content does not match its declared file type."
    );
  });

  it("prevents another organization from downloading an attachment", async () => {
    const response = await request(app)
      .get(`/api/attachments/${attachmentId}/download`)
      .set("Authorization", `Bearer ${organizationBToken}`);

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
  });
});
