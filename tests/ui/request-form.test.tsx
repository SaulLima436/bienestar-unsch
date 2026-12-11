// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "../../src/app/router";
import { NewRequestPage } from "../../src/app/pages/NewRequestPage";

const apiMock = vi.hoisted(() => ({ services: vi.fn(), createRequest: vi.fn() }));
vi.mock("../../src/app/api/client", () => ({ api: apiMock }));

const catalog = { items: [
  { id: "svc_comedor", name: "Beca de comedor", shortDescription: "Descripción ficticia", requirements: "Requisitos ficticios", demoLabel: "Demostración" },
  { id: "svc_psicologia", name: "Atención psicológica", shortDescription: "Descripción ficticia", requirements: "Requisitos ficticios", demoLabel: "Demostración" },
  { id: "svc_social", name: "Asistencia social", shortDescription: "Descripción ficticia", requirements: "Requisitos ficticios", demoLabel: "Demostración" },
] };

describe("formulario común de solicitud", () => {
  beforeEach(() => {
    apiMock.services.mockResolvedValue(catalog);
    apiMock.createRequest.mockReset();
  });

  it("carga los servicios del backend y envía solo servicio y motivo", async () => {
    apiMock.createRequest.mockResolvedValue({ id: "req_nuevo", status: "Solicitada", areaName: "Comedor" });
    render(<RouterProvider><NewRequestPage /></RouterProvider>);
    await screen.findByRole("option", { name: "Beca de comedor" });
    fireEvent.change(screen.getByLabelText("Servicio"), { target: { value: "svc_comedor" } });
    fireEvent.change(screen.getByLabelText("Motivo breve"), { target: { value: "Motivo ficticio de prueba" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar solicitud" }));
    await waitFor(() => expect(apiMock.createRequest).toHaveBeenCalledWith("svc_comedor", "Motivo ficticio de prueba"));
  });

  it("rechaza más de 500 puntos Unicode y mantiene el texto para corregirlo", async () => {
    render(<RouterProvider><NewRequestPage /></RouterProvider>);
    await screen.findByRole("option", { name: "Beca de comedor" });
    fireEvent.change(screen.getByLabelText("Servicio"), { target: { value: "svc_comedor" } });
    const textarea = screen.getByLabelText("Motivo breve") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "ñ".repeat(501) } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar solicitud" }));
    expect(screen.getAllByText("El motivo no puede superar los 500 caracteres.")).toHaveLength(2);
    expect(textarea.value).toBe("ñ".repeat(501));
    expect(apiMock.createRequest).not.toHaveBeenCalled();
  });
});
