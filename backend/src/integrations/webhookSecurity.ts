import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

function getEncryptionKey(): Buffer {
  const value = process.env.WEBHOOK_ENCRYPTION_KEY;

  if (!value || !/^[0-9a-f]{64}$/i.test(value)) {
    throw new Error("WEBHOOK_ENCRYPTION_KEY must be a 32-byte hexadecimal key.");
  }

  return Buffer.from(value, "hex");
}

export interface EncryptedSecret {
  encryptedSecret: string;
  iv: string;
  authTag: string;
}

export function encryptWebhookSecret(secret: string): EncryptedSecret {
  if (!secret || secret.length < 32) {
    throw new Error("Webhook secret must contain at least 32 characters.");
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);

  return {
    encryptedSecret: encrypted.toString("base64"),
    iv: iv.toString("hex"),
    authTag: cipher.getAuthTag().toString("hex"),
  };
}

export function decryptWebhookSecret(
  encryptedSecret: string,
  iv: string,
  authTag: string
): string {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(iv, "hex")
  );

  decipher.setAuthTag(Buffer.from(authTag, "hex"));

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedSecret, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

export function signWebhookPayload(
  secret: string,
  timestamp: string,
  rawBody: string
): string {
  return createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
}

export function verifyWebhookSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
  signature: string
): boolean {
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;

  const expected = Buffer.from(
    signWebhookPayload(secret, timestamp, rawBody),
    "hex"
  );
  const supplied = Buffer.from(signature, "hex");

  return expected.length === supplied.length &&
    timingSafeEqual(expected, supplied);
}