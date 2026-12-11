import type { RequestStatus } from "../../shared/types";
import { hasExactKeys, isValidRequestStatus } from "../../shared/validation";
import { requireRole, requireSession, type Env } from "../auth";
import { getAreaRequest, mapRequestRow, REQUEST_SELECT, type RequestRow } from "../data/queries";
import { isAllowedTransition, isTerminalStatus } from "../domain/request-status";
import { conflict, json, notFound, readJsonObject, validationError } from "../http";

export async function updateStatus(
  request: Request,
  env: Env,
  id: string,
): Promise<Response> {
  const session = await requireSession(request, env);
  requireRole(session, "professional");
  if (!session.user.areaId) throw validationError("La cuenta profesional no tiene área.");
  const body = await readJsonObject(request);
  if (!hasExactKeys(body, ["to"])) throw validationError("El cuerpo debe incluir solo el estado destino.");
  if (!isValidRequestStatus(body.to) || body.to === "Solicitada") {
    throw validationError("El estado destino no es válido.");
  }
  const to = body.to as RequestStatus;

  const current = await getAreaRequest(env.DB, id, session.user.areaId);
  if (!current) throw notFound();
  if (isTerminalStatus(current.status)) {
    throw conflict("Una solicitud atendida no admite cambios posteriores.");
  }
  if (!isAllowedTransition(current.status, to)) {
    throw conflict("La transición de estado no está permitida.");
  }

  const timestamp = new Date().toISOString();
  const result = await env.DB.prepare(
    `UPDATE requests
        SET status = ?,
            updated_at = ?,
            attended_at = CASE WHEN ? = 'Atendida' THEN ? ELSE NULL END
      WHERE id = ? AND current_area_id = ? AND status = ?`,
  )
    .bind(to, timestamp, to, timestamp, id, session.user.areaId, current.status)
    .run();

  if ((result.meta?.changes ?? 0) === 0) {
    throw conflict("La solicitud cambió durante la operación.");
  }

  const row = await env.DB.prepare(`${REQUEST_SELECT} WHERE r.id = ? AND r.current_area_id = ?`)
    .bind(id, session.user.areaId)
    .first<RequestRow>();
  if (!row) throw notFound();
  return json(mapRequestRow(row));
}
