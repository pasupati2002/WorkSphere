import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  encryptWebhookSecret,
  decryptWebhookSecret,
  signWebhookPayload,
  verifyWebhookSignature,
} from "../src/integrations/webhookSecurity";

describe("Webhook security", () => {
  it("encrypts and decrypts a webhook secret", () => {
    const originalKey = process.env.WEBHOOK_ENCRYPTION_KEY;
    process.env.WEBHOOK_ENCRYPTION_KEY = "a".repeat(64);

    try {
      const secret = "test-webhook-secret-that-is-long-enough";
      const encrypted = encryptWebhookSecret(secret);

      assert.notEqual(encrypted.encryptedSecret, secret);
      assert.equal(
        decryptWebhookSecret(
          encrypted.encryptedSecret,
          encrypted.iv,
          encrypted.authTag
        ),
        secret
      );
    } finally {
      if (originalKey === undefined) {
        delete process.env.WEBHOOK_ENCRYPTION_KEY;
      } else {
        process.env.WEBHOOK_ENCRYPTION_KEY = originalKey;
      }
    }
  });

  it("rejects secrets shorter than 32 characters", () => {
    assert.throws(
      () => encryptWebhookSecret("too-short"),
      /at least 32 characters/
    );
  });

  it("rejects an invalid encryption key", () => {
    const originalKey = process.env.WEBHOOK_ENCRYPTION_KEY;
    process.env.WEBHOOK_ENCRYPTION_KEY = "invalid-key";

    try {
      assert.throws(
        () => encryptWebhookSecret("test-webhook-secret-that-is-long-enough"),
        /32-byte hexadecimal key/
      );
    } finally {
      if (originalKey === undefined) {
        delete process.env.WEBHOOK_ENCRYPTION_KEY;
      } else {
        process.env.WEBHOOK_ENCRYPTION_KEY = originalKey;
      }
    }
  });

  it("generates and verifies a valid HMAC signature", () => {
    const secret = "test-webhook-secret";
    const timestamp = "1795950000";
    const body = JSON.stringify({ event: "task.created", taskId: "123" });

    const signature = signWebhookPayload(secret, timestamp, body);

    assert.match(signature, /^[0-9a-f]{64}$/);
    assert.equal(
      verifyWebhookSignature(secret, timestamp, body, signature),
      true
    );
  });

  it("rejects a modified payload", () => {
    const secret = "test-webhook-secret";
    const timestamp = "1795950000";
    const signature = signWebhookPayload(
      secret,
      timestamp,
      '{"event":"task.created"}'
    );

    assert.equal(
      verifyWebhookSignature(
        secret,
        timestamp,
        '{"event":"task.deleted"}',
        signature
      ),
      false
    );
  });

  it("rejects malformed signatures", () => {
    assert.equal(
      verifyWebhookSignature("test-secret", "1795950000", "{}", "invalid"),
      false
    );
  });
});
