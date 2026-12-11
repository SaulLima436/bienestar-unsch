// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../src/app/api/client";
import { ChatWidget } from "../../src/app/components/ChatWidget";

vi.mock("../../src/app/api/client", () => ({ api: { chat: vi.fn() } }));

describe("asistente flotante del panel profesional", () => {
  beforeEach(() => vi.mocked(api.chat).mockReset());

  it("envía una consulta al endpoint y muestra su respuesta", async () => {
    vi.mocked(api.chat).mockResolvedValue({ answer: "Hay una solicitud pendiente en tu área.", source: "available-data" });
    render(<ChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir asistente" }));
    fireEvent.change(screen.getByLabelText("Mensaje para el asistente"), { target: { value: "Resumen de pendientes" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
      await Promise.resolve();
    });
    await waitFor(() => expect(api.chat).toHaveBeenCalledWith("Resumen de pendientes"));
    expect(await screen.findByText("Hay una solicitud pendiente en tu área.")).toBeTruthy();
  });

});
