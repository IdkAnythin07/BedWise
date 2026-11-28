import { describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "./session";

describe("demo session signing", () => {
  it("signs and verifies a valid session token", async () => {
    const token = await signSessionToken("nurse@bedwise.demo", "Charge Nurse");
    const session = await verifySessionToken(token);
    expect(session).not.toBeNull();
    expect(session?.email).toBe("nurse@bedwise.demo");
    expect(session?.role).toBe("Charge Nurse");
  });

  it("rejects tampered or malformed tokens", async () => {
    const token = await signSessionToken("nurse@bedwise.demo");
    const tampered = `${token}x`;
    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken("invalid")).toBeNull();
    expect(await verifySessionToken(undefined)).toBeNull();
  });
});
