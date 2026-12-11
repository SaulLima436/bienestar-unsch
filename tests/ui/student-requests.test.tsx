// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../src/app/api/client";
import { StudentRequestsPage } from "../../src/app/pages/StudentRequestsPage";
import { RouterProvider } from "../../src/app/router";

vi.mock("../../src/app/api/client", () => ({ api: { requests: vi.fn() } }));

const request = (id: string, serviceName: string) => ({
  id, serviceId: "svc_comedor", serviceName, areaId: "area_comedor", areaName: "Comedor",
  reason: "Motivo ficticio", status: "En revisión" as const,
  createdAt: "2026-01-01T12:00:00.000Z", updatedAt: "2026-01-01T12:00:00.000Z", attendedAt: null,
  nextAppointment: null,
});

describe("seguimiento de solicitudes estudiantiles", () => {
  beforeEach(() => vi.mocked(api.requests).mockReset());

  it("presenta exclusivamente los registros recibidos de la API", async () => {
    vi.mocked(api.requests).mockResolvedValue({ items: [request("req_ana", "Beca de comedor")], nextCursor: null });
    render(<RouterProvider><StudentRequestsPage /></RouterProvider>);
    expect(await screen.findByText("Beca de comedor")).toBeTruthy();
    expect(screen.queryByText("Solicitud de otra cuenta")).toBeNull();
    expect(api.requests).toHaveBeenCalledWith({ status: undefined, cursor: undefined });
  });

  it("muestra un estado vacío sin fabricar registros", async () => {
    vi.mocked(api.requests).mockResolvedValue({ items: [], nextCursor: null });
    render(<RouterProvider><StudentRequestsPage /></RouterProvider>);
    expect(await screen.findByText("Aún no tienes solicitudes")).toBeTruthy();
  });
});
