/**
 * The database connection.
 *
 * Two things here matter more than they look.
 *
 * 1. The connection is built lazily. It used to be created the moment this
 *    module was imported, which meant that if the connection string was not
 *    present the *import itself* threw — every route, including the sign-in
 *    check, died with an opaque 500 before a single line of application code
 *    ran. Building it on first use lets the API answer with a message that
 *    says what is actually wrong.
 *
 * 2. The schema is repaired on first use. `records` shipped without a primary
 *    key, so the `ON CONFLICT (collection, id)` used by every save was
 *    rejected by Postgres and nothing could be written. `ensureSchema()` adds
 *    the missing key (de-duplicating first, if a broken deployment already let
 *    duplicates in) so an existing database heals itself on the next request
 *    rather than needing a manual migration.
 */
import { drizzle as netlifyDrizzle } from "drizzle-orm/netlify-db";
import { sql } from "drizzle-orm";
import * as schema from "./schema.js";

export type Database = any;

/**
 * Netlify sets `NETLIFY_DB_URL` for its managed database. The other names are
 * what people actually have in their environment when they wired the database
 * up by hand, or when they are running against Neon, Supabase or a local
 * Postgres, and there is no reason to fail just because the variable has a
 * different name.
 */
const CONNECTION_ENV_KEYS = [
  "NETLIFY_DB_URL",
  "NETLIFY_DATABASE_URL",
  "NETLIFY_DATABASE_URL_UNPOOLED",
  "DATABASE_URL",
  "NEON_DATABASE_URL",
  "POSTGRES_URL",
  "POSTGRES_URL_NON_POOLING",
];

export function resolveConnectionString(): string | null {
  for (const key of CONNECTION_ENV_KEYS) {
    const value = process.env[key];
    if (value && value.trim()) return value.trim();
  }
  return null;
}

export class DatabaseUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

const MISSING_CONNECTION_MESSAGE =
  "The database is not connected. In Netlify open Project configuration → Database and connect a Netlify Database (or set NETLIFY_DB_URL / DATABASE_URL to your Postgres connection string), then redeploy.";

let dbPromise: Promise<Database> | null = null;

/** Neon's HTTP driver only speaks to Neon hosts; anything else needs node-postgres. */
function usesNeonHttp(connectionString: string): boolean {
  if (process.env.NETLIFY_DB_DRIVER === "server") return false;
  return /neon\.tech|neon\.build|\.aws\.neon\./i.test(connectionString);
}

/**
 * The node-postgres driver is loaded only when it is actually needed — a plain
 * Postgres URL rather than a Netlify/Neon one. Importing it at the top of the
 * file would pull `pg` into the serverless bundle on every cold start, and a
 * bundler that failed to resolve it would take the whole API down with it,
 * which is precisely the class of failure this file exists to avoid.
 */
async function createClient(): Promise<Database> {
  const connectionString = resolveConnectionString();
  if (!connectionString) throw new DatabaseUnavailableError(MISSING_CONNECTION_MESSAGE);

  if (usesNeonHttp(connectionString)) {
    return netlifyDrizzle({ connection: connectionString, schema }) as any;
  }

  const { drizzle: pgDrizzle } = await import("drizzle-orm/node-postgres");
  return pgDrizzle({ connection: { connectionString }, schema }) as any;
}

/* ------------------------------------------------------------------ *
 * Schema repair
 *
 * Everything below is idempotent: it is safe to run against a brand new
 * database, a fully migrated one, or the half-built one a failed deploy left
 * behind. It runs once per cold start.
 * ------------------------------------------------------------------ */

