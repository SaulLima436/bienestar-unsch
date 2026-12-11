// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../src/app/api/client";
import { ProfessionalRequestDetailPage } from "../../src/app/pages/ProfessionalRequestDetailPage";
import { RouterProvider } from "../../src/app/router";

vi.mock("../../src/app/api/client", () => ({ api: {
  request: vi.fn(), updateStatus: vi.fn(), derivationAreas: vi.fn(), appointments: vi.fn(), createAppointment: vi.fn(),
} }));

const current = {
  id: "req_ficticia", serviceId: "svc_comedor", serviceName: "Beca de comedor",
  areaId: "area_comedor", areaName: "Comedor", reason: "Motivo ficticio",
  status: "Solicitada" as const, createdAt: "2026-01-01T12:00:00.000Z",
  updatedAt: "2026-01-01T12:00:00.000Z", attendedAt: null, nextAppointment: null,
};

describe("avance de estado profesional", () => {
  beforeEach(() => {
    vi.mocked(api.request).mockResolvedValue(current);
    vi.mocked(api.updateStatus).mockReset();
    vi.mocked(api.derivationAreas).mockResolvedValue({ items: [{ id: "area_social", name: "Asistencia social" }] });
    vi.mocked(api.createAppointment).mockReset();
  });

  it("avanza solo al siguiente estado permitido y refleja la respuesta del servidor", async () => {
    vi.mocked(api.updateStatus).mockResolvedValue({ ...current, status: "En revisión" });
    render(<RouterProvider><ProfessionalRequestDetailPage id="req_ficticia" /></RouterProvider>);
    fireEvent.click(await screen.findByRole("button", { name: "Pasar a En revisión" }));
    await waitFor(() => expect(api.updateStatus).toHaveBeenCalledWith("req_ficticia", "En revisión"));
    expect(await screen.findByText("En revisión", { selector: "li.current" })).toBeTruthy();
  });
});
