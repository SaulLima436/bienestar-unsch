import type { ServiceSummary } from "../../shared/types";
import { requireRole, requireSession, type Env } from "../auth";
import { json } from "../http";

interface ServiceRow {
  id: string;
  name: string;
  short_description: string;
  requirements: string;
  demo_label: string;
}

export async function listServices(request: Request, env: Env): Promise<Response> {
  const session = await requireSession(request, env);
  requireRole(session, "student");
  const { results } = await env.DB.prepare(
    "SELECT id, name, short_description, requirements, demo_label FROM services ORDER BY name ASC",
  ).all<ServiceRow>();
  const items: ServiceSummary[] = (results ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    shortDescription: row.short_description,
    requirements: row.requirements,
    demoLabel: row.demo_label,
  }));
  return json({ items });
}
