import { pageHeaders } from "./scripts/markdown.js";

export const config = { runtime: "nodejs" };

const encoder = new TextEncoder();
const maxAgeSeconds = 30 * 24 * 60 * 60;
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
};
// Vercel's next() response tells Routing Middleware to continue to the origin.
const passThrough = { "x-middleware-next": "1" };
const sessionPattern =
  /(?:^|;\s*)__Host-access=(?<expiry>\d+)\.(?<signature>[A-Za-z0-9+/]{43}=)(?:;|$)/u;

function challenge(invalid = false) {
  const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Private preview</title>
  <style>
    :root { color-scheme: light dark; font: 100%/1.5 system-ui, sans-serif }
    body { margin: 0; min-height: 100svh; display: grid; place-items: center;
      background: light-dark(#f6f5fb, #14121b); color: light-dark(#241e34, #f8f6ff) }
    main { width: min(21rem, 85vw) }
    h1 { margin: 0 0 1.5rem; font-size: 1.75rem; letter-spacing: -.035em }
    form { display: grid; gap: .5rem }
    label { font-weight: 500 }
    input, button { min-width: 0; font: inherit; padding: .7rem 1rem; border-radius: .6rem }
    input { border: 1px solid #878193 }
    button { font-weight: 600; margin-top: .5rem; background: #6634d0; color: white; border: 0; cursor: pointer }
    button:hover { background: #5522bd }
    :focus-visible { outline: 3px solid #9973ef; outline-offset: 3px }
    p { margin: 0; color: light-dark(#ac2039, #ff98ab) }
  </style>
</head>
<body>
  <main>
    <h1>Private preview</h1>
    <form method="post" action="/_access">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required
        ${invalid ? 'aria-invalid="true" aria-describedby="error"' : ""}>
      ${invalid ? '<p id="error" role="alert">Incorrect password. Try again.</p>' : ""}
      <button>Continue</button>
    </form>
  </main>
</body>
</html>`;

  return new Response(page, {
    status: 401,
    headers: {
      ...privateHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

async function signIn(request: Request, password: string, key: CryptoKey) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return new Response(null, { status: 415, headers: privateHeaders });
  }

  const candidate = new URLSearchParams(await request.text()).get("password") ?? "";
  const expected = await crypto.subtle.sign("HMAC", key, encoder.encode(password));
  if (!(await crypto.subtle.verify("HMAC", key, expected, encoder.encode(candidate)))) {
    return challenge(true);
  }

  const expiry = String(Date.now() + maxAgeSeconds * 1000);
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(expiry));
  const signature = btoa(String.fromCodePoint(...new Uint8Array(mac)));
  return new Response(null, {
    status: 303,
    headers: {
      ...privateHeaders,
      Location: "/",
      "Set-Cookie": `__Host-access=${expiry}.${signature}; Path=/; Max-Age=${maxAgeSeconds}; Secure; HttpOnly; SameSite=Lax`,
    },
  });
}

function hasSession(request: Request, key: CryptoKey) {
  const { expiry, signature } = request.headers.get("cookie")?.match(sessionPattern)?.groups ?? {};
  if (!(expiry && signature) || Number(expiry) <= Date.now()) {
    return false;
  }
  const bytes = Uint8Array.from(atob(signature), (char) => char.codePointAt(0) ?? 0);
  return crypto.subtle.verify("HMAC", key, bytes, encoder.encode(expiry));
}

export default async function middleware(request: Request) {
  const password = process.env.AUTH_PASSWORD;
  if (!password) {
    if (process.env.AUTH_PROTECTION === "1") {
      return new Response(null, { status: 503, headers: privateHeaders });
    }
    const headers = pageHeaders(
      request.method,
      new URL(request.url).pathname,
      request.headers.get("accept") ?? ""
    );
    return headers.Location
      ? new Response(null, { status: 307, headers })
      : new Response(null, { headers: { ...passThrough, ...headers } });
  }

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
  if (request.method === "POST" && new URL(request.url).pathname === "/_access") {
    return signIn(request, password, key);
  }
  if (await hasSession(request, key)) {
    return new Response(null, { headers: { ...passThrough, ...privateHeaders } });
  }
  return request.method === "GET" && request.headers.get("accept")?.includes("text/html")
    ? challenge()
    : new Response(null, { status: 401, headers: privateHeaders });
}
