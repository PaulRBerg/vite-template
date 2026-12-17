import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { runnerImport } from "vite";
import type { Plugin } from "vite";

import { showcase, site } from "../src/site.js";
import { pageHeaders } from "./markdown.js";

export function publicOrigin(env: Record<string, string | undefined>) {
  const host =
    env.VERCEL_PROJECT_PRODUCTION_URL || (env.VERCEL_ENV === "production" && env.VERCEL_URL);
  const value = env.VITE_SITE_URL || (host && `https://${host}`);
  if (!value) {
    return null;
  }
  const url = new URL(value);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    !/^[a-z0-9.-]+$/u.test(url.hostname) ||
    url.href !== `${url.origin}/`
  ) {
    throw new Error(
      "VITE_SITE_URL must be an HTTP or HTTPS origin without a path, credentials, query, or fragment."
    );
  }
  return url.origin;
}

function siteHead(origin: string | null, previewOrigin: string, hasMarkdown: boolean) {
  const home = `${origin ?? previewOrigin}/`;
  const image = `${previewOrigin}/og.png`;
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${home}#website`,
    name: site.name,
    description: site.description,
    url: home,
  };
  return renderToStaticMarkup(
    <>
      <title>{site.title}</title>
      <meta content={site.description} name="description" />
      {hasMarkdown ? <link href="/index.md" rel="alternate" type="text/markdown" /> : null}
      {origin ? (
        <>
          <link href={home} rel="canonical" />
          <script type="application/ld+json">
            {JSON.stringify(website).replaceAll("<", "\\u003c")}
          </script>
        </>
      ) : null}
      <meta content="website" property="og:type" />
      <meta content={site.name} property="og:site_name" />
      <meta content={site.title} property="og:title" />
      <meta content={site.description} property="og:description" />
      <meta content={home} property="og:url" />
      <meta content={image} property="og:image" />
      <meta content="image/png" property="og:image:type" />
      <meta content="1200" property="og:image:width" />
      <meta content="630" property="og:image:height" />
      <meta content={site.imageAlt} property="og:image:alt" />
      <meta content="summary_large_image" name="twitter:card" />
      <meta content={image} name="twitter:image" />
      <meta content={site.imageAlt} name="twitter:image:alt" />
    </>
  );
}

export function homeMarkdown() {
  const nodes = showcase.nodes.map(({ name, detail }) => `- **${name}** — ${detail}`);
  return `# ${site.title}

${site.description}

## ${showcase.stackTitle}

${showcase.stackSummary}

${nodes.join("\n")}

## ${showcase.validationTitle}

${showcase.validationSummary}
`;
}

export async function renderHome() {
  const { module } = await runnerImport<typeof import("../src/routes.js")>("/src/routes.ts", {
    resolve: { tsconfigPaths: true },
  });
  const router = createMemoryRouter(module.routes);
  try {
    return renderToString(<RouterProvider router={router} />);
  } finally {
    router.dispose();
  }
}

export function sitePlugin(origin: string | null, previewOrigin: string): Plugin {
  return {
    name: "site",
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const headers = pageHeaders(
          request.method,
          request.url?.split("?")[0] ?? "",
          request.headers.accept
        );
        if (headers.Location) {
          response.writeHead(307, headers).end();
          return;
        }
        for (const [name, value] of Object.entries(headers)) {
          response.appendHeader(name, value);
        }
        next();
      });
    },
    async transformIndexHtml(html, context) {
      const body = context.server ? "" : await renderHome();
      return html
        .replace("<!--site-head-->", () => siteHead(origin, previewOrigin, !context.server))
        .replace("<!--app-->", () => body);
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "index.md", source: homeMarkdown() });
      this.emitFile({
        type: "asset",
        fileName: "llms.txt",
        source: `# ${site.name}

> ${site.description}

## Pages

- [${site.title}](${origin ?? ""}/index.md)
`,
      });
      const robots = "User-agent: *\nContent-Signal: search=yes, ai-input=yes\nAllow: /\n";
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: origin ? `${robots}\nSitemap: ${origin}/sitemap.xml\n` : robots,
      });
      if (origin) {
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${origin}/</loc></url>
</urlset>
`,
        });
      }
    },
  };
}
