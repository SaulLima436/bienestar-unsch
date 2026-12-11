import { bindings, defineConfig } from "cf/config";

// Configuración local y preparación de despliegue. No se crean recursos remotos
// durante el desarrollo: el binding D1 sin identificador se resuelve en local.
export default defineConfig(({ mode }) => {
  const production = mode === "production";
  const realAi = production && process.env.BIENESTAR_REAL_AI === "true";

  return {
    worker: {
      name: "bienestar-unsch",
      compatibilityDate: "2026-12-09",
      entrypoint: "./src/worker/index.ts",
      env: {
        // Development retains the existing local D1. Production only binds
        // the dedicated ID supplied by the deployment session.
        DB: bindings.d1({
          id: production
            ? process.env.BIENESTAR_D1_ID ?? "00000000-0000-4000-8000-000000000001"
            : "00000000-0000-4000-8000-000000000001",
          name: "bienestar-unsch-db",
        }),
        AI: bindings.ai(),
        AI_MODE: bindings.text(realAi ? "real" : "simulated"),
        AI_REAL_AUTHORIZED: bindings.text(realAi ? "true" : "false"),
        APP_ORIGIN: production
          ? process.env.BIENESTAR_APP_ORIGIN
            ? bindings.text(process.env.BIENESTAR_APP_ORIGIN)
            : undefined
          : bindings.text("http://localhost:5173"),
      },
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: ["/api/*"],
      },
      workersDev: true,
    },
  };
});
