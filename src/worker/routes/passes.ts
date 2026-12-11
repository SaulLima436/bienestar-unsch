import { requireRole, requireSession, type Env } from "../auth";
import { APPOINTMENT_SELECT, mapAppointmentRow, type AppointmentRow } from "../data/queries";
import { json, notFound } from "../http";

export async function getPass(
  request: Request,
  env: Env,
  appointmentId: string,
): Promise<Response> {
  const session = await requireSession(request, env);
  requireRole(session, "student");
  const row = await env.DB.prepare(
    `${APPOINTMENT_SELECT}
      WHERE ap.id = ?
        AND ap.status = 'active'
        AND r.student_id = ?`,
  )
    .bind(appointmentId, session.user.id)
    .first<AppointmentRow>();
  if (!row) throw notFound();
  return json(mapAppointmentRow(row));
}
