import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { closeSync, openSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { derivePassword } from "../src/worker/auth";

type Statement = { sql: string; params: Array<string | number | null> };

const remoteConfig = await (await import("node:fs/promises")).readFile(
  resolve(".cloudflare/deployment.local.json"),
  "utf8",
);
const remote = JSON.parse(remoteConfig.replace(/^\uFEFF/, "")) as {
  databaseId?: string;
  databaseName?: string;
};
if (!remote.databaseId || remote.databaseName !== "bienestar-unsch-db") {
  throw new Error("Falta el identificador local de la D1 dedicada.");
}

const credentialFile = resolve(".dev.vars.remote");
const password = `UNSCH-${randomBytes(24).toString("base64url")}`;
const passwordHash = await derivePassword(password);
const createdAt = new Date().toISOString();
const at = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const statements: Statement[] = [];

const areas = [
  ["area_comedor", "Comedor"],
  ["area_psicologia", "Atención psicológica"],
  ["area_social", "Asistencia social"],
];
for (const [id, name] of areas) {
  statements.push({ sql: "INSERT OR IGNORE INTO areas (id, name, enabled) VALUES (?, ?, 1)", params: [id, name] });
}

const services = [
  ["svc_comedor", "beca-comedor", "Beca de comedor", "Orientación ficticia sobre beca de comedor.", "Motivo breve ficticio.", "area_comedor"],
  ["svc_psicologia", "atencion-psicologica", "Atención psicológica", "Orientación psicológica ficticia.", "Motivo breve ficticio.", "area_psicologia"],
  ["svc_social", "asistencia-social", "Asistencia social", "Apoyo social ficticio.", "Motivo breve ficticio.", "area_social"],
];
for (const [id, slug, name, description, requirements, area] of services) {
  statements.push({
    sql: "INSERT OR IGNORE INTO services (id, slug, name, short_description, requirements, area_id, demo_label) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: [id, slug, name, description, requirements, area, "Información ficticia de demostración"],
  });
}

const users = [
  ["usr_est_ana", "estudiante.ana@demo.unsch.pe", "Ana Quispe (ficticia)", "student", null],
  ["usr_est_luis", "estudiante.luis@demo.unsch.pe", "Luis Huamán (ficticio)", "student", null],
  ["usr_pro_comedor", "profesional.comedor@demo.unsch.pe", "Rosa Condori (ficticia)", "professional", "area_comedor"],
  ["usr_pro_psico", "profesional.psicologia@demo.unsch.pe", "Carlos Ayala (ficticio)", "professional", "area_psicologia"],
  ["usr_pro_social", "profesional.social@demo.unsch.pe", "Elena Palomino (ficticia)", "professional", "area_social"],
] as const;
for (const [id, email, name, role, area] of users) {
  statements.push({
    sql: "INSERT OR IGNORE INTO users (id, email, display_name, role, area_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: [id, email, name, role, area, passwordHash, createdAt],
  });
}

const requests = [
  ["req_demo_01", "usr_est_ana", "svc_comedor", "area_comedor", "Motivo ficticio: consulta sobre beca de comedor.", "En revisión", at(-180), at(-120), null],
  ["req_demo_02", "usr_est_ana", "svc_psicologia", "area_psicologia", "Motivo ficticio: solicitud de orientación.", "Solicitada", at(-120), at(-120), null],
  ["req_demo_03", "usr_est_ana", "svc_social", "area_social", "Motivo ficticio: consulta de apoyo social.", "Atendida", at(-300), at(-30), at(-30)],
  ["req_demo_04", "usr_est_luis", "svc_comedor", "area_comedor", "Motivo ficticio: información del servicio.", "En atención", at(-90), at(-45), null],
  ["req_demo_05", "usr_est_luis", "svc_social", "area_social", "Motivo ficticio: orientación social.", "En revisión", at(-90), at(-60), null],
] as const;
for (const [id, student, service, area, reason, status, created, updated, attended] of requests) {
  statements.push({
    sql: "INSERT OR IGNORE INTO requests (id, student_id, service_id, current_area_id, reason, status, created_at, updated_at, attended_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    params: [id, student, service, area, reason, status, created, updated, attended],
  });
}

const appointments = [
  ["appt_demo_01", "req_demo_01", "usr_pro_comedor", at(1440), "Sala ficticia 1", "active", null, null, at(-120)],
  ["appt_demo_02", "req_demo_05", "usr_pro_social", at(2880), "Oficina ficticia 2", "active", null, null, at(-60)],
  ["appt_demo_03", "req_demo_03", "usr_pro_social", at(-30), "Oficina ficticia 3", "closed", null, at(-30), at(-30)],
] as const;
for (const [id, request, professional, starts, place, status, cancelled, closed, created] of appointments) {
  statements.push({
    sql: "INSERT OR IGNORE INTO appointments (id, request_id, professional_id, starts_at, place, status, cancelled_at, closed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    params: [id, request, professional, starts, place, status, cancelled, closed, created],
  });
}

const credentialFd = openSync(credentialFile, "wx", 0o600);
try {
  writeFileSync(credentialFd, `# Credencial ficticia para D1 remota; archivo ignorado por Git.\nDEMO_PASSWORD=${password}\n`, "utf8");
} finally {
  closeSync(credentialFd);
}

const cli = resolve("node_modules/cf/bin/cf");
try {
  execFileSync(process.execPath, [cli, "d1", "query", remote.databaseId, "--batch", JSON.stringify(statements)], {
    cwd: process.cwd(),
    stdio: "ignore",
    windowsHide: true,
  });
} catch {
  throw new Error("No se completó la semilla ficticia remota; revisar D1 antes de reintentar.");
}

console.log("Se cargaron servicios, cuentas y registros ficticios en D1 remota.");
console.log("La contraseña compartida quedó en .dev.vars.remote y no se mostró ni se guardó en Git.");
