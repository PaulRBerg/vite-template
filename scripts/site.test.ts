import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { showcase, site } from "../src/site.js";
import { homeMarkdown, publicOrigin, renderHome } from "./site.js";

test("the static homepage and Markdown share the showcase before JavaScript runs", async () => {
  const html = await renderHome();
  const markdown = homeMarkdown();

  expect(html.match(/<h1\b/gu)).toHaveLength(1);
  expect(html.match(/<input [^>]*type="email"[^>]*>/u)?.[0]).toContain("disabled");
  expect(markdown).toMatch(/^# /u);
  for (const text of [
    site.title,
    site.description,
    showcase.stackTitle,
    ...showcase.nodes.map((node) => node.detail),
    showcase.validationSummary,
  ]) {
    expect(html).toContain(renderToStaticMarkup(text));
    expect(markdown).toContain(text);
  }
});

describe("public site origin", () => {
  const preview = { VERCEL_ENV: "preview", VERCEL_URL: "branch.example" };

  test("leaves a fresh clone and a preview without a production domain unconfigured", () => {
    expect(publicOrigin({})).toBeNull();
    expect(publicOrigin(preview)).toBeNull();
  });

  test("uses the production domain on previews and prefers an explicit origin", () => {
    const env = { ...preview, VERCEL_PROJECT_PRODUCTION_URL: "project.example" };
    expect(publicOrigin(env)).toBe("https://project.example");
    expect(publicOrigin({ ...env, VITE_SITE_URL: "https://custom.example/" })).toBe(
      "https://custom.example"
    );
    expect(publicOrigin({ VERCEL_ENV: "production", VERCEL_URL: "app.example" })).toBe(
      "https://app.example"
    );
  });

  test.each([
    "file:///app",
    "https://user:pass@app.example",
    "https://app.example/path",
    "https://a&b.example",
  ])("rejects %s", (value) => {
    expect(() => publicOrigin({ VITE_SITE_URL: value })).toThrow("VITE_SITE_URL");
  });
});
