import type { ListResponse, RequestDetail } from "../../shared/types";
import {
  codePointLength,
  decodeCursor,
  encodeCursor,
  hasExactKeys,
  isValidId,
  isValidRequestStatus,
  normalizeRequiredText,
  parseLimit,
} from "../../shared/validation";
import { requireRole, requireSession, type Env } from "../auth";
import { mapRequestRow, REQUEST_SELECT, type RequestRow } from "../data/queries";
import { json, notFound, readJsonObject, validationError } from "../http";

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

function validateListParams(url: URL): {
  status: string | null;
  limit: number;
  cursor: ReturnType<typeof decodeCursor>;
} {
  for (const key of url.searchParams.keys()) {
    if (!["status", "limit", "cursor"].includes(key)) {
      throw validationError("Parámetro de consulta no permitido.");
    }
  }
  const rawStatus = url.searchParams.get("status");
  let status: string | null = null;
  if (rawStatus !== null) {
    if (!isValidRequestStatus(rawStatus)) throw validationError("Estado de filtro no válido.");
    status = rawStatus;
  }
  const limit = parseLimit(url.searchParams.get("limit"));
  if (!limit.ok) throw validationError("El límite debe ser un entero entre 1 y 50.");
  let cursor: ReturnType<typeof decodeCursor>;
  try {
    cursor = decodeCursor(url.searchParams.get("cursor"), "requests");
  } catch {
    throw validationError("El cursor de solicitudes no es válido.");
  }
  return { status, limit: limit.value, cursor };
}

export async function createRequest(request: Request, env: Env): Promise<Response> {
  const session = await requireSession(request, env);
  requireRole(session, "student");
  const body = await readJsonObject(request);
  if (!hasExactKeys(body, ["serviceId", "reason"])) {
    throw validationError("El cuerpo debe incluir solo servicio y motivo.");
  }
  if (!isValidId(body.serviceId)) throw validationError("El servicio no es válido.");
  const reason = normalizeRequiredText(body.reason, 500);
  if (reason === null) {
    throw validationError("El motivo debe tener entre 1 y 500 caracteres.");
  }
  if (codePointLength(reason) > 500) throw validationError("El motivo es demasiado largo.");

  const service = await env.DB.prepare("SELECT id, area_id FROM services WHERE id = ?")
    .bind(body.serviceId)
    .first<{ id: string; area_id: string }>();
  if (!service) throw validationError("El servicio seleccionado no existe.");

  const id = newId("req");
  const timestamp = nowIso();
  await env.DB.prepare(
    `INSERT INTO requests
       (id, student_id, service_id, current_area_id, reason, status, created_at, updated_at, attended_at)
     VALUES (?, ?, ?, ?, ?, 'Solicitada', ?, ?, NULL)`,
  )
    .bind(id, session.user.id, service.id, service.area_id, reason, timestamp, timestamp)
    .run();

  const row = await env.DB.prepare(`${REQUEST_SELECT} WHERE r.id = ? AND r.student_id = ?`)
    .bind(id, session.user.id)
    .first<RequestRow>();
  if (!row) throw notFound();
  return json(mapRequestRow(row), 201);
}

export async function listRequests(request: Request, env: Env): Promise<Response> {
  const session = await requireSession(request, env);
  const url = new URL(request.url);
  const params = validateListParams(url);

  const conditions: string[] = [];
  const values: unknown[] = [];
  if (session.user.role === "student") {
    conditions.push("r.student_id = ?");
    values.push(session.user.id);
  } else {
    if (!session.user.areaId) throw validationError("La cuenta profesional no tiene área.");
    conditions.push("r.current_area_id = ?");
    values.push(session.user.areaId);
  }
  if (params.status) {
    conditions.push("r.status = ?");
    values.push(params.status);
  }
  if (params.cursor) {
    conditions.push("(r.created_at < ? OR (r.created_at = ? AND r.id < ?))");
    values.push(params.cursor.at, params.cursor.at, params.cursor.id);
  }

  const rows = await env.DB.prepare(
    `${REQUEST_SELECT} WHERE ${conditions.join(" AND ")}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT ?`,
  )
    .bind(...values, params.limit + 1)
    .all<RequestRow>();

  const all = rows.results ?? [];
  const page = all.slice(0, params.limit);
  const hasMore = all.length > params.limit;
  const last = page[page.length - 1];
  const response: ListResponse<RequestDetail> = {
    items: page.map(mapRequestRow),
    nextCursor:
      hasMore && last
        ? encodeCursor({
            v: 1,
            resource: "requests",
            at: last.created_at,
            id: last.id,
          })
        : null,
  };
  return json(response);
}

export async function getRequest(
  request: Request,
  env: Env,
  id: string,
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!isValidId(id)) throw notFound();
  const conditions = ["r.id = ?"];
  const values: unknown[] = [id];
  if (session.user.role === "student") {
    conditions.push("r.student_id = ?");
    values.push(session.user.id);
  } else {
    conditions.push("r.current_area_id = ?");
    values.push(session.user.areaId);
  }
  const row = await env.DB.prepare(`${REQUEST_SELECT} WHERE ${conditions.join(" AND ")}`)
    .bind(...values)
    .first<RequestRow>();
  if (!row) throw notFound();
  return json(mapRequestRow(row));
}
