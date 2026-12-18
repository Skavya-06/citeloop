import { randomUUID } from "crypto";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import path from "path";
import fs from "fs";
import os from "os";

interface DbHandle {
  query(sql: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

interface DbGlobal {
  __citeloopDb?: { db: DbHandle; ready: Promise<void> };
}

const g = globalThis as unknown as DbGlobal;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    name TEXT NOT NULL,
    brand TEXT NOT NULL,
    website TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    competitors JSONB NOT NULL DEFAULT '[]'::jsonb,
    prompts JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS scans (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    visibility JSONB NOT NULL,
    audit JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS fixes (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    scan_id TEXT,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS site_pages (
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    text TEXT NOT NULL DEFAULT '',
    crawled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (project_id, url)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_projects_session ON projects(session_id)`,
  `CREATE INDEX IF NOT EXISTS idx_scans_project ON scans(project_id)`,
  `CREATE INDEX IF NOT EXISTS idx_fixes_project ON fixes(project_id)`,
];

async function createDb(): Promise<DbHandle> {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (connectionString) {
    const pool = new Pool({
      connectionString,
      ssl: connectionString.includes("localhost") || connectionString.includes("127.0.0.1")
        ? undefined
        : { rejectUnauthorized: false },
      max: 5,
    });
    return {
      query: async (sql, params) => {
        const res = await pool.query(sql, params as never[]);
        return { rows: res.rows as Record<string, unknown>[] };
      },
    };
  }
  // Serverless filesystems are read-only outside /tmp; on Vercel without DATABASE_URL
  // PGlite runs from tmp storage (data is per-instance and not durable).
  const rootDir = process.env.VERCEL ? path.join(os.tmpdir(), "citeloop") : path.join(process.cwd(), ".data");
  const dataDir = path.join(rootDir, "pg");
  fs.mkdirSync(rootDir, { recursive: true });
  const pg = new PGlite(dataDir);
  return {
    query: async (sql, params) => {
      const res = await pg.query<Record<string, unknown>>(sql, params as never[]);
      return { rows: res.rows };
    },
  };
}

export function getDb(): { db: DbHandle; ready: Promise<void> } {
  if (!g.__citeloopDb) {
    const db = { query: async () => ({ rows: [] }) } as DbHandle;
    const ready = (async () => {
      const real = await createDb();
      db.query = real.query.bind(real);
      for (const stmt of SCHEMA) {
        await db.query(stmt);
      }
    })();
    g.__citeloopDb = { db, ready };
  }
  return g.__citeloopDb;
}

export async function query(sql: string, params: unknown[] = []) {
  const { db, ready } = getDb();
  await ready;
  return db.query(sql, params);
}

export function newId(prefix: string): string {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function parseJsonColumn<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}
