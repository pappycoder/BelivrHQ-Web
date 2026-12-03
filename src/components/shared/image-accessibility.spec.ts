import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ContentImage } from "./content-image";
import { IdentityImage } from "./identity-image";

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? sources(join(directory, entry.name)) : entry.name.endsWith(".tsx") ? [join(directory, entry.name)] : []);
}
describe("image text alternatives", () => {
  it("requires explicit alt decisions for native and shared content images across the app", () => {
    const missing: string[] = [];
    for (const path of sources(join(process.cwd(), "src"))) {
      const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const visit = (node: ts.Node) => {
        if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
          if (["img", "Image", "IdentityImage", "ContentImage", "AvatarImage"].includes(node.tagName.getText(file)) && !node.attributes.properties.some(attribute => ts.isJsxAttribute(attribute) && attribute.name.getText(file) === "alt")) missing.push(`${path}:${file.getLineAndCharacterOfPosition(node.pos).line + 1}`);
        }
        ts.forEachChild(node, visit);
      };
      visit(file);
    }
    expect(missing).toEqual([]);
  }, 15000);
  it("announces an informative missing image but hides decorative fallbacks", () => {
    const informative = renderToStaticMarkup(createElement(ContentImage, { src: "", alt: "Community outreach banner" }));
    expect(informative).toContain('aria-label="Community outreach banner: image unavailable"');
    const decorative = renderToStaticMarkup(createElement(ContentImage, { src: "", alt: "" }));
    expect(decorative).toContain('aria-hidden="true"');
    expect(decorative).not.toContain('role="img"');
    expect(renderToStaticMarkup(createElement(IdentityImage, { alt: "Member profile" }))).toContain('aria-label="Member profile"');
  });
});
