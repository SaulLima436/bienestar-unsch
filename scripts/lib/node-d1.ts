import { DatabaseSync } from "node:sqlite";

export interface D1RunMeta {
  changes: number;
  last_rowid: number;
}

export interface D1Result<T = unknown> {
  success: boolean;
  results: T[];
  meta: D1RunMeta;
}

function normalizeValue(value: unknown): unknown {
  if (value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return value.toISOString();
  return value;
}

class NodeStatement {
  constructor(
    private readonly db: DatabaseSync,
    private readonly sql: string,
    private readonly params: unknown[] = [],
  ) {}

  bind(...params: unknown[]): NodeStatement {
    return new NodeStatement(this.db, this.sql, params.map(normalizeValue));
  }

  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const statement = this.db.prepare(this.sql);
    const row = statement.get(...(this.params as never[])) as Record<string, unknown> | undefined;
    if (!row) return null;
    if (column) return (row[column] as T) ?? null;
    return row as T;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const statement = this.db.prepare(this.sql);
    const results = statement.all(...(this.params as never[])) as T[];
    return { success: true, results, meta: { changes: 0, last_rowid: 0 } };
  }

  async run(): Promise<D1Result> {
    const statement = this.db.prepare(this.sql);
    const result = statement.run(...(this.params as never[]));
    return {
      success: true,
      results: [],
      meta: {
        changes: Number(result.changes),
        last_rowid: Number(result.lastInsertRowid),
      },
    };
  }
}

/**
 * Implementación mínima de la API D1 sobre SQLite local de Node. Se usa solo
 * en pruebas y scripts locales; el Worker en producción recibe D1 real.
 */
export class NodeD1 {
  private readonly db: DatabaseSync;

  constructor(path = ":memory:") {
    this.db = new DatabaseSync(path);
    this.db.exec("PRAGMA foreign_keys = ON;");
  }

  prepare(sql: string): NodeStatement {
    return new NodeStatement(this.db, sql);
  }

  async batch(statements: NodeStatement[]): Promise<D1Result[]> {
    const output: D1Result[] = [];
    for (const statement of statements) output.push(await statement.run());
    return output;
  }

  async exec(sql: string): Promise<{ count: number; duration: number }> {
    this.db.exec(sql);
    return { count: 1, duration: 0 };
  }

  close(): void {
    this.db.close();
  }

  raw(): DatabaseSync {
    return this.db;
  }
}

export function asD1(db: NodeD1): D1Database {
  return db as unknown as D1Database;
}
