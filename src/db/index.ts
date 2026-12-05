import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * One connection pool per process. In dev, Next re-evaluates modules on every edit, so the pool is
 * kept on globalThis to avoid exhausting Postgres connections.
 */
const globalForDb = globalThis as unknown as { __pqSql?: postgres.Sql };

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  return postgres(url, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: process.env.DATABASE_PREPARE !== "false", // set false behind PgBouncer in transaction mode
    onnotice: () => {},
  });
}

export const sql = globalForDb.__pqSql ?? connect();
if (process.env.NODE_ENV !== "production") globalForDb.__pqSql = sql;

export const db = drizzle(sql, { schema, casing: "snake_case" });
export type DB = typeof db;
export { schema };
