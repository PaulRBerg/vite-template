import { fileURLToPath, URL } from "node:url";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

import { publicOrigin, sitePlugin } from "./scripts/site.js";

const localServer = { host: "127.0.0.1", port: 5173, strictPort: true };

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["VITE_SITE_URL", "VERCEL_"]);
  const origin = publicOrigin(env);
  const previewOrigin =
    env.VERCEL_ENV === "preview" && env.VERCEL_URL && !env.VITE_SITE_URL
      ? `https://${env.VERCEL_URL}`
      : (origin ?? `http://${localServer.host}:${localServer.port}`);

  return {
    appType: "mpa",
    define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(previewOrigin) },
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
      sitePlugin(origin, previewOrigin),
    ],
    build: {
      // Bundle size is not a concern for these apps, so never warn about it.
      chunkSizeWarningLimit: Infinity,
      emptyOutDir: true,
      outDir: "dist",
    },
    preview: localServer,
    server: localServer,
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("src", import.meta.url)),
      },
    },
  };
});
