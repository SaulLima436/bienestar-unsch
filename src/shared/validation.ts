import type { CursorPayload, RequestStatus } from "./types";
import { REQUEST_STATUSES } from "./types";

/** Longitud en puntos de código Unicode, no en unidades UTF-16. */
export function codePointLength(value: string): number {
  return Array.from(value).length;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length && actual.every((key, i) => key === expected[i]);
}

/** Recorta espacios extremos y valida longitud. Devuelve null si no es válido. */
export function normalizeRequiredText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (codePointLength(trimmed) > maxLength) return null;
  return trimmed;
}

export function isValidId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function isValidUtcIso(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_UTC.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

export function isFutureUtcIso(value: unknown, now = new Date()): value is string {
  return isValidUtcIso(value) && new Date(value).getTime() > now.getTime();
}

export function isValidRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === "string" && (REQUEST_STATUSES as readonly string[]).includes(value);
}

export function isValidEmail(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const normalized = value.trim().toLowerCase();
  if (normalized.length === 0 || normalized.length > 254 || /\s/.test(normalized)) return false;
  const parts = normalized.split("@");
  return parts.length === 2 && parts[0].length > 0 && parts[1].length > 0;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidPassword(value: unknown): value is string {
  return typeof value === "string" && codePointLength(value) >= 1 && codePointLength(value) <= 256;
}

export interface LimitResult {
  ok: boolean;
  value: number;
}

export function parseLimit(raw: string | null): LimitResult {
  if (raw === null || raw === "") return { ok: true, value: 20 };
  if (!/^\d+$/.test(raw)) return { ok: false, value: 20 };
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 50) return { ok: false, value: 20 };
  return { ok: true, value };
}

function base64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(value: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function encodeCursor(payload: CursorPayload): string {
  return base64UrlEncode(JSON.stringify(payload));
}

export function decodeCursor(
  raw: string | null,
  resource: CursorPayload["resource"],
): CursorPayload | null {
  if (raw === null || raw === "") return null;
  if (raw.length > 512) throw new Error("invalid cursor");
  const decoded = base64UrlDecode(raw);
  if (decoded === null) throw new Error("invalid cursor");
  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded);
  } catch {
    throw new Error("invalid cursor");
  }
  if (!isPlainObject(parsed) || !hasExactKeys(parsed, ["v", "resource", "at", "id"])) {
    throw new Error("invalid cursor");
  }
  if (parsed.v !== 1 || parsed.resource !== resource) throw new Error("invalid cursor");
  if (!isValidUtcIso(parsed.at) || !isValidId(parsed.id)) throw new Error("invalid cursor");
  return {
    v: 1,
    resource,
    at: parsed.at,
    id: parsed.id,
  };
}
