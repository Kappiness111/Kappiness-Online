import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Postgres, either on a server (DATABASE_URL) or inside this process with its files in a local folder.
 * Both give the same thing: query(text, params), exec(text) and tx(run). Inside tx, use only what it hands you.
 */
export async function openDb({ url, caFile, folder }) {
  if (url) {
    const { default: pg } = await import("pg");
    const { hostname } = new URL(url);
    const here = ["localhost", "127.0.0.1"].includes(hostname);
    if (!here && !caFile) throw new Error("Set DATABASE_CA_FILE to the database's certificate, so the connection can be checked (docs/setup.md).");
    const clean = new URL(url);
    clean.searchParams.delete("sslmode");
    const pool = new pg.Pool({ connectionString: clean.href, max: 5, ssl: here ? false : { ca: readFileSync(caFile, "utf8") } });
    pool.on("error", (error) => console.error("Database connection dropped:", error.message));
    return {
      query: (text, params) => pool.query(text, params),
      exec: (text) => pool.query(text),
      async tx(run) {
        const client = await pool.connect();
        try {
          await client.query("begin");
          const result = await run(client);
          await client.query("commit");
          return result;
        } catch (error) {
          await client.query("rollback").catch(() => {});
          throw error;
        } finally {
          client.release();
        }
      },
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  if (folder) mkdirSync(folder, { recursive: true });
  const lite = await PGlite.create(folder);
  return { query: (text, params) => lite.query(text, params), exec: (text) => lite.exec(text), tx: (run) => lite.transaction(run), close: () => lite.close() };
}

/** Runs each file in db/ once, in order. */
export async function migrate(db, folder = join(/* turbopackIgnore: true */ process.cwd(), "db")) {
  await db.exec("create schema if not exists kappi; create table if not exists kappi.migrations (name text primary key, ran_at timestamptz not null default now()); alter table kappi.migrations enable row level security;");
  const done = new Set((await db.query("select name from kappi.migrations")).rows.map((r) => r.name));
  const files = readdirSync(folder).filter((f) => f.endsWith(".sql") && !done.has(f)).sort();
  for (const name of files)
    // Sent in one go, which Postgres treats as all or nothing.
    await db.exec(`${readFileSync(join(folder, name), "utf8")}; insert into kappi.migrations (name) values ('${name}');`);
  return files;
}
