import { fileURLToPath, URL } from "node:url";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const localServer = { host: "127.0.0.1", port: 5173, strictPort: true };

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["VITE_SITE_URL", "VERCEL_"]);
  const deploymentHost =
    env.VERCEL_ENV === "production"
      ? env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL
      : env.VERCEL_URL;
  const siteUrl = new URL(
    env.VITE_SITE_URL ||
      (deploymentHost
        ? `https://${deploymentHost}`
        : `http://${localServer.host}:${localServer.port}`)
  );
  if (siteUrl.protocol !== "https:" && siteUrl.protocol !== "http:") {
    throw new Error("VITE_SITE_URL must be an absolute HTTP or HTTPS URL.");
  }

  return {
    define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(siteUrl.origin) },
    plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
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
