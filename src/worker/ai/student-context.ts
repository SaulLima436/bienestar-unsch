import type { AiContext, AiFact, Role } from "../../shared/types";

function refs(facts: Omit<AiFact, "ref">[]): AiFact[] {
  return facts.map((fact, index) => ({ ref: `f${index + 1}`, value: fact.value }));
}

interface ServiceRow {
  name: string;
  requirements: string;
}

export async function buildStudentContext(
  db: D1Database,
  studentId: string,
  intent: AiContext["intent"],
): Promise<AiContext> {
  let facts: AiFact[] = [];
  if (intent === "services") {
    const { results } = await db
      .prepare("SELECT name, requirements FROM services ORDER BY name ASC")
      .all<ServiceRow>();
    facts = refs(
      (results ?? []).map((row) => ({ value: { service: row.name, requirements: row.requirements } })),
    );
  } else if (intent === "requests") {
    const { results } = await db
      .prepare(
        `SELECT s.name AS service, r.status AS status, a.name AS area
           FROM requests r
           JOIN services s ON s.id = r.service_id
           JOIN areas a ON a.id = r.current_area_id
          WHERE r.student_id = ?
          ORDER BY r.created_at DESC, r.id DESC
          LIMIT 5`,
      )
      .bind(studentId)
      .all<{ service: string; status: string; area: string }>();
    facts = refs(
      (results ?? []).map((row) => ({
        value: { service: row.service, status: row.status, area: row.area },
      })),
    );
  } else if (intent === "appointments") {
    const { results } = await db
      .prepare(
        `SELECT s.name AS service, ap.starts_at AS startsAt, ap.place AS place
           FROM appointments ap
           JOIN requests r ON r.id = ap.request_id
           JOIN services s ON s.id = r.service_id
          WHERE r.student_id = ? AND ap.status = 'active'
          ORDER BY ap.starts_at ASC, ap.id ASC
          LIMIT 5`,
      )
      .bind(studentId)
      .all<{ service: string; startsAt: string; place: string }>();
    facts = refs(
      (results ?? []).map((row) => ({
        value: { service: row.service, startsAt: row.startsAt, place: row.place },
      })),
    );
  }
  return { intent, role: "student", facts };
}

interface ProfessionalRow {
  service: string;
  status: string;
}

export async function buildProfessionalContext(
  db: D1Database,
  areaId: string,
  professionalId: string,
  intent: AiContext["intent"],
): Promise<AiContext> {
  let facts: AiFact[] = [];
  if (intent === "appointments") {
    const { results } = await db
      .prepare(
        `SELECT s.name AS service, ap.starts_at AS startsAt, ap.place AS place
           FROM appointments ap
           JOIN requests r ON r.id = ap.request_id
           JOIN services s ON s.id = r.service_id
          WHERE ap.professional_id = ? AND ap.status = 'active'
          ORDER BY ap.starts_at ASC, ap.id ASC
          LIMIT 5`,
      )
      .bind(professionalId)
      .all<{ service: string; startsAt: string; place: string }>();
    facts = refs(
      (results ?? []).map((row) => ({
        value: { service: row.service, startsAt: row.startsAt, place: row.place },
      })),
    );
  } else if (intent === "requests") {
    const { results } = await db
      .prepare(
        `SELECT s.name AS service, r.status AS status
           FROM requests r
           JOIN services s ON s.id = r.service_id
          WHERE r.current_area_id = ? AND r.status <> 'Atendida'
          ORDER BY r.created_at DESC, r.id DESC
          LIMIT 5`,
      )
      .bind(areaId)
      .all<ProfessionalRow>();
    facts = refs((results ?? []).map((row) => ({ value: { service: row.service, status: row.status } })));
  } else if (intent === "summary") {
    const area = await db.prepare("SELECT name FROM areas WHERE id = ?").bind(areaId).first<{ name: string }>();
    const pending = await db
      .prepare("SELECT COUNT(*) AS total FROM requests WHERE current_area_id = ? AND status <> 'Atendida'")
      .bind(areaId)
      .first<{ total: number }>();
    const attended = await db
      .prepare("SELECT COUNT(*) AS total FROM requests WHERE current_area_id = ? AND status = 'Atendida'")
      .bind(areaId)
      .first<{ total: number }>();
    const today = await db
      .prepare(
        `SELECT COUNT(*) AS total FROM appointments
          WHERE professional_id = ? AND status = 'active' AND substr(starts_at, 1, 10) = ?`,
      )
      .bind(professionalId, new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date()))
      .first<{ total: number }>();
    if (area) {
      facts = refs([
        {
          value: {
            area: area.name,
            pending: Number(pending?.total ?? 0),
            attended: Number(attended?.total ?? 0),
            todayAppointments: Number(today?.total ?? 0),
          },
        },
      ]);
    }
  }
  return { intent, role: "professional", facts };
}

export function buildContext(
  db: D1Database,
  user: { id: string; role: Role; areaId: string | null },
  intent: AiContext["intent"],
): Promise<AiContext> {
  if (user.role === "student") return buildStudentContext(db, user.id, intent);
  if (!user.areaId) return Promise.resolve({ intent, role: "professional", facts: [] });
  return buildProfessionalContext(db, user.areaId, user.id, intent);
}
