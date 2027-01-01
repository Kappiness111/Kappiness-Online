import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { createBackend, HttpError } from "../mock/backend.js";
import { PSYCHOLOGISTS } from "../mock/psychologists.js";
import { VOICES } from "../mock/voices.js";
import { migrate, openDb } from "./db.js";
import { createGoogle } from "./google.js";
import { createWhatsApp } from "./whatsapp.js";

const env = process.env;
// A public server needs a real database. Without one, records live in a folder on this computer.
export const enabled = env.NODE_ENV !== "production" || Boolean(env.DATABASE_URL) || env.ENABLE_MOCK_API === "true";

async function connect() {
  const url = env.DATABASE_URL || null;
  const folder = resolve(/* turbopackIgnore: true */ process.cwd(), env.KAPPINESS_DATA_DIR || ".data", "postgres");
  const db = await openDb({ url, caFile: env.DATABASE_CA_FILE, folder });
  try {
    // A shared database is only changed on purpose, with "npm run db".
    if (!url) await migrate(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
async function start() {
  // One connection for the life of the server: two would damage the local files.
  const db = await (globalThis.__kappinessDb ??= connect().catch((error) => {
    globalThis.__kappinessDb = undefined;
    throw error;
  }));
  const siteUrl = env.SITE_URL || "http://localhost:3000";
  const backend = createBackend({
    db, siteUrl,
    payee: { upiId: env.KAPPINESS_UPI_ID || null, link: env.KAPPINESS_PAY_LINK || null },
    google: createGoogle({
      clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET,
      redirectUri: `${siteUrl}/api/mock/google/callback`,
    }),
    whatsapp: createWhatsApp({ token: env.WHATSAPP_TOKEN, phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID, version: env.WHATSAPP_API_VERSION }),
  });
  // Sample people and staff logins, never added to a shared database or a public server unless a password is chosen for them.
  const password = env.DEMO_PASSWORD || (env.NODE_ENV === "production" || env.DATABASE_URL ? null : "kappiness-demo");
  if (password) {
    await backend.seedPsychologists(PSYCHOLOGISTS.map((p) => ({ ...p, introAudio: VOICES[p.slug] })));
    await backend.seed([
      { role: "team", name: "Kappiness team", email: "team@kappiness.test" },
      ...PSYCHOLOGISTS.map((p) => ({ role: "psychologist", name: p.name, slug: p.slug, email: `${p.slug.split("-")[0]}@kappiness.test` })),
    ], password);
  }
  clearInterval(globalThis.__kappinessTimer);
  globalThis.__kappinessTimer = setInterval(() => backend.tick().catch((error) => console.error("Reminder run failed:", error.message)), 30_000);
  globalThis.__kappinessTimer.unref();
  return backend;
}
export function getBackend() {
  const running = globalThis.__kappinessBackend;
  // In development an edit reloads this file, so swap out a backend built from older code.
  if (running && (env.NODE_ENV === "production" || running.builtFrom === createBackend)) return running;
  const starting = start();
  starting.builtFrom = createBackend;
  // If the database can't be reached, the next visit tries again.
  starting.catch((error) => {
    console.error("The backend didn't start:", error.message);
    if (globalThis.__kappinessBackend === starting) globalThis.__kappinessBackend = undefined;
  });
  return (globalThis.__kappinessBackend = starting);
}

const KINDS = [
  ["image/png", (b) => b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"],
  ["image/jpeg", (b) => b.subarray(0, 3).toString("hex") === "ffd8ff"],
  ["image/webp", (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP"],
];
const MAX_BYTES = 5 * 1024 * 1024;
/** Checks an uploaded screenshot. Nothing is stored here. */
export async function readUpload(upload) {
  const bad = (message) => new HttpError(422, "invalid", "Check the highlighted details.", { screenshot: message });
  if (!upload || typeof upload === "string" || !upload.size) throw bad("Add the screenshot of your payment.");
  if (upload.size > MAX_BYTES) throw bad("Choose an image under 5 MB.");
  const bytes = Buffer.from(await upload.arrayBuffer());
  // Trust the bytes, not the name or type the browser claims.
  const type = KINDS.find(([, matches]) => matches(bytes))?.[0];
  if (!type) throw bad("Choose a PNG, JPG or WebP image.");
  return { bytes, type, hash: createHash("sha256").update(bytes).digest("hex") };
}
