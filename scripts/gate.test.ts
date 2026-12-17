import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import middleware from "../middleware.js";

const origin = "https://preview.example";
const password = "test + ç & =";
const cacheControl = "private, no-store";

function visit(path: string, init?: RequestInit) {
  return middleware(new Request(new URL(path, origin), init));
}

function signIn(candidate: string, source = origin) {
  return visit("/_access?next=https://elsewhere.example", {
    method: "POST",
    headers: { origin: source },
    body: new URLSearchParams({ password: candidate }),
  });
}

function expectBlocked(response: Response, status: number) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe(cacheControl);
  expect(response.headers.has("x-middleware-next")).toBe(false);
  expect(response.headers.has("set-cookie")).toBe(false);
}

describe("preview access", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_PASSWORD", password);
    vi.stubEnv("AUTH_PROTECTION", undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  test("advertises public Markdown and fails closed if protection is required", async () => {
    vi.stubEnv("AUTH_PASSWORD", undefined);
    const response = await visit("/");
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.has("cache-control")).toBe(false);
    expect(response.headers.get("link")).toContain('</index.md>; rel="alternate"');
    expect(response.headers.get("vary")).toBe("Accept");

    vi.stubEnv("AUTH_PROTECTION", "1");
    expectBlocked(await visit("/"), 503);
    expectBlocked(await visit("/", { headers: { accept: "text/markdown" } }), 503);
    expectBlocked(await signIn(""), 503);
  });

  test.each([
    ["text/markdown", true],
    ["text/html;q=0.3, text/markdown;q=0.5", true],
    ["text/html, text/markdown;q=0.5", false],
    ["text/markdown;q=0, */*", false],
    ["*/*", false],
  ])("negotiates public requests for %s", async (accept, markdown) => {
    vi.stubEnv("AUTH_PASSWORD", undefined);
    const response = await visit("/?ref=demo", { headers: { accept } });
    expect(response.status).toBe(markdown ? 307 : 200);
    expect(response.headers.get("location")).toBe(markdown ? "/index.md" : null);
    expect(response.headers.get("vary")).toBe("Accept");
    expect(response.headers.has("x-middleware-next")).toBe(!markdown);
  });

  test("links the stable Markdown URL back to HTML without redirecting again", async () => {
    vi.stubEnv("AUTH_PASSWORD", undefined);
    const response = await visit("/index.md", {
      method: "HEAD",
      headers: { accept: "text/markdown" },
    });
    expect(response.headers.get("link")).toBe('</>; rel="canonical"');
    expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(response.headers.get("vary")).toBe("Accept");
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  test("serves a standalone password form only for HTML navigation", async () => {
    const response = await visit("/deep/link", { headers: { accept: "text/html" } });
    expectBlocked(response, 401);
    const html = await response.text();
    expect(html).toContain('method="post" action="/_access"');
    expect(html).toContain('type="password"');
    expect(html).not.toContain(password);
    expect(html).not.toContain("Incorrect password");
  });

  test("requires a session before negotiating Markdown", async () => {
    const response = await visit("/", { headers: { accept: "text/markdown" } });
    expectBlocked(response, 401);
    expect(response.headers.has("location")).toBe(false);
    expect(response.headers.has("link")).toBe(false);
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
  });

  test.each([
    ["GET", "/og.png"],
    ["HEAD", "/"],
    ["GET", "/assets/index.js"],
    ["GET", "/robots.txt"],
    ["GET", "/sitemap.xml"],
    ["GET", "/llms.txt"],
    ["HEAD", "/index.md"],
    ["GET", "/favicon.svg"],
    ["POST", "/api/data"],
  ])("blocks %s %s without exposing content", async (method, path) => {
    const response = await visit(path, { method });
    expectBlocked(response, 401);
    expect(response.body).toBeNull();
  });

  test("rejects incorrect passwords and cross-origin submissions", async () => {
    const response = await signIn("incorrect");
    expectBlocked(response, 401);
    expect(await response.text()).toContain("Incorrect password");
    expectBlocked(await signIn(password, "https://elsewhere.example"), 403);
    expectBlocked(await visit("/_access", { method: "POST" }), 403);
    expectBlocked(await visit("/_access", { method: "POST", headers: { origin } }), 415);
  });

  test("issues a host-only session that expires and rejects tampering or rotation", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const response = await signIn(password);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/");
    expect(response.headers.get("cache-control")).toBe(cacheControl);
    const header = response.headers.get("set-cookie") ?? "";
    expect(header).toContain("Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax");
    expect(header).not.toContain("Domain=");
    expect(header).not.toContain(password);

    const cookie = `other=value; ${header.split(";")[0]}; last=value`;
    const authenticated = await visit("/og.png", { headers: { cookie } });
    expect(authenticated.headers.get("x-middleware-next")).toBe("1");
    expect(authenticated.headers.get("cache-control")).toBe(cacheControl);
    expect(authenticated.headers.get("vercel-cdn-cache-control")).toBe("no-store");
    expect(authenticated.headers.get("x-robots-tag")).toBe("noindex");
    const tampered = cookie.replace(".", "0.");
    expectBlocked(await visit("/", { headers: { cookie: tampered } }), 401);

    vi.stubEnv("AUTH_PASSWORD", "rotated");
    expectBlocked(await visit("/", { headers: { cookie } }), 401);
    vi.stubEnv("AUTH_PASSWORD", password);
    vi.setSystemTime(Date.now() + 2_592_000_000);
    expectBlocked(await visit("/", { headers: { cookie } }), 401);
  });
});
