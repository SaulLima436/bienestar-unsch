// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../src/app/api/client";
import { StudentAppointmentsPage } from "../../src/app/pages/StudentAppointmentsPage";

vi.mock("../../src/app/api/client", () => ({ api: { appointments: vi.fn() } }));

const appointment = {
  id: "appt_ficticia", requestId: "req_ficticia", serviceId: "svc_comedor", serviceName: "Beca de comedor",
  startsAt: "2026-12-20T15:00:00.000Z", place: "Sala ficticia",
};

describe("citas y pases estudiantiles", () => {
  beforeEach(() => vi.mocked(api.appointments).mockReset());

  it("muestra las citas vigentes recibidas de la API como pases digitales", async () => {
    vi.mocked(api.appointments).mockResolvedValue({ items: [appointment], nextCursor: null });
    render(<StudentAppointmentsPage />);
    expect(await screen.findByText("Beca de comedor")).toBeTruthy();
    expect(screen.getByText("Sala ficticia")).toBeTruthy();
    expect(api.appointments).toHaveBeenCalledWith();
  });

  it("muestra un estado vacío cuando no hay citas vigentes", async () => {
    vi.mocked(api.appointments).mockResolvedValue({ items: [], nextCursor: null });
    render(<StudentAppointmentsPage />);
    expect(await screen.findByText("No tienes citas vigentes")).toBeTruthy();
  });
});
