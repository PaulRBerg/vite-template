# Vite development guidance

References: [project overview](./README.md), [dependencies and scripts](./package.json), [task recipes](./justfile), and
[Vite configuration](./vite.config.ts).

## Source conventions

- Use `kebab-case` directories and source files, including components and hooks.
- Keep explicit `.js` extensions on local TypeScript imports. The Bundler resolver maps them to source modules.
- Prefer `type` to `interface`, `unknown` to `any`, `satisfies` for constrained constants, and named exports unless a
  framework entry point requires a default export.
- Treat `null` as known-empty in UI/domain state. Use omitted or `undefined` fields at serialization boundaries.

## Vite and React

- `src/` is browser code. Do not import Node-only modules, secrets, filesystem access, or server-only Effect services
  into its module graph. Vite-exposed compile-time values must use the `VITE_` prefix.
- React 19 treats `ref` as a prop. Avoid `forwardRef` unless an imperative handle is necessary.
- React Compiler handles ordinary memoization. Do not add `useMemo` or `useCallback` as performance defaults. Follow
  compiler and hooks rules instead.
- Mount the shell through React Router with the application error boundary and a reload action. Keep the default router
  error page out of the UI.
- Keep the initial route safe to render at build time. Match the prerendered HTML during hydration.
- Keep site identity and shared copy in `src/site.ts`. Follow the
  [discovery guide](./README.md#search-and-agent-discovery) when you add public routes. Preserve HTTP 404 responses for
  unknown paths.
- React Grab runs only in development and activates with `Meta+G`.
- Render absent UI as `condition ? <Component /> : null`, not boolean coercion chains.

## Boundaries and UI

- Decode untrusted form, URL, storage, or external values with Effect Schema at the boundary. Keep decoded values typed
  and local. Do not let parser-shaped `unknown` leak through UI or domain APIs.
- Use Tailwind v4 tokens and the established spacing/color system before arbitrary values. Express real component
  variants with `tailwind-variants`. Keep global tokens and graph-specific CSS in `src/styles.css`.
- Use `accent*` tokens for interactive controls and `font-sans`/`font-display` for typography. Keep element defaults in
  `@layer base` so utilities can override them. Preserve the browser's root font size.
- Keep theme initialization in `src/main.tsx` before React mounts. Reuse `src/lib/use-theme.ts` and
  `src/ui/theme-control.tsx` for preference controls. Semantic color tokens follow the selected appearance.
- Compose interactive primitives from `@base-ui/react`. Style their parts with Tailwind. Preserve visible focus. Use
  Base UI `render` composition and set `nativeButton={false}` for button-styled links. Use `data-[starting-style]` and
  `data-[ending-style]` for transitions.
- Reuse `Button` with `size="icon"` for square icon controls. Give each icon-only control an accessible name.
- Write every class value as a static string of complete Tailwind tokens. Never build one with a template literal or
  concatenation (`` `h-1 ${extra}` ``, `"text-" + tone`), even when every piece is a full token. Express variants and
  overrides with `tailwind-variants` (`tv`), or choose between complete literals with a ternary.
  `local/no-classname-concatenation` enforces this in ESLint.

## Tooling

- Oxlint/Oxfmt owns code. ESLint owns Tailwind class correctness and React hooks. Prettier owns Markdown and YAML.
- `@typescript/native` provides TypeScript 7 for `tsc`. The `typescript` alias supplies the TypeScript 6 API required by
  ESLint. Keep both roles when updating dependencies.
- Development and preview bind to `127.0.0.1:5173` with `strictPort`. Reuse an existing server or stop the one you
  started before switching modes.

## Validation

For fewer than ten changed files, pass their paths to the scoped checks. Run the applicable commands in this order:

1. `just ox-check <paths...>` for changed code, CSS, HTML, or JSON files.
2. `just eslint-check <paths...>` for changed TS or TSX files.
3. `just prettier-check <paths...>` for changed Markdown or YAML files.
4. `just tsc-check` when TypeScript changed.
5. `just test-agent` when behavior or tests changed.
6. `just build` when the browser bundle or Vite configuration changed.

Use `just full-check` as the final aggregate check when its full-project scope is warranted. Fix only failures caused by
your changes. After browser changes, inspect the rendered app and exercise changed interactions, light/dark themes, and
relevant error states.

### Production verification

Follow the [Vercel deployment guide](./README.md#deploy-to-vercel). On private sites, verify the password gate and skip
all public bot and link preview exemptions below.

For production, enable bot protection in Challenge mode (or its equivalent) on the host or CDN for suspected automated
traffic on public UI routes. Preserve intended machine access to APIs and webhooks and allow verified crawlers where
applicable. If the configured host and edge offer no equivalent, report the gap.

Every site built from this template needs its own meaningful Open Graph and X media. Replace the starter artwork when
customizing the site. Publish a matching title, description, and accessible raster image in the initial HTML. Give the
image an absolute URL, dimensions, and descriptive alt text, and select the large-image card on X. Keep the headline and
focal artwork inside the central square so mobile crops preserve the message.

For public link previews, allow anonymous `GET` and `HEAD` requests to each shareable page, `/robots.txt` when present,
and the exact Open Graph and X Card media URLs those pages publish. Configure the exception by method and public path so
preview clients can read the original HTML and media without cookies or a browser challenge. After deployment, check
that the HTML contains the intended tags and the media URL returns the declared content type.

Search crawlers and agents read more than the pages. When the site publishes them, add `/sitemap.xml`, `/llms.txt`, and
the Markdown version of each page (for example `/index.md`) to the same exception. Bot protection challenges every
client that the host does not verify, so a path outside the exception returns a challenge page in place of the file.

On Vercel, the exception is a firewall rule with the Bypass action. Read it with
`vercel firewall rules inspect '<rule-name>' --json`. Stage the new path list with
`vercel firewall rules update '<rule-name>' --condition '<json>'`. `--condition` replaces every condition, so repeat the
existing method condition and every existing path. Review the draft with `vercel firewall diff`. Publish it with
`vercel firewall publish` only after the owner approves the diff. Then request each added path without cookies and check
its status and content type.

After deploying a public site, open the public origin in a fresh, isolated browser tab without signing in. Verify the
expected homepage heading against `src/site.ts`. If the app has client-side routes, open a representative route directly
on the deployed origin and verify that it renders its expected UI.
