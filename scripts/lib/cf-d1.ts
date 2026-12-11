import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

// Identificador solo para la base persistida de desarrollo. No corresponde a
// un recurso remoto y siempre se acompaña de --local.
export const LOCAL_D1_ID = "00000000-0000-4000-8000-000000000001";
const CF_CLI = resolve(process.cwd(), "node_modules", "cf", "bin", "cf");
const STATE_DIR = resolve(process.cwd(), ".cloudflare", "state");

function run(args: string[]): void {
  if (!existsSync(CF_CLI)) throw new Error("Instala las dependencias del proyecto antes de usar D1 local.");
  // El helper no admite comandos remotos: --local y la carpeta persistente
  // siempre son agregados aquí, sin posibilidad de sobrescribirlos.
  execFileSync(process.execPath, [
    CF_CLI,
    ...args,
    "--local",
    "--persist-to",
    STATE_DIR,
  ], { stdio: "inherit", cwd: process.cwd() });
}

export function applyLocalMigrations(directory = resolve(process.cwd(), "migrations")): void {
  run(["d1", "migrations", "apply", LOCAL_D1_ID, "--dir", directory]);
}

export interface LocalSqlStatement {
  sql: string;
  params?: Array<string | number | null>;
}

function sqlLiteral(value: string | number | null): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

export function executeLocalBatch(statements: LocalSqlStatement[]): void {
  const sql = statements
    .map(({ sql: template, params = [] }) => {
      let index = 0;
      const statement = template.replace(/\?/g, () => {
        if (index >= params.length) throw new Error("Faltan parámetros para la semilla local.");
        return sqlLiteral(params[index++]);
      });
      if (index !== params.length) throw new Error("Sobran parámetros para la semilla local.");
      return statement;
    })
    .join(";\n");
  run(["d1", "raw", LOCAL_D1_ID, "--sql", sql]);
}
