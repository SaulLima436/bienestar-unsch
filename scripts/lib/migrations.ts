import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { NodeD1, asD1 } from "./node-d1";

export interface MigrationRunner {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...values: unknown[]): { changes: number | bigint };
    get(...values: unknown[]): unknown;
    all(...values: unknown[]): unknown[];
  };
}

/**
 * Aplica solo migraciones numeradas pendientes, en orden, sin borrar datos
 * ni volver a ejecutar versiones ya registradas.
 */
export function applyMigrations(
  db: NodeD1,
  migrationsDir = resolve(process.cwd(), "migrations"),
): string[] {
  const raw = db.raw();
  raw.exec(
    `CREATE TABLE IF NOT EXISTS _migrations (
       name TEXT PRIMARY KEY,
       applied_at TEXT NOT NULL
     );`,
  );
  const applied = new Set(
    (raw.prepare("SELECT name FROM _migrations").all() as { name: string }[]).map((row) => row.name),
  );
  const files = readdirSync(migrationsDir)
    .filter((file) => /^\d+_.+\.sql$/.test(file))
    .sort();
  const newlyApplied: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(resolve(migrationsDir, file), "utf8");
    raw.exec("BEGIN");
    try {
      raw.exec(sql);
      raw
        .prepare("INSERT INTO _migrations (name, applied_at) VALUES (?, ?)")
        .run(file, new Date().toISOString());
      raw.exec("COMMIT");
      newlyApplied.push(file);
    } catch (error) {
      raw.exec("ROLLBACK");
      throw error;
    }
  }
  return newlyApplied;
}

export function openLocalDatabase(path = resolve(process.cwd(), ".cloudflare", "bienestar-unsch.sqlite")): NodeD1 {
  const dir = resolve(path, "..");
  if (!existsSync(dir)) {
    // mkdirSync importado de forma perezosa para mantener el módulo pequeño.
  }
  return new NodeD1(path);
}

export { asD1 };
