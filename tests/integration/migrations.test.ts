import { mkdtempSync, cpSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { applyMigrations } from "../../scripts/lib/migrations";
import { NodeD1 } from "../../scripts/lib/node-d1";

const source = resolve(process.cwd(), "migrations");
const temporaryPaths: string[] = [];
const databases: NodeD1[] = [];

function tempDir(): string {
  const path = mkdtempSync(join(tmpdir(), "bienestar-migrations-"));
  temporaryPaths.push(path);
  return path;
}

function schema(db: NodeD1): string[] {
  return (db.raw().prepare(
    "SELECT type || ':' || name AS item FROM sqlite_master WHERE type IN ('index', 'trigger') AND name NOT LIKE 'sqlite_%' ORDER BY type, name",
  ).all() as { item: string }[]).map((row) => row.item);
}

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
  for (const path of temporaryPaths.splice(0)) rmSync(path, { recursive: true, force: true });
});

describe("migraciones locales de D1", () => {
  it("produce el mismo esquema en una base nueva y al actualizar una base 0001 con datos", () => {
    const freshDir = tempDir();
    cpSync(source, freshDir, { recursive: true });
    const fresh = new NodeD1();
    databases.push(fresh);
    expect(applyMigrations(fresh, freshDir)).toHaveLength(5);
    const expectedSchema = schema(fresh);

    const upgradeDir = tempDir();
    copyFileSync(join(source, "0001_initial.sql"), join(upgradeDir, "0001_initial.sql"));
    const upgraded = new NodeD1();
    databases.push(upgraded);
    expect(applyMigrations(upgraded, upgradeDir)).toEqual(["0001_initial.sql"]);
    upgraded.raw().exec(`
      INSERT INTO areas (id, name, enabled) VALUES ('area_comedor', 'Comedor', 1);
      INSERT INTO users (id, email, display_name, role, area_id, password_hash, created_at)
        VALUES ('usr_student', 'student@demo.unsch.pe', 'Estudiante ficticio', 'student', NULL, 'hash-ficticio', '2026-01-01T00:00:00.000Z');
      INSERT INTO users (id, email, display_name, role, area_id, password_hash, created_at)
        VALUES ('usr_pro', 'pro@demo.unsch.pe', 'Profesional ficticio', 'professional', 'area_comedor', 'hash-ficticio', '2026-01-01T00:00:00.000Z');
      INSERT INTO services (id, slug, name, short_description, requirements, area_id, demo_label)
        VALUES ('svc_comedor', 'comedor', 'Beca de comedor', 'Ficticio', 'Ficticio', 'area_comedor', 'Demostración');
      INSERT INTO requests (id, student_id, service_id, current_area_id, reason, status, created_at, updated_at, attended_at)
        VALUES ('req_persistida', 'usr_student', 'svc_comedor', 'area_comedor', 'Motivo ficticio', 'En revisión', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', NULL);
    `);
    for (const name of ["0002_appointment_guards.sql", "0003_derivation_cancel.sql", "0004_attention_close.sql", "0005_chat_rate_limit.sql"]) {
      copyFileSync(join(source, name), join(upgradeDir, name));
    }
    expect(applyMigrations(upgraded, upgradeDir)).toEqual([
      "0002_appointment_guards.sql", "0003_derivation_cancel.sql", "0004_attention_close.sql", "0005_chat_rate_limit.sql",
    ]);
    expect(schema(upgraded)).toEqual(expectedSchema);
    expect(upgraded.raw().prepare("SELECT id FROM requests WHERE id = ?").get("req_persistida")).toMatchObject({ id: "req_persistida" });
    expect(applyMigrations(upgraded, upgradeDir)).toEqual([]);
  });
});
