import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";
import { createTestToken } from "./helpers/auth";

describe("WorkSphere Attachment Upload Lifecycle", () => {
  const taskId = "438053ce-94c5-4e3d-bad2-691899a51ae3";
  let token: string;

  before(async () => {
    token = await createTestToken({
      userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
      organizationId: "e3ecee4b-ff71-44f0-8d5c-6a0213932822",
      role: "owner",
    });
  });

  it("uploads, lists, downloads, and deletes an attachment", async () => {
    const pngSignature = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10,
    ]);

    let attachmentId: string | undefined;
    let deleted = false;

    try {
      const uploadResponse = await request(app)
        .post(`/api/attachments/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`)
        .attach("file", pngSignature, {
          filename: "attachment-lifecycle-test.png",
          contentType: "image/png",
        });

      assert.equal(uploadResponse.status, 201);
      assert.equal(uploadResponse.body.success, true);

      attachmentId = uploadResponse.body.attachment.id;
      assert.ok(attachmentId);

      const listResponse = await request(app)
        .get(`/api/attachments/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(listResponse.status, 200);
      assert.ok(
        listResponse.body.attachments.some(
          (item: { id: string }) => item.id === attachmentId
        )
      );

      const downloadResponse = await request(app)
        .get(`/api/attachments/${attachmentId}/download`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(downloadResponse.status, 200);
      assert.match(downloadResponse.headers["content-type"], /image\/png/);
      assert.equal(
        Buffer.from(downloadResponse.body).subarray(0, 8).equals(pngSignature),
        true
      );

      const deleteResponse = await request(app)
        .delete(`/api/attachments/${attachmentId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(deleteResponse.status, 200);
      deleted = true;

      const finalListResponse = await request(app)
        .get(`/api/attachments/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(
        finalListResponse.body.attachments.some(
          (item: { id: string }) => item.id === attachmentId
        ),
        false
      );
    } finally {
      if (attachmentId && !deleted) {
        await request(app)
          .delete(`/api/attachments/${attachmentId}`)
          .set("Authorization", `Bearer ${token}`);
      }
    }
  });
});
