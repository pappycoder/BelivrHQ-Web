import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("server-only", () => ({}));
import { POST } from "../app/api/backend/[...path]/route";
afterEach(() => vi.unstubAllGlobals());
async function response(
  data: Record<string, unknown>,
  path = ["auth", "login"],
  status = 200,
) {
  const fetch = vi.fn().mockResolvedValue(Response.json(data, { status }));
  vi.stubGlobal("fetch", fetch);
  const result = await POST(
    new NextRequest("http://localhost/api/backend/" + path.join("/"), {
      method: "POST",
      headers: {
        "x-belivrhq-client": "web",
        "content-type": "application/json",
        cookie: "belivrhq_token=other-account",
      },
      body: JSON.stringify({ challengeToken: "opaque-challenge" }),
    }),
    { params: Promise.resolve({ path }) },
  );
  if (path.join("/") !== "auth/email/verify")
    expect(fetch.mock.calls[0][1].headers.has("authorization")).toBe(false);
  return { result, fetch };
}
describe("Confirmation-link session boundary", () => {
  it.each(["requiresEmailVerification", "requiresTwoFactor"])(
    "withholds tokens and cookies during %s",
    async (flag) => {
      const { result } = await response({
        success: true,
        data: {
          userId: "user",
          [flag]: true,
          accessToken: "private",
          refreshToken: "private-refresh",
          sessionEstablished: true,
        },
      });
      const body = await result.json();
      expect(body.data.accessToken).toBeUndefined();
      expect(body.data.refreshToken).toBeUndefined();
      expect(body.data.sessionEstablished).toBeUndefined();
      expect(result.cookies.get("belivrhq_token")).toBeUndefined();
    },
  );
  it("never establishes a session when resending a confirmation link", async () => {
    const { result } = await response(
      {
        success: true,
        data: {
          verificationEmailSent: true,
          accessToken: "private",
          refreshToken: "private-refresh",
        },
      },
      ["auth", "email", "resend"],
    );
    const body = await result.json();
    expect(body.data.accessToken).toBeUndefined();
    expect(body.data.refreshToken).toBeUndefined();
    expect(result.cookies.get("belivrhq_token")).toBeUndefined();
  });
  it("preserves rate-limit errors without a data envelope", async () => {
    const { result } = await response(
      {
        success: false,
        error: {
          message: "Please wait 60 seconds before requesting another link.",
        },
      },
      ["auth", "email", "resend"],
      429,
    );
    expect(result.status).toBe(429);
    expect((await result.json()).error.message).toContain("60 seconds");
  });
  it("retires the OTP verification endpoint without forwarding it upstream", async () => {
    const { result, fetch } = await response(
      { success: true, data: { accessToken: "must-not-release" } },
      ["auth", "email", "verify"],
    );
    expect(result.status).toBe(410);
    expect(fetch).not.toHaveBeenCalled();
    expect(result.cookies.get("belivrhq_token")).toBeUndefined();
  });
});