const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS "users" (
     "id" serial PRIMARY KEY NOT NULL,
     "username" text NOT NULL,
     "email" text,
     "full_name" text NOT NULL,
     "role" text NOT NULL,
     "password_hash" text NOT NULL,
     "active" integer DEFAULT 1 NOT NULL,
     "must_change_password" integer DEFAULT 0 NOT NULL,
     "last_login_at" timestamp,
     "created_at" timestamp DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS "sessions" (
     "token" text PRIMARY KEY NOT NULL,
     "user_id" integer NOT NULL,
     "created_at" timestamp DEFAULT now(),
     "expires_at" timestamp NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "records" (
     "id" text NOT NULL,
     "collection" text NOT NULL,
     "data" jsonb DEFAULT '{}'::jsonb NOT NULL,
     "created_by" text DEFAULT '' NOT NULL,
     "updated_by" text DEFAULT '' NOT NULL,
     "created_at" timestamp DEFAULT now(),
     "updated_at" timestamp DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS "audit_log" (
     "id" serial PRIMARY KEY NOT NULL,
     "actor" text DEFAULT '' NOT NULL,
     "actor_role" text DEFAULT '' NOT NULL,
     "action" text NOT NULL,
     "collection" text DEFAULT '' NOT NULL,
     "record_id" text DEFAULT '' NOT NULL,
     "summary" text DEFAULT '' NOT NULL,
     "severity" text DEFAULT 'info' NOT NULL,
     "meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
     "created_at" timestamp DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "users_username_unique" ON "users" ("username")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "users_email_unique" ON "users" ("email")`,
  `CREATE INDEX IF NOT EXISTS "audit_log_created_at_idx" ON "audit_log" ("created_at")`,
  `CREATE INDEX IF NOT EXISTS "records_collection_idx" ON "records" ("collection")`,
  `CREATE INDEX IF NOT EXISTS "records_collection_created_by_idx" ON "records" ("collection", "created_by")`,
];

/**
 * The fix for the bug that stopped the suite saving anything.
 *
 * `records` needs a unique key on (collection, id) for the upsert every save
 * performs. If a previous deployment wrote duplicate rows while the key was
 * missing, the newest row for each pair wins and the older copies are dropped
 * — otherwise the key could never be added.
 */
const RECORDS_KEY_REPAIR = `
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = current_schema()
      AND tablename = 'records'
      AND indexname = 'records_collection_id_key'
  ) THEN
    DELETE FROM records a
    USING records b
    WHERE a.collection = b.collection
      AND a.id = b.id
      AND (a.updated_at, a.ctid) < (b.updated_at, b.ctid);

    CREATE UNIQUE INDEX records_collection_id_key ON records (collection, id);
  END IF;
END
$$;`;

let schemaReady: Promise<void> | null = null;

async function ensureSchema(db: Database): Promise<void> {
  for (const statement of DDL) {
    await db.execute(sql.raw(statement));
  }
  await db.execute(sql.raw(RECORDS_KEY_REPAIR));
}

/**
 * Hand back a ready-to-use database handle. The first call connects and
 * repairs the schema; every later call reuses that work.
 */
export async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const client = await createClient();
      try {
        await client.execute(sql`select 1`);
      } catch (error: any) {
        throw new DatabaseUnavailableError(
          `Could not reach the database: ${error?.message || "connection refused"}. Check the connection string in your Netlify environment variables.`,
        );
      }
      return client;
    })().catch((error) => {
      // Let the next request try again rather than caching the failure forever.
      dbPromise = null;
      throw error;
    });
  }

  const db = await dbPromise;

  if (!schemaReady) {
    schemaReady = ensureSchema(db).catch((error: any) => {
      schemaReady = null;
      throw new DatabaseUnavailableError(
        `The database is reachable but its tables could not be prepared: ${error?.message || error}.`,
      );
    });
  }
  await schemaReady;

  return db;
}

/** Backs /api/health, so an administrator can see the connection state. */
export async function checkDatabase(): Promise<{
  connected: boolean;
  configured: boolean;
  driver: string;
  message: string;
}> {
  const connectionString = resolveConnectionString();
  const driver = connectionString
    ? usesNeonHttp(connectionString)
      ? "Netlify Database (Neon serverless)"
      : "Postgres (node-postgres)"
    : "none";

  if (!connectionString) {
    return { connected: false, configured: false, driver, message: MISSING_CONNECTION_MESSAGE };
  }

  try {
    await getDb();
    return { connected: true, configured: true, driver, message: "Connected. All tables are present." };
  } catch (error: any) {
    return { connected: false, configured: true, driver, message: error?.message || String(error) };
  }
}
