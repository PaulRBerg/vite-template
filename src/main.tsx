if (import.meta.env.DEV) {
  const { getGlobalApi } = await import("react-grab");
  getGlobalApi()?.setOptions({ activationKey: "Meta+G", keyHoldDuration: 0 });
}

import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";

import { initializeTheme } from "@/lib/theme.js";
import { routes } from "@/routes.js";

import "@/styles.css";

const cleanupTheme = initializeTheme();
import.meta.hot?.dispose(cleanupTheme);

const root = document.querySelector("#root");
if (!(root instanceof HTMLElement)) {
  throw new TypeError("The Vite template root element is missing.");
}

const router = createBrowserRouter(routes);
const app = (
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
