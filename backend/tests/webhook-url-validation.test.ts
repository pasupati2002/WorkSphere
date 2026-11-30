import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isPublicAddress, validateWebhookUrl } from "../src/integrations/webhookUrlValidation";

describe("Webhook URL and IP validation", () => {
  it("accepts a public IPv4 address", () => {
    assert.equal(isPublicAddress("8.8.8.8", 4), true);
  });

  it("rejects private, loopback and link-local IPv4 addresses", () => {
    for (const address of ["10.0.0.1", "172.16.0.1", "192.168.1.1", "127.0.0.1", "169.254.1.1"]) {
      assert.equal(isPublicAddress(address, 4), false, address);
    }
  });

  it("rejects reserved IPv4 documentation addresses", () => {
    for (const address of ["192.0.2.1", "198.51.100.1", "203.0.113.1"]) {
      assert.equal(isPublicAddress(address, 4), false, address);
    }
  });

  it("accepts a public IPv6 address", () => {
    assert.equal(isPublicAddress("2001:4860:4860::8888", 6), true);
  });

  it("rejects private, loopback, link-local and reserved IPv6 addresses", () => {
    for (const address of ["::1", "fc00::1", "fd00::1", "fe80::1", "ff02::1", "2001:db8::1"]) {
      assert.equal(isPublicAddress(address, 6), false, address);
    }
  });

  it("rejects non-HTTPS webhook URLs", async () => {
    await assert.rejects(
      validateWebhookUrl("http://8.8.8.8/hook"),
      /HTTPS/
    );
  });

  it("rejects private IP webhook destinations", async () => {
    await assert.rejects(
      validateWebhookUrl("https://127.0.0.1/hook"),
      /Private or reserved/
    );
  });

  it("rejects webhook URLs containing credentials", async () => {
    await assert.rejects(
      validateWebhookUrl("https://user:pass@8.8.8.8/hook"),
      /credentials/
    );
  });
});
