import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { HttpError } from "./errors.js";

const SESSION_DAYS = 30;
const MAX_TRIES = 8;
const TRY_WINDOW_MS = 15 * 60_000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const stretch = promisify(scrypt);
const digest = (token) => createHash("sha256").update(token).digest("hex");
export async function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${(await stretch(password, salt, 32)).toString("hex")}`;
}
async function passwordMatches(password, stored) {
  const [salt, expected] = stored.split(":");
  return timingSafeEqual(await stretch(password, salt, 32), Buffer.from(expected, "hex"));
}
const DECOY = `${"0".repeat(32)}:${"0".repeat(64)}`;

/** Digits with country code. Ten digits on their own are an Indian number. */
export function normalPhone(value) {
  const digits = String(value ?? "").replace(/[\s()+-]/g, "").replace(/^0+/, "");
  if (!/^\d{10,15}$/.test(digits)) return null;
  return digits.length === 10 ? `91${digits}` : digits;
}
const cleanEmail = (email) => String(email ?? "").trim().toLowerCase();
const publicUser = ({ id, role, name, email, phone, slug }) => ({ id, role, name, email, phone, slug });
const isTaken = (error) => error.code === "23505";

export function createAccounts({ db, now }) {
  async function openSession(user) {
    const token = randomBytes(32).toString("base64url");
    await db.query("delete from kappi.sessions where expires_at <= $1", [new Date(now())]);
    await db.query("insert into kappi.sessions (hash, user_id, expires_at) values ($1, $2, $3)", [digest(token), user.id, new Date(now() + SESSION_DAYS * 86_400_000)]);
    return { token, maxAge: SESSION_DAYS * 86_400, user: publicUser(user) };
  }

  return {
    /** Adds psychologist and team accounts, keeping any that already exist. */
    async seed(people, password) {
      const hash = await hashPassword(password);
      for (const p of people)
        await db.query(
          "insert into kappi.users (id, role, name, email, slug, password) values ($1, $2, $3, $4, $5, $6) on conflict (email) do nothing",
          [randomUUID(), p.role, p.name, cleanEmail(p.email), p.slug ?? null, hash],
        );
    },
    /** Sets a new password and logs that person out everywhere. False if nobody has this email. */
    async setPassword(email, password) {
      const { rows: [user] } = await db.query("update kappi.users set password = $2 where email = $1 returning id", [cleanEmail(email), await hashPassword(password)]);
      if (user) await db.query("delete from kappi.sessions where user_id = $1", [user.id]);
      return Boolean(user);
    },
    async signup(input = {}) {
      const name = String(input.name ?? "").trim();
      const email = cleanEmail(input.email);
      const phone = normalPhone(input.phone);
      const password = String(input.password ?? "");
      const fields = {};
      const taken = "This email already has an account. Log in instead.";
      if (name.length < 2 || name.length > 80) fields.name = "Enter your name.";
      if (!EMAIL.test(email) || email.length > 200) fields.email = "Enter an email address like name@example.com.";
      if (!phone) fields.phone = "Enter a phone number with at least 10 digits.";
      if (password.length < 8 || password.length > 200) fields.password = "Use at least 8 characters.";
      if (!fields.email && (await db.query("select 1 from kappi.users where email = $1", [email])).rows.length) fields.email = taken;
      const refuse = () => new HttpError(422, "invalid", "Check the highlighted details.", fields);
      if (Object.keys(fields).length) throw refuse();
      const user = { id: randomUUID(), role: "client", name, email, phone, slug: null };
      try {
        await db.query("insert into kappi.users (id, role, name, email, phone, password) values ($1, 'client', $2, $3, $4, $5)", [user.id, name, email, phone, await hashPassword(password)]);
      } catch (error) {
        if (!isTaken(error)) throw error;
        fields.email = taken;
        throw refuse();
      }
      return openSession(user);
    },
    async login({ email, password } = {}) {
      const key = cleanEmail(email).slice(0, 200);
      const since = new Date(now() - TRY_WINDOW_MS);
      // Counted before the password is checked, so many tries at once can't slip through.
      await db.query("delete from kappi.login_tries where at <= $1", [since]);
      await db.query("insert into kappi.login_tries (email, at) values ($1, $2)", [key, new Date(now())]);
      const { rows: [{ tries }] } = await db.query("select count(*)::int as tries from kappi.login_tries where email = $1", [key]);
      if (tries > MAX_TRIES) throw new HttpError(429, "too_many_tries", "Too many tries. Wait 15 minutes, then try again.");
      const { rows: [user] } = await db.query("select * from kappi.users where email = $1", [key]);
      // Always hash, so the reply takes as long whether or not the email exists.
      const ok = await passwordMatches(String(password ?? "").slice(0, 200), user?.password ?? DECOY);
      if (!user || !ok) throw new HttpError(401, "wrong_login", "That email and password don't match. Check both and try again.");
      await db.query("delete from kappi.login_tries where email = $1", [key]);
      return openSession(user);
    },
    async logout(token) {
      if (token) await db.query("delete from kappi.sessions where hash = $1", [digest(token)]);
    },
    async userFor(token) {
      if (!token) return null;
      const { rows: [user] } = await db.query(
        "select u.id, u.role, u.name, u.email, u.phone, u.slug from kappi.sessions s join kappi.users u on u.id = s.user_id where s.hash = $1 and s.expires_at > $2",
        [digest(token), new Date(now())],
      );
      return user ?? null;
    },
    publicUser,
  };
}
