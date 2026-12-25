import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createSession, verifySession } from "@/lib/session";
import { hashPassword, verifyPassword } from "@/lib/password";
import { verifySignature } from "@/lib/paystack";
import { cloudinarySignature } from "@/lib/storage";

const SECRET = "x".repeat(40);
describe("admin session", () => {
  it("accepts a fresh token", async () => expect(await verifySession(await createSession(SECRET), SECRET)).toBe(true));
  it("rejects a missing, malformed or tampered token", async () => {
    const t = await createSession(SECRET);
    expect(await verifySession(undefined, SECRET)).toBe(false); expect(await verifySession("abc", SECRET)).toBe(false);
    const [body, sig] = t.split("."); expect(await verifySession(body + "." + sig.slice(0, -2) + "AA", SECRET)).toBe(false);
    expect(await verifySession(btoa('{"r":"admin","exp":9999999999}').replace(/=+$/, "") + "." + sig, SECRET)).toBe(false);
  });
  it("rejects a token signed with another secret", async () => expect(await verifySession(await createSession("y".repeat(40)), SECRET)).toBe(false));
  it("expires", async () => { const t = await createSession(SECRET, 1_000_000, 60); expect(await verifySession(t, SECRET, 1_000_000 + 30_000)).toBe(true); expect(await verifySession(t, SECRET, 1_000_000 + 61_000)).toBe(false); });
});

describe("password hashing", () => {
  it("verifies the right password only", () => { const h = hashPassword("correct horse battery"); expect(verifyPassword("correct horse battery", h)).toBe(true); expect(verifyPassword("wrong", h)).toBe(false); });
  it("salts every hash and rejects junk", () => { expect(hashPassword("same-password-1")).not.toBe(hashPassword("same-password-1")); expect(verifyPassword("x", "garbage")).toBe(false); });
});

describe("paystack webhook signature", () => {
  const body = JSON.stringify({ event: "charge.success", data: { reference: "r1", amount: 100 } });
  const sig = createHmac("sha512", "sk_test_secret").update(body).digest("hex");
  it("accepts the correct signature", () => expect(verifySignature(body, sig, "sk_test_secret")).toBe(true));
  it("rejects a wrong key, a changed body, and a missing signature", () => {
    expect(verifySignature(body, sig, "other")).toBe(false);
    expect(verifySignature(body.replace("100", "1"), sig, "sk_test_secret")).toBe(false);
    expect(verifySignature(body, null, "sk_test_secret")).toBe(false); expect(verifySignature(body, "", "sk_test_secret")).toBe(false);
    expect(verifySignature(body, "abc", "sk_test_secret")).toBe(false);
  });
});

describe("cloudinary upload signature", () => {
  it("sorts params alphabetically, joins with &, appends the secret, and hashes with sha1", () => {
    const expected = createHash("sha1").update("eager=w_400,h_300,c_pad|w_260,h_200,c_crop&public_id=sample&timestamp=1315060510abcd").digest("hex");
    expect(cloudinarySignature({ timestamp: 1315060510, public_id: "sample", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" }, "abcd")).toBe(expected);
  });
  it("changes when any signed value changes", () => expect(cloudinarySignature({ a: 1 }, "s")).not.toBe(cloudinarySignature({ a: 2 }, "s")));
});

describe("admin hash from env", () => {
  it("still works when the stored hash was pasted with quotes or spaces", async () => {
    const { hashPassword, checkAdminPassword } = await import("@/lib/password");
    const h = hashPassword("correct horse"); const old = process.env.ADMIN_PASSWORD_HASH;
    try {
      for (const v of [h, `'${h}'`, `"${h}"`, `  ${h} `]) { process.env.ADMIN_PASSWORD_HASH = v; expect(checkAdminPassword("correct horse")).toBe(true); expect(checkAdminPassword("wrong")).toBe(false); }
    } finally { if (old === undefined) delete process.env.ADMIN_PASSWORD_HASH; else process.env.ADMIN_PASSWORD_HASH = old; }
  });
});
