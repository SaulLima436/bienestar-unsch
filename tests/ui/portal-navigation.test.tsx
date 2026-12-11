// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Layout } from "../../src/app/components/Layout";
import { RouterProvider } from "../../src/app/router";

const student = { id: "s1", displayName: "Estudiante ficticia", role: "student" as const, areaId: null };
const professional = { id: "p1", displayName: "Profesional ficticia", role: "professional" as const, areaId: "area_comedor" };

describe("navegación por rol", () => {
  it("mantiene el portal estudiantil separado del panel profesional", () => {
    const { unmount } = render(
      <RouterProvider><Layout user={student} onLogout={() => undefined}><h2>Inicio de estudiante</h2></Layout></RouterProvider>,
    );
    const nav = screen.getByRole("navigation", { name: "Navegación principal" });
    expect(within(nav).getByRole("link", { name: "Servicios" })).toBeTruthy();
    expect(within(nav).getByRole("link", { name: "Mis trámites" })).toBeTruthy();
    expect(within(nav).queryByRole("link", { name: "Mesa DBU" })).toBeNull();
    unmount();

    render(
      <RouterProvider><Layout user={professional} onLogout={() => undefined}><h2>Panel profesional</h2></Layout></RouterProvider>,
    );
    const professionalNav = screen.getByRole("navigation", { name: "Navegación principal" });
    expect(within(professionalNav).getByRole("link", { name: "Mesa DBU" })).toBeTruthy();
    expect(within(professionalNav).queryByRole("link", { name: "Servicios" })).toBeNull();
  });

  it("incluye marcas originales con texto alternativo y acceso flotante al asistente", () => {
    render(<RouterProvider><Layout user={student} onLogout={() => undefined}>Contenido</Layout></RouterProvider>);
    expect(screen.getAllByAltText("Escudo de la UNSCH")).toHaveLength(1);
    expect(screen.getByText("UNSCH")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Abrir asistente" })).toBeTruthy();
  });
});
