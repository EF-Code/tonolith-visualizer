import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { inject } from "@vercel/analytics";

inject({ mode: import.meta.env.PROD ? "production" : "development" });

async function start() {
  const legacy = /^\/v1\/?$/.test(location.pathname);
  if (legacy) {
    document.title = "Tonolith V1 · Fibonacci";
    await import("./polyfills");
  }
  const App = legacy ? (await import("../components/cpu-lab")).CpuLab
    : (await import("../components/replay")).Replay;
  createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
}
void start();
