import { describe, expect, it } from "vitest";
import {
  codePointLength,
  decodeCursor,
  encodeCursor,
  isFutureUtcIso,
  isValidEmail,
  isValidId,
  isValidUtcIso,
  normalizeRequiredText,
  parseLimit,
} from "../../src/shared/validation";

describe("validaciones compartidas", () => {
  it("cuenta puntos de código Unicode y recorta entradas obligatorias", () => {
    expect(codePointLength("🌱".repeat(500))).toBe(500);
    expect(normalizeRequiredText(`  ${"🌱".repeat(500)}  `, 500)).toBe("🌱".repeat(500));
    expect(normalizeRequiredText("   ", 500)).toBeNull();
    expect(normalizeRequiredText("🌱".repeat(501), 500)).toBeNull();
  });

  it("valida identificadores y correos normalizados sin aceptar espacios", () => {
    expect(isValidId("area_social-1")).toBe(true);
    expect(isValidId("../secret")).toBe(false);
    expect(isValidId("x".repeat(65))).toBe(false);
    expect(isValidEmail(" Ana@Demo.UNSCH.pe ")).toBe(true);
    expect(isValidEmail("ana @demo.pe")).toBe(false);
  });

  it("acepta solo fechas UTC reales con milisegundos y fechas futuras", () => {
    expect(isValidUtcIso("2026-12-12T15:30:00.000Z")).toBe(true);
    expect(isValidUtcIso("2026-02-30T15:30:00.000Z")).toBe(false);
    expect(isValidUtcIso("2026-12-12T15:30:00Z")).toBe(false);
    expect(isFutureUtcIso("2026-12-12T15:30:00.000Z", new Date("2026-12-11T00:00:00.000Z"))).toBe(true);
    expect(isFutureUtcIso("2026-12-10T15:30:00.000Z", new Date("2026-12-11T00:00:00.000Z"))).toBe(false);
  });

  it("aplica paginación predeterminada y límites de 1 a 50", () => {
    expect(parseLimit(null)).toEqual({ ok: true, value: 20 });
    expect(parseLimit("1")).toEqual({ ok: true, value: 1 });
    expect(parseLimit("50")).toEqual({ ok: true, value: 50 });
    for (const value of ["0", "51", "1.5", "-1", "abc"]) {
      expect(parseLimit(value).ok).toBe(false);
    }
  });

  it("codifica y decodifica cursores por recurso y rechaza valores manipulados", () => {
    const payload = { v: 1 as const, resource: "requests" as const, at: "2026-12-11T15:00:00.000Z", id: "req_demo_01" };
    const cursor = encodeCursor(payload);
    expect(cursor).not.toContain("=");
    expect(decodeCursor(cursor, "requests")).toEqual(payload);
    expect(() => decodeCursor(cursor, "history")).toThrow("invalid cursor");
    expect(() => decodeCursor("!", "requests")).toThrow("invalid cursor");
    expect(() => decodeCursor("a".repeat(513), "requests")).toThrow("invalid cursor");
  });
});
