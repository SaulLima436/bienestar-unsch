import type { ListResponse, AppointmentSummary } from "../../shared/types";
import {
  decodeCursor,
  encodeCursor,
  hasExactKeys,
  isFutureUtcIso,
  isValidUtcIso,
  normalizeRequiredText,
  parseLimit,
} from "../../shared/validation";
import { requireRole, requireSession, type Env } from "../auth";
import { APPOINTMENT_SELECT, mapAppointmentRow, type AppointmentRow } from "../data/queries";
import { canScheduleAppointment } from "../domain/request-status";
import {
  conflict,
  json,
  notFound,
  readJsonObject,
  validationError,
} from "../http";

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

export async function createAppointment(
  request: Request,
  env: Env,
  requestId: string,
): Promise<Response> {
  const session = await requireSession(request, env);
  requireRole(session, "professional");
  if (!session.user.areaId) throw validationError("La cuenta profesional no tiene área.");
  const body = await readJsonObject(request);
  if (!hasExactKeys(body, ["startsAt", "place"])) {
    throw validationError("El cuerpo debe incluir solo fecha de inicio y lugar.");
  }
  if (!isFutureUtcIso(body.startsAt)) {
    throw validationError("La fecha de la cita debe ser futura y estar en formato UTC.");
  }
  const place = normalizeRequiredText(body.place, 200);
  if (place === null) throw validationError("El lugar debe tener entre 1 y 200 caracteres.");

  const target = await env.DB.prepare(
    "SELECT id, status, current_area_id FROM requests WHERE id = ? AND current_area_id = ?",
  )
    .bind(requestId, session.user.areaId)
    .first<{ id: string; status: string; current_area_id: string }>();
  if (!target) throw notFound();
  if (!canScheduleAppointment(target.status as never)) {
    throw conflict("La solicitud no admite una cita en su estado actual.");
  }

  const id = newId("appt");
  const now = new Date().toISOString();
  try {
    await env.DB.prepare(
      `INSERT INTO appointments
         (id, request_id, professional_id, starts_at, place, status, cancelled_at, closed_at, created_at)
       VALUES (?, ?, ?, ?, ?, 'active', NULL, NULL, ?)`,
    )
      .bind(id, requestId, session.user.id, body.startsAt, place, now)
      .run();
  } catch {
    throw conflict("Ya existe una cita vigente o el horario se superpone con otra cita.");
  }

  const row = await env.DB.prepare(`${APPOINTMENT_SELECT} WHERE ap.id = ? AND ap.status = 'active'`)
    .bind(id)
    .first<AppointmentRow>();
  if (!row) throw conflict("No se pudo confirmar la cita.");
  return json(mapAppointmentRow(row), 201);
}

export async function listAppointments(request: Request, env: Env): Promise<Response> {
  const session = await requireSession(request, env);
  const url = new URL(request.url);
  for (const key of url.searchParams.keys()) {
    if (!["from", "limit", "cursor"].includes(key)) throw validationError("Parámetro no permitido.");
  }
  const limit = parseLimit(url.searchParams.get("limit"));
  if (!limit.ok) throw validationError("El límite debe ser un entero entre 1 y 50.");
  let cursor: ReturnType<typeof decodeCursor>;
  try {
    cursor = decodeCursor(url.searchParams.get("cursor"), "appointments");
  } catch {
    throw validationError("El cursor de citas no es válido.");
  }
  const from = url.searchParams.get("from");
  if (from !== null && !isValidUtcIso(from)) {
    throw validationError("La fecha de inicio del filtro no es válida.");
  }

  const conditions = ["ap.status = 'active'"];
  const values: unknown[] = [];
  if (session.user.role === "student") {
    conditions.push("r.student_id = ?");
    values.push(session.user.id);
  } else {
    conditions.push("ap.professional_id = ?");
    values.push(session.user.id);
  }
  if (from) {
    conditions.push("ap.starts_at >= ?");
    values.push(from);
  }
  if (cursor) {
    conditions.push("(ap.starts_at > ? OR (ap.starts_at = ? AND ap.id > ?))");
    values.push(cursor.at, cursor.at, cursor.id);
  }

  const { results } = await env.DB.prepare(
    `${APPOINTMENT_SELECT} WHERE ${conditions.join(" AND ")}
     ORDER BY ap.starts_at ASC, ap.id ASC
     LIMIT ?`,
  )
    .bind(...values, limit.value + 1)
    .all<AppointmentRow>();

  const all = results ?? [];
  const page = all.slice(0, limit.value);
  const last = page[page.length - 1];
  const payload: ListResponse<AppointmentSummary> = {
    items: page.map(mapAppointmentRow),
    nextCursor:
      all.length > limit.value && last
        ? encodeCursor({
            v: 1,
            resource: "appointments",
            at: last.starts_at,
            id: last.id,
          })
        : null,
  };
  return json(payload);
}
