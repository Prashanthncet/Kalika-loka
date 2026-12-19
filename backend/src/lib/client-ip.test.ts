import { describe, expect, it } from "vitest";
import { clientIpFrom } from "./client-ip";

const h = (xff?: string, secret?: string) => {
  const headers = new Headers();
  if (xff !== undefined) headers.set("x-forwarded-for", xff);
  if (secret !== undefined) headers.set("x-proxy-secret", secret);
  return headers;
};

describe("clientIpFrom", () => {
  it("without a configured secret keeps the first entry (local development)", () => {
    expect(clientIpFrom(h("1.2.3.4, 5.6.7.8"), undefined)).toBe("1.2.3.4");
  });

  it("trusts the first entry only when the frontend proxy presents the secret", () => {
    expect(clientIpFrom(h("1.2.3.4", "s3cret"), "s3cret")).toBe("1.2.3.4");
  });

  it("ignores a spoofed first entry from a direct request and uses the platform-appended last entry", () => {
    expect(clientIpFrom(h("spoof-1, 9.9.9.9"), "s3cret")).toBe("9.9.9.9");
    expect(clientIpFrom(h("spoof-2, 9.9.9.9", "wrong"), "s3cret")).toBe("9.9.9.9");
  });

  it("returns 'local' when there is no forwarded header", () => {
    expect(clientIpFrom(h(), "s3cret")).toBe("local");
    expect(clientIpFrom(h(), undefined)).toBe("local");
  });
});
