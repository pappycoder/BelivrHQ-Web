import { describe, it, expect } from "vitest";
import { readPasswordSetupLink } from "./password-setup";
describe("password setup capability transport", () => {
  it("accepts a secret fragment without putting it into the request query", () => {
    expect(
      readPasswordSetupLink(
        "?setup=invitation",
        "#token_hash=synthetic-one-use-hash",
      ),
    ).toEqual({ token: "synthetic-one-use-hash", invitation: true });
  });
  it("retains existing reset email compatibility", () => {
    expect(readPasswordSetupLink("?token_hash=existing-hash", "").token).toBe(
      "existing-hash",
    );
    expect(readPasswordSetupLink("?token=older-hash", "").token).toBe(
      "older-hash",
    );
  });
  it("gives an explicitly supplied fragment priority over stale query tokens", () => {
    expect(
      readPasswordSetupLink("?token_hash=stale", "#token_hash=current").token,
    ).toBe("current");
  });
  it("never treats an email or invitation label as authority to set a password", () => {
    expect(
      readPasswordSetupLink(
        "?email=someone%40example.test&setup=invitation",
        "",
      ),
    ).toEqual({ token: "", invitation: true });
  });
});
