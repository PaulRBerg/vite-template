# Vite Template [![Vite 8][vite-badge]][vite] [![React 19][react-badge]][react] [![TypeScript][typescript-badge]][typescript] [![License: MIT][license-badge]][license]

[vite]: https://vite.dev/
[vite-badge]: https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white
[react]: https://react.dev/
[react-badge]: https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white
[typescript]: https://www.typescriptlang.org/
[typescript-badge]: https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white
[license]: ./LICENSE.MD
[license-badge]: https://img.shields.io/badge/License-MIT-orange.svg

A production-ready static Vite template for React 19 and TypeScript, with React Compiler, Tailwind CSS v4, Base UI,
Effect, React Router, and a focused component showcase.

## Use this template

Select [Use this template](https://github.com/PaulRBerg/vite-template/generate) to create a repository, or clone it
directly:

```sh
git clone https://github.com/PaulRBerg/vite-template.git my-app
cd my-app
bun install
just --list
```

## Prerequisites

- [Bun](https://bun.sh) for dependencies and package scripts
- [Ni](https://github.com/antfu-collective/ni) for the commands used by the Just recipes
- [Just](https://just.systems) for the project command runner

## Commands

### Development

| Command        | Purpose                                     |
| -------------- | ------------------------------------------- |
| `just dev`     | Start the Vite development server.          |
| `just build`   | Create the production static build.         |
| `just preview` | Serve an existing production build locally. |
| `just clean`   | Remove build artifacts.                     |

Development and preview both use `http://127.0.0.1:5173` and fail if the port is occupied. React Grab is available in
development with `Meta+G`.

The equivalent package scripts are `bun run dev`, `bun run build`, and `bun run preview`.

### Quality and tests

| Command                          | Purpose                                           |
| -------------------------------- | ------------------------------------------------- |
| `just ox-check <paths...>`       | Check supported source formatting and lint rules. |
| `just ox-write <paths...>`       | Apply supported source formatting and lint fixes. |
| `just eslint-check <paths...>`   | Check React hooks and complete Tailwind tokens.   |
| `just eslint-write <paths...>`   | Apply ESLint fixes.                               |
| `just prettier-check <paths...>` | Check Markdown and YAML formatting.               |
| `just prettier-write <paths...>` | Format Markdown and YAML.                         |
| `just tsc-check`                 | Type-check the project.                           |
| `just test`                      | Run the Vitest suite.                             |
| `just full-check`                | Run lint, formatting, types, tests, and build.    |

`bun run test` runs the test script; `just test-agent` uses concise agent output. Code formatting and linting use
Oxlint/Oxfmt, with ESLint for React hooks and Tailwind classes. Type checking uses TypeScript 7, while ESLint uses the
TypeScript 6 compatibility API. See [`AGENTS.md`](./AGENTS.md) for source conventions and the required validation order
when contributing.

## Structure and customization

The showcase lives in `src/`: its module-graph visual, Button variants, Base UI dialog, and local Effect Schema email
validation are intentionally small examples rather than an application architecture. Keep browser code in that graph;
place reusable UI in `src/ui/` and shared non-UI helpers in `src/lib/`.

Customize the visual system in `src/styles.css`, compose accessible interactions from Base UI primitives, and extend the
showcase from `src/app.tsx`. Interactive controls use `accent`, `accent-hover`, `accent-foreground`, `accent-ink`, and
`accent-soft` tokens. Sans, display, and mono font roles let you change typography without rewriting components. The
defaults retain the showcase's violet palette and system fonts. `Button` includes a square `icon` size, demonstrated by
the theme controls and dialog close action.

The optional `ThemeControl` offers System, Light, and Dark. `src/lib/theme.ts` validates and stores the choice under
`vite-template.theme`, synchronizes it across tabs, and applies it before React mounts. Storage failures leave the
current session usable. CSS `color-scheme` and `light-dark()` follow live OS changes in System mode. Customize the
storage key for each application. The theme tests use the existing Node Vitest environment.

The client mounts through React Router with a catch-all route and a styled error boundary with a reload action. Add
routes in `src/main.tsx`; production hosting must serve `index.html` for client routes. Theme initialization sits
outside the router, so error recovery retains the selected appearance.

### Cookie consent

The footer's `CookieConsent` stores a choice under `cookie-consent` in local storage and lets visitors change it. The
starter ships without tracking or optional cookies. Customize the copy in `src/ui/cookie-consent.tsx` to explain what
each optional feature does before enabling it.

```tsx
import { useCookieConsent } from "@/lib/cookie-consent.js";

function OptionalFeatures() {
  const consent = useCookieConsent();
  return consent === "granted" ? <OptionalWidget /> : null;
}
```

Load optional scripts only inside the mounted widget. Its effect cleanup should stop tracking and clear its cookies when
consent changes to `"denied"` or `null` (no saved choice).

### Link previews

Replace `artwork/social-preview.svg` and update the title, descriptions, and image alt text in `index.html`. Keep the
headline and main illustration inside the central 630 × 630 square. Export the 1200 × 630 image on macOS with
`sips -s format png artwork/social-preview.svg --out public/og.png`.

Vercel builds use the production domain in production and the deployment URL for previews. To use a custom domain or
deploy elsewhere, set `VITE_SITE_URL` to the public origin in the build environment before running `just build`. Local
builds default to `http://127.0.0.1:5173`.

## Deploy to Vercel

Use the [Vercel CLI](https://vercel.com/docs/cli) from the app root. Sign in with `vercel login` locally. Keep
`VERCEL_TOKEN` in CI secrets only. Start with a fresh project and credentials. Never copy a template's `.vercel/`,
environment files or tokens. This workflow needs no Git integration. Decline any repository connection prompt.

### Link the project

Run `vercel whoami` and `vercel teams ls`. Set `TEAM` to the intended team slug and `PROJECT` to the new app name.

```sh
vercel project inspect "$PROJECT" --scope "$TEAM" --json
```

Create the project only if inspection reports that it does not exist. Resolve other errors first. If the name is taken,
choose another or confirm the existing project belongs to this app and skip creation.

```sh
vercel project create "$PROJECT" --scope "$TEAM"
vercel link --yes --project "$PROJECT" --scope "$TEAM"
vercel project inspect "$PROJECT" --scope "$TEAM" --json
cat .vercel/project.json
```

Check that `orgId` and `projectId` match the intended team and project before changing settings or deploying. For a new
project, select the Vite preset and `dist` output directory explicitly.

```sh
vercel project update "$PROJECT" --framework vite --output-directory dist --scope "$TEAM"
```

### Optional shared password

**Set access before the first deployment.** Even a plain `vercel deploy` can publish the first build to production. By
default the site is public. For a private site, run these commands for both environments. Enter a strong, unique
password at the `AUTH_PASSWORD` prompt.

```sh
vercel env add AUTH_PROTECTION --value 1 --no-sensitive --environment production,preview --scope "$TEAM"
vercel env add AUTH_PASSWORD --sensitive --environment production,preview --scope "$TEAM"
```

Keep these values server-side. Never prefix secrets with `VITE_` or put them in the client bundle, command history or
logs. A nonempty password enables [Routing Middleware](https://vercel.com/docs/routing-middleware/js-reference) on every
route, including APIs, media and link previews. With `AUTH_PROTECTION=1`, a missing or empty password returns 503. The
local Vite development and preview servers and standalone `dist/` files have no gate.

A correct password grants a 30-day, host-only session. Rotate the password and redeploy to invalidate sessions on the
new deployment. Older deployment URLs retain their original settings. To make the site public, remove both variables and
redeploy.

### Build and deploy

Set `VITE_SITE_URL` to the public origin in Vercel when prebuilding for a custom domain. Pull the production settings
before each build. Keep the downloaded files in the ignored `.vercel/` directory.

```sh
vercel pull --yes --environment=production --scope "$TEAM"
vercel build --prod --scope "$TEAM"
vercel deploy --prebuilt --prod --scope "$TEAM"
```

Verify the production alias points to the ready deployment. For a private site, open it in a fresh browser session.
Confirm that the password form appears and direct media requests return 401. Try a wrong password, then sign in and
confirm the app and assets load.

## License

Licensed under the [MIT License](./LICENSE.MD).
