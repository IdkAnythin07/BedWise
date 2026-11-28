import { describe, expect, it } from "vitest";
import { DEMO_CREDENTIALS, demoAuthProvider } from "./demo-auth";

describe("demoAuthProvider", () => {
  it("accepts the documented demo credentials (case-insensitive email)", async () => {
    const result = await demoAuthProvider.signIn({
      email: `  ${DEMO_CREDENTIALS.email.toUpperCase()}  `,
      password: DEMO_CREDENTIALS.password,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.session.email).toBe(DEMO_CREDENTIALS.email);
      expect(result.session.role).toBe("Charge Nurse");
    }
  });

  it("rejects invalid email formats, empty passwords, and wrong credentials", async () => {
    const badEmail = await demoAuthProvider.signIn({
      email: "not-an-email",
      password: DEMO_CREDENTIALS.password,
    });
    expect(badEmail.ok).toBe(false);

    const emptyPassword = await demoAuthProvider.signIn({
      email: DEMO_CREDENTIALS.email,
      password: "",
    });
    expect(emptyPassword.ok).toBe(false);

    const wrongPassword = await demoAuthProvider.signIn({
      email: DEMO_CREDENTIALS.email,
      password: "wrong-password",
    });
    expect(wrongPassword.ok).toBe(false);
  });
});
