import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  // Por defecto no hay llamadas remotas. Solo el preflight de integración
  // explícito puede habilitar proxies D1/Workers AI a recursos ficticios.
  plugins: [
    react(),
    cloudflare({
      remoteBindings: process.env.BIENESTAR_REMOTE_TEST === "true",
      persistState: { path: ".cloudflare/state" },
    }),
  ],
});
