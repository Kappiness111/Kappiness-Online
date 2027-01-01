// Looks after the database from the command line. See docs/setup.md.
//   npm run db                             create or update the tables
//   npm run db -- move                     copy this computer's records to an empty DATABASE_URL
//   npm run db -- team <email> <name>      add a payments-desk account
//   npm run db -- password <email>         set a new password for anyone
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createAccounts } from "../lib/mock/accounts.js";
import { migrate, openDb } from "../lib/server/db.js";

const [command, email, ...name] = process.argv.slice(2);
const { DATABASE_URL: url, DATABASE_CA_FILE: caFile, KAPPINESS_DATA_DIR: data } = process.env;
if (!url) console.log("No DATABASE_URL, so this uses the database on this computer. Stop the site first: only one program can open it.");
const folder = join(resolve(data || ".data"), "postgres");
const db = await openDb({ url, caFile, folder });

/** Copies everything or nothing, then checks the copy. The records on this computer are only read. */
async function move() {
  if (!url) throw new Error("Set DATABASE_URL in .env.local first.");
  if (!existsSync(folder)) throw new Error(`There are no records in ${folder}.`);
  const TABLES = ["psychologists", "users", "sessions", "bookings", "proofs", "messages", "counters"];
  const local = await openDb({ folder });
  try {
    await migrate(local);
    // Times are compared as text, so both sides must write them the same way.
    await local.exec("set timezone to 'UTC'");
    await db.tx(async (q) => {
      await q.query("set local timezone to 'UTC'");
      for (const table of TABLES) {
        if ((await q.query(`select 1 from kappi.${table} limit 1`)).rows.length) throw new Error("That database already has records, so nothing was copied.");
      }
      for (const table of TABLES) {
        const { rows } = await local.query(`select * from kappi.${table}`);
        for (const row of rows) {
          const columns = Object.keys(row);
          await q.query(`insert into kappi.${table} (${columns.join(", ")}) values (${columns.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
        }
        // Compared by the databases themselves, so a changed letter or picture would show.
        const sum = `select count(*)::int as rows, md5(coalesce(string_agg(md5(t::text), '' order by md5(t::text) collate "C"), '')) as sum from kappi.${table} t`;
        const [from, to] = await Promise.all([local.query(sum), q.query(sum)]);
        if (from.rows[0].rows !== to.rows[0].rows || from.rows[0].sum !== to.rows[0].sum) throw new Error(`The copy of ${table} didn't match, so nothing was copied.`);
        console.log(`${table}: ${rows.length} copied and checked`);
      }
      await q.query("select setval('kappi.psychologists_position_seq', greatest((select max(position) from kappi.psychologists), 1)), setval('kappi.messages_seq_seq', greatest((select max(seq) from kappi.messages), 1))");
    });
  } finally {
    await local.close();
  }
}
try {
  const added = await migrate(db);
  console.log(added.length ? `Ran ${added.join(", ")}.` : "Tables are up to date.");
  const accounts = createAccounts({ db, now: Date.now });
  const password = randomBytes(9).toString("base64url");
  if (command === "move") await move();
  else if (command === "team" && email && name.length) {
    const { rows } = await db.query("select 1 from kappi.users where email = $1", [email.toLowerCase()]);
    if (rows.length) throw new Error("That email already has an account.");
    await accounts.seed([{ role: "team", email, name: name.join(" ") }], password);
    console.log(`Added. Password, shown only once: ${password}`);
  } else if (command === "password" && email) {
    if (!(await accounts.setPassword(email, password))) throw new Error("Nobody has an account with that email.");
    console.log(`New password, shown only once: ${password}`);
  } else if (command) throw new Error("Use: npm run db, npm run db -- move, npm run db -- team <email> <name>, or npm run db -- password <email>");
} catch (error) {
  console.error(error.message || error.code || error);
  process.exitCode = 1;
} finally {
  await db.close();
}
