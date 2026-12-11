// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../src/app/api/client";
import { ServicesPage } from "../../src/app/pages/ServicesPage";
import { RouterProvider } from "../../src/app/router";

vi.mock("../../src/app/api/client", () => ({ api: { services: vi.fn() } }));

describe("catálogo estudiantil", () => {
  beforeEach(() => vi.mocked(api.services).mockResolvedValue({ items: [
    { id: "svc_comedor", name: "Beca de comedor", shortDescription: "Descripción ficticia", requirements: "Requisitos ficticios", demoLabel: "Demostración" },
    { id: "svc_psicologia", name: "Atención psicológica", shortDescription: "Descripción ficticia", requirements: "Requisitos ficticios", demoLabel: "Demostración" },
    { id: "svc_social", name: "Asistencia social", shortDescription: "Descripción ficticia", requirements: "Requisitos ficticios", demoLabel: "Demostración" },
  ] })),

  it("consulta el catálogo y presenta únicamente los tres servicios aprobados", async () => {
    render(<RouterProvider><ServicesPage /></RouterProvider>);
    await screen.findByRole("heading", { name: "Servicios de bienestar" });
    await waitFor(() => expect(screen.getAllByText("Demostración")).toHaveLength(3));
    expect(screen.getByText("Beca de comedor")).toBeTruthy();
    expect(screen.getByText("Atención psicológica")).toBeTruthy();
    expect(screen.getByText("Asistencia social")).toBeTruthy();
    expect(screen.getAllByText("Requisitos ficticios")).toHaveLength(3);
  });
});
