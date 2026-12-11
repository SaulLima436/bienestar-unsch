import type { Role, UserSummary } from "../shared/types";
import { authRequired, forbidden } from "./http";

export interface Env {
  DB: D1Database;
  AI?: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> };
  AI_MODE?: string;
  AI_REAL_AUTHORIZED?: string;
  APP_ORIGIN?: string;
  ASSETS?: { fetch: (request: Request) => Promise<Response> };
}

export interface AuthContext {
  user: UserSummary;
  tokenHash: string;
}

const encoder = new TextEncoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toHex(new Uint8Array(digest));
}

export async function derivePassword(
  password: string,
  salt?: Uint8Array,
  iterations = 120000,
): Promise<string> {
  const sourceSalt = salt ?? crypto.getRandomValues(new Uint8Array(16));
  // Copy into an ArrayBuffer-backed view for the Web Crypto TypeScript types.
  const saltBuffer = new ArrayBuffer(sourceSalt.byteLength);
  const actualSalt = new Uint8Array(saltBuffer);
  actualSalt.set(sourceSalt);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: actualSalt, iterations, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return `pbkdf2$${iterations}$${bytesToBase64(actualSalt)}$${bytesToBase64(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1) return false;
  let salt: Uint8Array;
  try {
    salt = base64ToBytes(parts[2]);
  } catch {
    return false;
  }
  const expected = await derivePassword(password, salt, iterations);
  return timingSafeEqual(expected, stored);
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function parseCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export function sessionCookie(token: string, secure: boolean): string {
  const attributes = [
    `session=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=28800",
  ];
  if (secure) attributes.push("Secure");
  return attributes.join("; ");
}

export function clearedSessionCookie(secure: boolean): string {
  const attributes = [
    "session=",
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=0",
  ];
  if (secure) attributes.push("Secure");
  return attributes.join("; ");
}

export function isSecureRequest(request: Request): boolean {
  return new URL(request.url).protocol === "https:";
}

export function assertOrigin(request: Request, env: Env): void {
  const origin = request.headers.get("Origin");
  const expected = env.APP_ORIGIN ?? new URL(request.url).origin;
  if (!origin || origin !== expected) {
    throw forbidden("El origen de la solicitud no está permitido.");
  }
}

interface SessionRow {
  user_id: string;
  email: string;
  display_name: string;
  role: Role;
  area_id: string | null;
  expires_at: string;
}

export async function getSession(request: Request, env: Env): Promise<AuthContext | null> {
  const token = parseCookie(request, "session");
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT s.user_id, u.email, u.display_name, u.role, u.area_id, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`,
  )
    .bind(tokenHash)
    .first<SessionRow>();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  return {
    tokenHash,
    user: {
      id: row.user_id,
      displayName: row.display_name,
      role: row.role,
      areaId: row.area_id,
    },
  };
}

export async function requireSession(request: Request, env: Env): Promise<AuthContext> {
  const session = await getSession(request, env);
  if (!session) {
    throw authRequired();
  }
  return session;
}

export function requireRole(session: AuthContext, role: Role): void {
  if (session.user.role !== role) {
    throw forbidden("Tu rol no permite realizar esta operación.");
  }
}
