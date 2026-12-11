import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { derivePassword } from "../src/worker/auth";
import { executeLocalBatch, type LocalSqlStatement } from "./lib/cf-d1";

function resolvePassword(): string {
  if (process.env.DEMO_PASSWORD) return process.env.DEMO_PASSWORD;
  const envFile = resolve(process.cwd(), ".dev.vars");
  if (existsSync(envFile)) {
    const line = readFileSync(envFile, "utf8")
      .split(/\r?\n/)
      .find((entry) => entry.startsWith("DEMO_PASSWORD="));
    if (line?.slice("DEMO_PASSWORD=".length)) return line.slice("DEMO_PASSWORD=".length);
  }
  const generated = `Demo-${crypto.randomUUID().slice(0, 12)}`;
  const prefix = existsSync(envFile) && readFileSync(envFile, "utf8").length > 0 ? "\n" : "";
  writeFileSync(
    envFile,
    `${prefix}# Archivo local excluido de Git. Solo credenciales ficticias.\nDEMO_PASSWORD=${generated}\n`,
    { encoding: "utf8", flag: "a" },
  );
  console.log(`Se generó una contraseña ficticia en ${envFile}`);
  return generated;
}

const password = resolvePassword();
const passwordHash = await derivePassword(password);
const now = new Date();
const iso = (hours: number): string => new Date(now.getTime() + hours * 60 * 60 * 1000).toISOString();
const createdAt = iso(-72);
const statements: LocalSqlStatement[] = [];

const areas = [
  ["area_comedor", "Comedor"],
  ["area_psicologia", "Atención psicológica"],
  ["area_social", "Asistencia social"],
];
for (const [id, name] of areas) {
  statements.push({ sql: "INSERT OR IGNORE INTO areas (id, name, enabled) VALUES (?, ?, 1)", params: [id, name] });
}

const services = [
  ["svc_comedor", "beca-comedor", "Beca de comedor", "Orientación sobre el servicio ficticio de alimentación universitaria.", "Ser estudiante matriculado (dato ficticio de demostración) y presentar motivo breve.", "area_comedor"],
  ["svc_psicologia", "atencion-psicologica", "Atención psicológica", "Orientación y acompañamiento psicológico de demostración.", "Ser estudiante matriculado (dato ficticio de demostración) y describir brevemente el motivo.", "area_psicologia"],
  ["svc_social", "asistencia-social", "Asistencia social", "Apoyo social de demostración para estudiantes.", "Ser estudiante matriculado (dato ficticio de demostración) y presentar una solicitud breve.", "area_social"],
];
for (const [id, slug, name, description, requirements, areaId] of services) {
  statements.push({
    sql: "INSERT OR IGNORE INTO services (id, slug, name, short_description, requirements, area_id, demo_label) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: [id, slug, name, description, requirements, areaId, "Información ficticia de demostración"],
  });
}

const users = [
  ["usr_est_ana", "estudiante.ana@demo.unsch.pe", "Ana Quispe (ficticia)", "student", null],
  ["usr_est_luis", "estudiante.luis@demo.unsch.pe", "Luis Huamán (ficticio)", "student", null],
  ["usr_pro_comedor", "profesional.comedor@demo.unsch.pe", "Rosa Condori (ficticia)", "professional", "area_comedor"],
  ["usr_pro_psico", "profesional.psicologia@demo.unsch.pe", "Carlos Ayala (ficticio)", "professional", "area_psicologia"],
  ["usr_pro_social", "profesional.social@demo.unsch.pe", "Elena Palomino (ficticia)", "professional", "area_social"],
] as const;
for (const [id, email, name, role, areaId] of users) {
  statements.push({
    sql: "INSERT OR IGNORE INTO users (id, email, display_name, role, area_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: [id, email, name, role, areaId, passwordHash, createdAt],
  });
}

const requests = [
  ["req_demo_01", "usr_est_ana", "svc_comedor", "area_comedor", "Motivo ficticio: consulta sobre la beca de comedor.", "En revisión", iso(-48), iso(-20), null],
  ["req_demo_02", "usr_est_ana", "svc_psicologia", "area_psicologia", "Motivo ficticio: solicitud de orientación psicológica.", "Solicitada", iso(-40), iso(-40), null],
  ["req_demo_03", "usr_est_ana", "svc_social", "area_social", "Motivo ficticio: apoyo social para materiales.", "Atendida", iso(-90), iso(-30), iso(-30)],
  ["req_demo_04", "usr_est_luis", "svc_comedor", "area_comedor", "Motivo ficticio: información sobre alimentación.", "En atención", iso(-30), iso(-10), null],
  ["req_demo_05", "usr_est_luis", "svc_social", "area_social", "Motivo ficticio: orientación social.", "En revisión", iso(-24), iso(-12), null],
] as const;
for (const [id, studentId, serviceId, areaId, reason, status, created, updated, attended] of requests) {
  statements.push({
    sql: "INSERT OR IGNORE INTO requests (id, student_id, service_id, current_area_id, reason, status, created_at, updated_at, attended_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    params: [id, studentId, serviceId, areaId, reason, status, created, updated, attended],
  });
}

const appointments = [
  ["appt_demo_01", "req_demo_01", "usr_pro_comedor", iso(24), "Sala ficticia 1", "active", null, null, iso(-20)],
  ["appt_demo_02", "req_demo_05", "usr_pro_social", iso(48), "Oficina ficticia 2", "active", null, null, iso(-12)],
  ["appt_demo_03", "req_demo_03", "usr_pro_social", iso(-30), "Oficina ficticia 3", "closed", null, iso(-30), iso(-30)],
] as const;
for (const [id, requestId, professionalId, startsAt, place, status, cancelledAt, closedAt, created] of appointments) {
  statements.push({
    sql: "INSERT OR IGNORE INTO appointments (id, request_id, professional_id, starts_at, place, status, cancelled_at, closed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    params: [id, requestId, professionalId, startsAt, place, status, cancelledAt, closedAt, created],
  });
}

executeLocalBatch(statements);
console.log("Datos ficticios cargados en D1 local. No se reemplazaron registros existentes.");
console.log("Cuentas estudiantiles: estudiante.ana@demo.unsch.pe y estudiante.luis@demo.unsch.pe");
console.log("Cuentas profesionales: profesional.comedor@demo.unsch.pe, profesional.psicologia@demo.unsch.pe y profesional.social@demo.unsch.pe");
console.log("Contraseña compartida ficticia: consulta DEMO_PASSWORD en el archivo local .dev.vars.");
