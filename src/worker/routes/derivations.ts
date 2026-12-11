import type { AreaListResponse } from "../../shared/types";
import { hasExactKeys, isValidId } from "../../shared/validation";
import { requireRole, requireSession, type Env } from "../auth";
import { getAreaRequest, mapRequestRow, REQUEST_SELECT, type RequestRow } from "../data/queries";
import { conflict, json, notFound, readJsonObject, validationError } from "../http";

export async function listDerivationAreas(request: Request, env: Env): Promise<Response> {
  const session = await requireSession(request, env);
  requireRole(session, "professional");
  if (!session.user.areaId) throw validationError("La cuenta profesional no tiene área.");
  const { results } = await env.DB.prepare(
    "SELECT id, name FROM areas WHERE enabled = 1 AND id <> ? ORDER BY name ASC",
  )
    .bind(session.user.areaId)
    .all<{ id: string; name: string }>();
  const payload: AreaListResponse = { items: results ?? [] };
  return json(payload);
}

export async function deriveRequest(
  request: Request,
  env: Env,
  id: string,
): Promise<Response> {
  const session = await requireSession(request, env);
  requireRole(session, "professional");
  if (!session.user.areaId) throw validationError("La cuenta profesional no tiene área.");
  const body = await readJsonObject(request);
  if (!hasExactKeys(body, ["destinationAreaId"])) {
    throw validationError("El cuerpo debe incluir solo el área destino.");
  }
  if (!isValidId(body.destinationAreaId) || body.destinationAreaId === session.user.areaId) {
    throw validationError("El área destino no es válida.");
  }
  const destination = await env.DB.prepare(
    "SELECT id FROM areas WHERE id = ? AND enabled = 1",
  )
    .bind(body.destinationAreaId)
    .first<{ id: string }>();
  if (!destination) throw validationError("El área destino no está habilitada.");

  const current = await getAreaRequest(env.DB, id, session.user.areaId);
  if (!current) throw notFound();
  if (current.status === "Atendida") {
    throw conflict("Una solicitud atendida no puede derivarse.");
  }

  const timestamp = new Date().toISOString();
  const result = await env.DB.prepare(
    `UPDATE requests
        SET current_area_id = ?, status = 'En revisión', updated_at = ?
      WHERE id = ? AND current_area_id = ? AND status <> 'Atendida'`,
  )
    .bind(destination.id, timestamp, id, session.user.areaId)
    .run();
  if ((result.meta?.changes ?? 0) === 0) {
    throw conflict("La solicitud cambió durante la derivación.");
  }

  const row = await env.DB.prepare(`${REQUEST_SELECT} WHERE r.id = ? AND r.current_area_id = ?`)
    .bind(id, destination.id)
    .first<RequestRow>();
  if (!row) throw notFound();
  return json(mapRequestRow(row));
}
