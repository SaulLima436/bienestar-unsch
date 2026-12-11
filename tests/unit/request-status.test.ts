import { describe, expect, it } from "vitest";
import {
  canDerive,
  canScheduleAppointment,
  isAllowedTransition,
  isTerminalStatus,
  nextRequestStatus,
} from "../../src/worker/domain/request-status";
import { appointmentInterval, intervalsOverlap } from "../../src/worker/domain/appointments";

describe("ciclo de vida de solicitudes", () => {
  it("avanza solo por la secuencia autorizada y termina en Atendida", () => {
    expect(nextRequestStatus("Solicitada")).toBe("En revisión");
    expect(nextRequestStatus("En revisión")).toBe("En atención");
    expect(nextRequestStatus("En atención")).toBe("Atendida");
    expect(nextRequestStatus("Atendida")).toBeNull();
    expect(isAllowedTransition("Solicitada", "En atención")).toBe(false);
    expect(isAllowedTransition("En atención", "Atendida")).toBe(true);
  });

  it("permite citas solo en revisión y atención, y derivar solo antes del cierre", () => {
    expect(canScheduleAppointment("Solicitada")).toBe(false);
    expect(canScheduleAppointment("En revisión")).toBe(true);
    expect(canScheduleAppointment("En atención")).toBe(true);
    expect(canScheduleAppointment("Atendida")).toBe(false);
    expect(canDerive("En revisión")).toBe(true);
    expect(canDerive("Atendida")).toBe(false);
    expect(isTerminalStatus("Atendida")).toBe(true);
  });
});

describe("intervalos de cita de 30 minutos", () => {
  const start = "2026-12-12T15:00:00.000Z";

  it("rechaza superposición y admite bloques adyacentes", () => {
    const a = appointmentInterval(start);
    const overlap = appointmentInterval("2026-12-12T15:29:59.999Z");
    const adjacent = appointmentInterval("2026-12-12T15:30:00.000Z");
    expect(a.end - a.start).toBe(30 * 60 * 1000);
    expect(intervalsOverlap(a, overlap)).toBe(true);
    expect(intervalsOverlap(a, adjacent)).toBe(false);
  });
});
