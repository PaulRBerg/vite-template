import { describe, expect, test } from "vitest";

import { publicOrigin } from "./site.js";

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
