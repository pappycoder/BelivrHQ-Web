import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("server-only", () => ({}));
import { POST } from "../app/api/backend/[...path]/route";
afterEach(() => vi.unstubAllGlobals());
async function verify(data: Record<string, unknown>, endpoint = "verify") {
  const fetch = vi
    .fn()
    .mockResolvedValue(Response.json({ success: true, data }));
  vi.stubGlobal("fetch", fetch);
  const response = await POST(
    new NextRequest(`http://localhost/api/backend/auth/email/${endpoint}`, {
      method: "POST",
      headers: {
        "x-belivrhq-client": "web",
        "content-type": "application/json",
        cookie: "belivrhq_token=other-account",
      },
      body: JSON.stringify({
        challengeToken: "opaque-challenge",
        code: "123456",
      }),
    }),
    { params: Promise.resolve({ path: ["auth", "email", endpoint] }) },
  );
  expect(fetch.mock.calls[0][1].headers.has("authorization")).toBe(false);
  return response;
}
describe("Email verification session boundary", () => {
  it("preserves resend errors that do not contain a data envelope", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json(
            {
              success: false,
              error: {
                message:
                  "Please wait 60 seconds before requesting another code.",
              },
            },
            { status: 429 },
          ),
        ),
    );
    const response = await POST(
      new NextRequest("http://localhost/api/backend/auth/email/resend", {
        method: "POST",
        headers: {
          "x-belivrhq-client": "web",
          "content-type": "application/json",
        },
        body: JSON.stringify({ challengeToken: "opaque-challenge" }),
      }),
      { params: Promise.resolve({ path: ["auth", "email", "resend"] }) },
    );
    expect(response.status).toBe(429);
    expect((await response.json()).error.message).toContain("60 seconds");
    expect(response.cookies.get("belivrhq_token")).toBeUndefined();
  });

  it.each(["requiresEmailVerification", "requiresTwoFactor"])(
    "withholds every token and cookie while %s",
    async (flag) => {
      const response = await verify({
        userId: "user",
        [flag]: true,
        challengeToken: "restricted",
        accessToken: "must-stay-private",
        refreshToken: "also-private",
        sessionEstablished: true,
      });
      const body = await response.json();
      expect(body.data.accessToken).toBeUndefined();
      expect(body.data.refreshToken).toBeUndefined();
      expect(body.data.sessionEstablished).toBeUndefined();
      expect(response.cookies.get("belivrhq_token")).toBeUndefined();
    },
  );
  it("stores a completed session in HttpOnly cookies and hides tokens from JavaScript", async () => {
    const response = await verify({
      userId: "user",
      accessToken: "approved-token",
      refreshToken: "approved-refresh",
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    });
    const body = await response.json();
    expect(body.data.sessionEstablished).toBe(true);
    expect(body.data.accessToken).toBeUndefined();
    expect(body.data.refreshToken).toBeUndefined();
    expect(response.cookies.get("belivrhq_token")?.value).toBe(
      "approved-token",
    );
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  });
  it("resending a challenge never inherits another account session", async () => {
    const response = await verify(
      {
        challengeToken: "replacement",
        accessToken: "must-stay-private",
        refreshToken: "also-private",
      },
      "resend",
    );
    expect(response.cookies.get("belivrhq_token")).toBeUndefined();
  });
});
