import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PersonAvatar } from "./primitives";

describe("person identity presentation", () => {
  it("uses one icon in registers and navigation even when a photo is supplied", () => {
    const html = renderToStaticMarkup(createElement(PersonAvatar, { name: "Ada Rice", src: "/uploaded-avatar.png" }));
    expect(html).toContain("data-person-icon");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("data-register-initials");
  });
  it("shows a single photo only when explicitly requested for a profile", () => {
    const html = renderToStaticMarkup(createElement(PersonAvatar, { name: "Ada Rice", src: "/uploaded-avatar.png", photo: true }));
    expect(html).toContain('src="/uploaded-avatar.png"');
    expect(html).not.toContain("data-register-initials");
  });
  it("uses an icon when a profile photo is missing", () => {
    const html = renderToStaticMarkup(createElement(PersonAvatar, { name: "Ada Rice", photo: true }));
    expect(html).toContain("data-person-icon");
    expect(html).not.toContain("<img");
  });
});
