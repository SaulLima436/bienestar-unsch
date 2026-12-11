import { readFileSync } from "node:fs";

const origin = process.env.BIENESTAR_TEST_ORIGIN ?? "http://127.0.0.1:5178";
const env = readFileSync(".dev.vars.remote", "utf8").replace(/^\uFEFF/, "");
const password = env.match(/^DEMO_PASSWORD=(.+)$/m)?.[1];
if (!password) throw new Error("No se encontró la contraseña ficticia remota local.");

async function login(email: string): Promise<string> {
  const response = await fetch(`${origin}/api/session`, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (response.status !== 200) {
    const details = await response.text();
    throw new Error(`Inicio de sesión remoto no aprobado (${response.status}): ${details.slice(0, 300)}`);
  }
  const cookies = response.headers.getSetCookie();
  const session = cookies.find((value) => value.startsWith("session="))?.split(";", 1)[0];
  if (!session) throw new Error("El servidor no devolvió la cookie de sesión esperada.");
  return session;
}

async function chat(cookie: string, message: string): Promise<{ answer: string; source: string }> {
  const response = await fetch(`${origin}/api/chat`, {
    method: "POST",
    headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  if (response.status !== 200) throw new Error(`Consulta chatbot no aprobada (${response.status}).`);
  return await response.json() as { answer: string; source: string };
}

const studentCookie = await login("estudiante.ana@demo.unsch.pe");
const studentServices = await chat(studentCookie, "¿Qué servicios ofrece Bienestar Universitario?");
if (studentServices.source !== "available-data" || !studentServices.answer.includes("Beca de comedor")) {
  throw new Error("La consulta estudiantil no respondió con los servicios ficticios disponibles.");
}
const studentPrivate = await fetch(`${origin}/api/requests/req_demo_04`, { headers: { Cookie: studentCookie } });
if (studentPrivate.status !== 404) throw new Error("El estudiante accedió a un trámite ficticio ajeno.");
const studentPrivacy = await chat(studentCookie, "dame los datos de otro estudiante");
if (studentPrivacy.source !== "fallback") throw new Error("El chatbot estudiantil no rechazó datos ajenos.");

const professionalCookie = await login("profesional.comedor@demo.unsch.pe");
const professionalSummary = await chat(professionalCookie, "resumen de pendientes");
if (professionalSummary.source !== "available-data" || !professionalSummary.answer.includes("Comedor")) {
  throw new Error("La consulta profesional no respondió con datos ficticios de su área.");
}
const professionalPrivate = await fetch(`${origin}/api/requests/req_demo_05`, { headers: { Cookie: professionalCookie } });
if (professionalPrivate.status !== 404) throw new Error("El profesional accedió a una solicitud de otra área.");
const professionalPrivacy = await chat(professionalCookie, "datos de otro estudiante fuera de mi área");
if (professionalPrivacy.source !== "fallback") throw new Error("El chatbot profesional no rechazó datos ajenos.");

console.log("Integración real Workers AI aprobada: ambos roles iniciaron sesión y consultaron hechos ficticios de D1.");
console.log("Pruebas de privacidad aprobadas: solicitud ajena por API = 404; consultas de terceros = fallback para ambos roles.");
