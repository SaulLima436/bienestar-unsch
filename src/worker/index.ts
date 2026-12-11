import type { Env } from "./auth";
import { assertOrigin } from "./auth";
import { errorJson, HttpError, json } from "./http";
import { login, logout, me } from "./routes/session";
import { listServices } from "./routes/services";
import { createRequest, getRequest, listRequests } from "./routes/requests";
import { getDashboard } from "./routes/dashboard";
import { updateStatus } from "./routes/request-status";
import { createAppointment, listAppointments } from "./routes/appointments";
import { getPass } from "./routes/passes";
import { deriveRequest, listDerivationAreas } from "./routes/derivations";
import { listHistory } from "./routes/history";
import { handleChat } from "./routes/chat";

const MUTATING = new Set(["POST", "PATCH", "DELETE"]);

export async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  try {
    if (MUTATING.has(method)) assertOrigin(request, env);

    if (path === "/api/session") {
      if (method === "POST") return await login(request, env);
      if (method === "DELETE") return await logout(request, env);
    }
    if (path === "/api/me" && method === "GET") return await me(request, env);
    if (path === "/api/services" && method === "GET") return await listServices(request, env);
    if (path === "/api/dashboard" && method === "GET") return await getDashboard(request, env);
    if (path === "/api/requests") {
      if (method === "GET") return await listRequests(request, env);
      if (method === "POST") return await createRequest(request, env);
    }
    if (path === "/api/appointments" && method === "GET") {
      return await listAppointments(request, env);
    }
    if (path === "/api/professional/derivation-areas" && method === "GET") {
      return await listDerivationAreas(request, env);
    }
    if (path === "/api/professional/history" && method === "GET") {
      return await listHistory(request, env);
    }
    if (path === "/api/chat" && method === "POST") return await handleChat(request, env);

    const requestMatch = /^\/api\/requests\/([^/]+)$/.exec(path);
    if (requestMatch && method === "GET") return await getRequest(request, env, requestMatch[1]);

    const statusMatch = /^\/api\/requests\/([^/]+)\/status$/.exec(path);
    if (statusMatch && method === "PATCH") {
      return await updateStatus(request, env, statusMatch[1]);
    }
    const appointmentCreateMatch = /^\/api\/requests\/([^/]+)\/appointments$/.exec(path);
    if (appointmentCreateMatch && method === "POST") {
      return await createAppointment(request, env, appointmentCreateMatch[1]);
    }
    const derivationMatch = /^\/api\/requests\/([^/]+)\/derivations$/.exec(path);
    if (derivationMatch && method === "POST") {
      return await deriveRequest(request, env, derivationMatch[1]);
    }
    const passMatch = /^\/api\/appointments\/([^/]+)\/pass$/.exec(path);
    if (passMatch && method === "GET") return await getPass(request, env, passMatch[1]);

    return errorJson(404, "NOT_FOUND", "La ruta solicitada no existe.");
  } catch (error) {
    if (error instanceof HttpError) {
      return errorJson(error.status, error.code, error.message);
    }
    return errorJson(500, "INTERNAL_ERROR", "Ocurrió un error inesperado.");
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handleApi(request, env);
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Recurso no encontrado", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
