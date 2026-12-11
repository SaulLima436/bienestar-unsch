import type { ListResponse, RequestDetail } from "../../shared/types";
import { decodeCursor, encodeCursor, parseLimit } from "../../shared/validation";
import { requireRole, requireSession, type Env } from "../auth";
import { mapRequestRow, REQUEST_SELECT, type RequestRow } from "../data/queries";
import { json, validationError } from "../http";

export async function listHistory(request: Request, env: Env): Promise<Response> {
  const session = await requireSession(request, env);
  requireRole(session, "professional");
  if (!session.user.areaId) throw validationError("La cuenta profesional no tiene área.");
  const url = new URL(request.url);
  for (const key of url.searchParams.keys()) {
    if (!["limit", "cursor"].includes(key)) throw validationError("Parámetro no permitido.");
  }
  const limit = parseLimit(url.searchParams.get("limit"));
  if (!limit.ok) throw validationError("El límite debe ser un entero entre 1 y 50.");
  let cursor: ReturnType<typeof decodeCursor>;
  try {
    cursor = decodeCursor(url.searchParams.get("cursor"), "history");
  } catch {
    throw validationError("El cursor del historial no es válido.");
  }

  const conditions = ["r.current_area_id = ?", "r.status = 'Atendida'"];
  const values: unknown[] = [session.user.areaId];
  if (cursor) {
    conditions.push("(r.attended_at < ? OR (r.attended_at = ? AND r.id < ?))");
    values.push(cursor.at, cursor.at, cursor.id);
  }
  const { results } = await env.DB.prepare(
    `${REQUEST_SELECT} WHERE ${conditions.join(" AND ")}
     ORDER BY r.attended_at DESC, r.id DESC
     LIMIT ?`,
  )
    .bind(...values, limit.value + 1)
    .all<RequestRow>();

  const all = results ?? [];
  const page = all.slice(0, limit.value);
  const last = page[page.length - 1];
  const payload: ListResponse<RequestDetail> = {
    items: page.map(mapRequestRow),
    nextCursor:
      all.length > limit.value && last
        ? encodeCursor({
            v: 1,
            resource: "history",
            at: last.attended_at ?? last.updated_at,
            id: last.id,
          })
        : null,
  };
  return json(payload);
}
