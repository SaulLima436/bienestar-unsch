import type { AppointmentSummary, RequestDetail, RequestStatus } from "../../shared/types";
import { sha256Hex } from "../auth";

export interface RequestRow {
  id: string;
  service_id: string;
  service_name: string;
  area_id: string;
  area_name: string;
  reason: string;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
  attended_at: string | null;
}

export interface AppointmentRow {
  id: string;
  request_id: string;
  service_id: string;
  service_name: string;
  starts_at: string;
  place: string;
}

export function mapRequestRow(row: RequestRow): RequestDetail {
  return {
    id: row.id,
    serviceId: row.service_id,
    serviceName: row.service_name,
    areaId: row.area_id,
    areaName: row.area_name,
    reason: row.reason,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    attendedAt: row.attended_at,
  };
}

export function mapAppointmentRow(row: AppointmentRow): AppointmentSummary {
  return {
    id: row.id,
    requestId: row.request_id,
    serviceId: row.service_id,
    serviceName: row.service_name,
    startsAt: row.starts_at,
    place: row.place,
  };
}

export const REQUEST_SELECT = `
  SELECT r.id, s.id AS service_id, s.name AS service_name,
         a.id AS area_id, a.name AS area_name, r.reason, r.status,
         r.created_at, r.updated_at, r.attended_at
    FROM requests r
    JOIN services s ON s.id = r.service_id
    JOIN areas a ON a.id = r.current_area_id
`;

export const APPOINTMENT_SELECT = `
  SELECT ap.id, ap.request_id, s.id AS service_id, s.name AS service_name,
         ap.starts_at, ap.place
    FROM appointments ap
    JOIN requests r ON r.id = ap.request_id
    JOIN services s ON s.id = r.service_id
`;

export async function getStudentRequest(
  db: D1Database,
  id: string,
  studentId: string,
): Promise<RequestDetail | null> {
  const row = await db
    .prepare(`${REQUEST_SELECT} WHERE r.id = ? AND r.student_id = ?`)
    .bind(id, studentId)
    .first<RequestRow>();
  return row ? mapRequestRow(row) : null;
}

export async function getAreaRequest(
  db: D1Database,
  id: string,
  areaId: string,
): Promise<RequestDetail | null> {
  const row = await db
    .prepare(`${REQUEST_SELECT} WHERE r.id = ? AND r.current_area_id = ?`)
    .bind(id, areaId)
    .first<RequestRow>();
  return row ? mapRequestRow(row) : null;
}

export async function getRequestForActor(
  db: D1Database,
  id: string,
  studentId?: string,
  areaId?: string,
): Promise<RequestDetail | null> {
  if (studentId) return getStudentRequest(db, id, studentId);
  if (areaId) return getAreaRequest(db, id, areaId);
  return null;
}

export async function createSessionRecord(
  db: D1Database,
  userId: string,
  token: string,
  expiresAt: string,
  createdAt: string,
): Promise<void> {
  const tokenHash = await sha256Hex(token);
  const id = `ses_${crypto.randomUUID().replace(/-/g, "")}`;
  await db
    .prepare(
      "INSERT INTO sessions (id, token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(id, tokenHash, userId, expiresAt, createdAt)
    .run();
}

export async function revokeSession(db: D1Database, tokenHash: string): Promise<void> {
  await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
}
