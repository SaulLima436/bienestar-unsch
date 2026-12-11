// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { RouterProvider } from "../../src/app/router";

describe("sincronización de sesión entre pestañas", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/estudiante/solicitudes/nueva");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("actualiza el rol desde el servidor tras recibir una denegación por rol desactualizado", async () => {
    let sessionReads = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input);
      if (path === "/api/me") {
        sessionReads += 1;
        const user = sessionReads === 1
          ? { id: "usr_ana", displayName: "Ana Quispe (ficticia)", role: "student", areaId: null }
          : { id: "usr_comedor", displayName: "Profesional Comedor (ficticio)", role: "professional", areaId: "area_comedor" };
        return new Response(JSON.stringify({ user }), { status: 200 });
      }
      if (path === "/api/services") {
        return new Response(JSON.stringify({ error: { code: "FORBIDDEN", message: "Tu rol no permite realizar esta operación." } }), { status: 403 });
      }
      if (path === "/api/dashboard") {
        return new Response(JSON.stringify({
          role: "professional",
          area: { id: "area_comedor", name: "Comedor" },
          pendingCount: 0,
          todayAppointmentCount: 0,
          attendedCount: 0,
          todayAppointments: [],
          recentRequests: [],
        }), { status: 200 });
      }
      throw new Error(`Ruta de prueba inesperada: ${path}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<RouterProvider><App /></RouterProvider>);

    expect(await screen.findByRole("link", { name: "Abrir Mesa DBU" })).toBeTruthy();
    await waitFor(() => expect(sessionReads).toBe(2));
    expect(screen.getAllByText("Panel profesional").length).toBeGreaterThan(0);
  });
});
