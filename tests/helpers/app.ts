import { resolve } from "node:path";
import { applyMigrations } from "../../scripts/lib/migrations";
import { NodeD1, asD1 } from "../../scripts/lib/node-d1";
import { derivePassword, type Env } from "../../src/worker/auth";
import { handleApi } from "../../src/worker/index";

export const DEMO_PASSWORD = "Prueba-ficticia-2026!";
export const APP_ORIGIN = "http://localhost:5173";

const seedTime = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

export interface AppHarness {
  db: NodeD1;
  env: Env;
  request: (path: string, init?: RequestInit, cookie?: string) => Promise<Response>;
  login: (email: string) => Promise<{ cookie: string; response: Response }>;
  close: () => void;
}

export async function createAppHarness(): Promise<AppHarness> {
  const db = new NodeD1(":memory:");
  applyMigrations(db, resolve(process.cwd(), "migrations"));
  const hash = await derivePassword(DEMO_PASSWORD, new Uint8Array(16).fill(7), 1000);
  const sql = db.raw();

  sql.prepare("INSERT INTO areas (id, name, enabled) VALUES (?, ?, 1)").run("area_comedor", "Comedor");
  sql.prepare("INSERT INTO areas (id, name, enabled) VALUES (?, ?, 1)").run("area_psicologia", "Atención psicológica");
  sql.prepare("INSERT INTO areas (id, name, enabled) VALUES (?, ?, 1)").run("area_social", "Asistencia social");

  const service = sql.prepare(
    "INSERT INTO services (id, slug, name, short_description, requirements, area_id, demo_label) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  service.run("svc_comedor", "beca-comedor", "Beca de comedor", "Descripción ficticia", "Requisitos ficticios", "area_comedor", "Solo demostración");
  service.run("svc_psicologia", "atencion-psicologica", "Atención psicológica", "Descripción ficticia", "Requisitos ficticios", "area_psicologia", "Solo demostración");
  service.run("svc_social", "asistencia-social", "Asistencia social", "Descripción ficticia", "Requisitos ficticios", "area_social", "Solo demostración");

  const user = sql.prepare(
    "INSERT INTO users (id, email, display_name, role, area_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  user.run("usr_ana", "ana@demo.unsch.pe", "Ana Quispe (ficticia)", "student", null, hash, seedTime);
  user.run("usr_luis", "luis@demo.unsch.pe", "Luis Huamán (ficticio)", "student", null, hash, seedTime);
  user.run("usr_comedor", "comedor@demo.unsch.pe", "Profesional Comedor (ficticio)", "professional", "area_comedor", hash, seedTime);
  user.run("usr_psicologia", "psicologia@demo.unsch.pe", "Profesional Psicología (ficticio)", "professional", "area_psicologia", hash, seedTime);
  user.run("usr_social", "social@demo.unsch.pe", "Profesional Social (ficticio)", "professional", "area_social", hash, seedTime);

  const requestInsert = sql.prepare(
    `INSERT INTO requests
       (id, student_id, service_id, current_area_id, reason, status, created_at, updated_at, attended_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  requestInsert.run("req_ana_comedor", "usr_ana", "svc_comedor", "area_comedor", "Motivo ficticio de Ana", "En revisión", seedTime, seedTime, null);
  requestInsert.run("req_luis_comedor", "usr_luis", "svc_comedor", "area_comedor", "Motivo ficticio de Luis", "En atención", seedTime, seedTime, null);
  requestInsert.run("req_ana_psicologia", "usr_ana", "svc_psicologia", "area_psicologia", "Motivo ficticio de Ana", "En atención", seedTime, seedTime, null);
  requestInsert.run("req_ana_social", "usr_ana", "svc_social", "area_social", "Motivo ficticio de Ana", "Atendida", seedTime, seedTime, seedTime);
  requestInsert.run("req_luis_social", "usr_luis", "svc_social", "area_social", "Motivo ficticio de Luis", "Solicitada", seedTime, seedTime, null);
  requestInsert.run("req_luis_comedor_2", "usr_luis", "svc_comedor", "area_comedor", "Otro motivo ficticio", "En revisión", seedTime, seedTime, null);

  const future1 = new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString();
  const future2 = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
  const past = new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString();
  const appointment = sql.prepare(
    `INSERT INTO appointments
       (id, request_id, professional_id, starts_at, place, status, cancelled_at, closed_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
  );
  appointment.run("appt_ana_comedor", "req_ana_comedor", "usr_comedor", future1, "Sala ficticia 1", "active", null, seedTime);
  appointment.run("appt_ana_psicologia", "req_ana_psicologia", "usr_psicologia", future2, "Sala ficticia 2", "active", null, seedTime);
  appointment.run("appt_ana_social_closed", "req_ana_social", "usr_social", past, "Sala ficticia 3", "closed", seedTime, seedTime);

  const env: Env = {
    DB: asD1(db),
    AI_MODE: "simulated",
    AI_REAL_AUTHORIZED: "false",
    APP_ORIGIN,
    AI: { run: async () => { throw new Error("Workers AI remoto deshabilitado en pruebas"); } },
  };

  const request = async (path: string, init: RequestInit = {}, cookie?: string) => {
    const headers = new Headers(init.headers);
    if (init.method && init.method !== "GET") headers.set("Origin", APP_ORIGIN);
    if (cookie) headers.set("Cookie", cookie);
    return handleApi(new Request(`${APP_ORIGIN}${path}`, { ...init, headers }), env);
  };

  const login = async (email: string) => {
    const response = await request(
      "/api/session",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: DEMO_PASSWORD }) },
    );
    return { response, cookie: response.headers.get("Set-Cookie")?.split(";")[0] ?? "" };
  };

  return { db, env, request, login, close: () => db.close() };
}

export async function responseJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

export function post(body: unknown, method = "POST"): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}
