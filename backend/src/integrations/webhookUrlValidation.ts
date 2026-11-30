import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

function isPublicIPv4(address: string): boolean {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => part < 0 || part > 255)) {
    return false;
  }

  const [a, b] = parts;

  return !(
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && parts[2] === 100))) || (a === 203 && b === 0 && parts[2] === 113) ||
    a >= 224
  );
}

function isPublicIPv6(address: string): boolean {
  const value = address.toLowerCase().split("%")[0];

  if (
    value === "::" ||
    value === "::1" ||
    value.startsWith("fc") ||
    value.startsWith("fd") ||
    /^fe[89ab]/.test(value) ||
    value.startsWith("ff") ||
    value.startsWith("2001:db8:")
  ) {
    return false;
  }

  if (value.startsWith("::ffff:")) {
    const mapped = value.slice(7);
    if (isIP(mapped) === 4) return isPublicIPv4(mapped);

    const groups = mapped.split(":");
    if (groups.length === 2) {
      const high = parseInt(groups[0], 16);
      const low = parseInt(groups[1], 16);
      const ipv4 = [
        high >> 8,
        high & 255,
        low >> 8,
        low & 255,
      ].join(".");
      return isPublicIPv4(ipv4);
    }

    return false;
  }

  const firstHextet = Number.parseInt(value.split(":")[0], 16);

  return (
    isIP(value) === 6 &&
    Number.isInteger(firstHextet) &&
    firstHextet >= 0x2000 &&
    firstHextet <= 0x3fff &&
    !/^2001:(?:0|2|10|20|db8)(?::|$)/.test(value) &&
    !value.startsWith("2002:")
  );
}

export function isPublicAddress(address: string, family: number): boolean {
  if (family === 4) return isPublicIPv4(address);
  if (family === 6) return isPublicIPv6(address);
  return false;
}

export async function validateWebhookUrl(input: string): Promise<string> {
  let url: URL;

  try {
    url = new URL(input);
  } catch {
    throw new Error("Webhook URL is invalid.");
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port && url.port !== "443" ||
    url.hostname.length === 0
  ) {
    throw new Error("Webhook URL must use HTTPS on the standard port and contain no credentials.");
  }

  if (url.hostname === "localhost" || url.hostname.endsWith(".localhost")) {
    throw new Error("Localhost webhook destinations are not allowed.");
  }

  const ipVersion = isIP(url.hostname);

  if (ipVersion === 4) {
    if (!isPublicIPv4(url.hostname)) {
      throw new Error("Private or reserved webhook IP addresses are not allowed.");
    }
  } else if (ipVersion === 6) {
    if (!isPublicIPv6(url.hostname)) {
      throw new Error("Private or reserved webhook IP addresses are not allowed.");
    }
  } else {
    const records = await lookup(url.hostname, { all: true, verbatim: true });

    if (
      records.length === 0 ||
      records.some((record) =>
        record.family === 4
          ? !isPublicIPv4(record.address)
          : !isPublicIPv6(record.address)
      )
    ) {
      throw new Error("Webhook hostname resolves to a private or reserved IP address.");
    }
  }

  return url.toString();
}