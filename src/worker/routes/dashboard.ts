import type {
  AppointmentSummary,
  DashboardResponse,
  RequestDetail,
  RequestStatus,
  StudentDashboard,
  ProfessionalDashboard,
} from "../../shared/types";
import { requireSession, type Env } from "../auth";
import {
  APPOINTMENT_SELECT,
  mapAppointmentRow,
  mapRequestRow,
  REQUEST_SELECT,
  type AppointmentRow,
  type RequestRow,
} from "../data/queries";
import { json, validationError } from "../http";

function limaDayBounds(now = new Date()): { start: string; end: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string): number => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const year = get("year");
  const month = get("month");
  const day = get("day");
  // Lima mantiene UTC-5 todo el año (sin horario de verano).
  const start = new Date(Date.UTC(year, month - 1, day, 5, 0, 0, 0));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

async function studentDashboard(env: Env, studentId: string): Promise<StudentDashboard> {
  const counts = await env.DB.prepare(
    "SELECT status, COUNT(*) AS total FROM requests WHERE student_id = ? GROUP BY status",
  )
    .bind(studentId)
    .all<{ status: RequestStatus; total: number }>();
  const byStatus = new Map<RequestStatus, number>();
  for (const row of counts.results ?? []) byStatus.set(row.status, Number(row.total));

  const next = await env.DB.prepare(
    `${APPOINTMENT_SELECT}
      JOIN requests rq ON rq.id = ap.request_id
     WHERE rq.student_id = ?
       AND ap.status = 'active'
       AND ap.starts_at > ?
     ORDER BY ap.starts_at ASC, ap.id ASC
     LIMIT 1`,
  )
    .bind(studentId, new Date().toISOString())
    .first<AppointmentRow>();

  return {
    role: "student",
    requestCounts: {
      requested: byStatus.get("Solicitada") ?? 0,
      inReview: byStatus.get("En revisión") ?? 0,
      inProgress: byStatus.get("En atención") ?? 0,
      attended: byStatus.get("Atendida") ?? 0,
    },
    nextAppointment: next ? mapAppointmentRow(next) : null,
  };
}

async function professionalDashboard(
  env: Env,
  areaId: string,
  professionalId: string,
): Promise<ProfessionalDashboard> {
  const area = await env.DB.prepare("SELECT id, name FROM areas WHERE id = ?")
    .bind(areaId)
    .first<{ id: string; name: string }>();
  if (!area) throw validationError("El área de la cuenta no existe.");

  const pending = await env.DB.prepare(
    "SELECT COUNT(*) AS total FROM requests WHERE current_area_id = ? AND status <> 'Atendida'",
  )
    .bind(areaId)
    .first<{ total: number }>();
  const attended = await env.DB.prepare(
    "SELECT COUNT(*) AS total FROM requests WHERE current_area_id = ? AND status = 'Atendida'",
  )
    .bind(areaId)
    .first<{ total: number }>();

  const bounds = limaDayBounds();
  const todayCount = await env.DB.prepare(
    `SELECT COUNT(*) AS total FROM appointments
      WHERE professional_id = ? AND status = 'active' AND starts_at >= ? AND starts_at < ?`,
  )
    .bind(professionalId, bounds.start, bounds.end)
    .first<{ total: number }>();

  const todayRows = await env.DB.prepare(
    `${APPOINTMENT_SELECT}
      WHERE ap.professional_id = ? AND ap.status = 'active'
        AND ap.starts_at >= ? AND ap.starts_at < ?
      ORDER BY ap.starts_at ASC, ap.id ASC
      LIMIT 5`,
  )
    .bind(professionalId, bounds.start, bounds.end)
    .all<AppointmentRow>();

  const recentRows = await env.DB.prepare(
    `${REQUEST_SELECT}
      WHERE r.current_area_id = ?
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT 5`,
  )
    .bind(areaId)
    .all<RequestRow>();

  return {
    role: "professional",
    area,
    pendingCount: Number(pending?.total ?? 0),
    attendedCount: Number(attended?.total ?? 0),
    todayAppointmentCount: Number(todayCount?.total ?? 0),
    todayAppointments: (todayRows.results ?? []).map(mapAppointmentRow),
    recentRequests: (recentRows.results ?? []).map(mapRequestRow),
  };
}

export async function getDashboard(request: Request, env: Env): Promise<Response> {
  const session = await requireSession(request, env);
  let payload: DashboardResponse;
  if (session.user.role === "student") {
    payload = await studentDashboard(env, session.user.id);
  } else {
    if (!session.user.areaId) throw validationError("La cuenta profesional no tiene área.");
    payload = await professionalDashboard(env, session.user.areaId, session.user.id);
  }
  return json(payload);
}

export type { AppointmentSummary, RequestDetail };
