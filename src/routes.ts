import { AppErrorBoundary } from "@/app-error-boundary.js";
import { App } from "@/app.js";

export const routes = [{ Component: App, ErrorBoundary: AppErrorBoundary, path: "*" }];
