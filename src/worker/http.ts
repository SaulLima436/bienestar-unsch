import type { ApiErrorBody } from "../shared/types";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export function errorJson(status: number, code: string, message: string): Response {
  const body: ApiErrorBody = { error: { code, message } };
  return json(body, status);
}

export function validationError(message = "Los datos enviados no son válidos."): HttpError {
  return new HttpError(400, "VALIDATION_ERROR", message);
}

export function authRequired(): HttpError {
  return new HttpError(401, "AUTH_REQUIRED", "Debes iniciar sesión.");
}

export function forbidden(message = "No tienes permiso para realizar esta operación."): HttpError {
  return new HttpError(403, "FORBIDDEN", message);
}

export function notFound(): HttpError {
  return new HttpError(404, "NOT_FOUND", "No se encontró el recurso solicitado.");
}

export function conflict(message = "La operación entra en conflicto con el estado actual."): HttpError {
  return new HttpError(409, "CONFLICT", message);
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    throw validationError("El cuerpo debe ser un objeto JSON válido.");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw validationError("El cuerpo debe ser un objeto JSON válido.");
  }
  return parsed as Record<string, unknown>;
}
