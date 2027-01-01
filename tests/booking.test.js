import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createBackend } from "../lib/mock/backend.js";
import { PSYCHOLOGISTS } from "../lib/mock/psychologists.js";
import { migrate, openDb } from "../lib/server/db.js";
import { createGoogle } from "../lib/server/google.js";
import { createWhatsApp } from "../lib/server/whatsapp.js";

const slug = "devika-raghunath";
// One database for the whole file, emptied for each test.
// TEST_DATABASE_URL runs the same tests on a Postgres server. This computer only: they erase everything.
const url = process.env.TEST_DATABASE_URL;
if (url && !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) throw new Error("TEST_DATABASE_URL must be on this computer.");
const db = await openDb({ url });
await migrate(db);
after(() => db.close());

async function setup(options) {
  await db.exec("truncate kappi.psychologists, kappi.users, kappi.login_tries, kappi.counters cascade");
  let time = Date.parse("2026-12-29T10:10:00Z");
  const api = createBackend({ db, now: () => time, ...options });
  await api.seedPsychologists(PSYCHOLOGISTS);
  await api.seed([
    { role: "team", name: "Team", email: "team@x.test" },
    { role: "psychologist", name: "Devika", slug, email: "devika@x.test" },
    { role: "psychologist", name: "Nihal", slug: "nihal-rahman", email: "nihal@x.test" },
  ], "staff-pass");
  const as = async (email, password = "staff-pass") => api.userFor((await api.login({ email, password })).token);
  const client = async (n = 1) =>
    api.userFor((await api.signup({ name: `Client ${n}`, email: `c${n}@example.com`, phone: "90000 00000", password: "long-enough" })).token);
  const startsAt = (await api.getAvailability(slug)).days.flatMap((d) => d.slots)[3].startsAt;
  const request = (extra) => ({ psychologistSlug: slug, startsAt, phone: "9000000000", consent: true, ...extra });
  const proof = (hash = "same") => ({ hash, bytes: Buffer.from("picture"), type: "image/png" });
  const shots = { n: 0 };
  const paid = async (user, extra) => {
    const { booking } = await api.createBooking(user, request(extra));
    await api.submitProof(user, booking.id, proof(String(++shots.n)));
    await api.approve(await as("team@x.test"), booking.id);
    return booking.id;
  };
  return { api, as, client, startsAt, request, proof, paid, wait: (m) => (time += m * 60_000), at: (iso, m = 0) => (time = Date.parse(iso) + m * 60_000) };
}
const code = (expected) => (error) => error.code === expected;

test("booking needs a client account", async () => {
  const { api, as, request } = await setup();
  await assert.rejects(() => api.createBooking(null, request()), code("login_required"));
  await assert.rejects(async () => api.createBooking(await as("devika@x.test"), request()), code("not_allowed"));
});

test("signup checks its fields and login refuses wrong passwords, then locks", async () => {
  const { api, client } = await setup();
  await client();
  await assert.rejects(() => api.signup({}), (e) => ["name", "email", "phone", "password"].every((f) => e.fields[f]));
  await assert.rejects(() => client(), (e) => /already has an account/.test(e.fields.email));
  for (let i = 0; i < 8; i++) await assert.rejects(() => api.login({ email: "c1@example.com", password: "wrong" }), code("wrong_login"));
  await assert.rejects(() => api.login({ email: "c1@example.com", password: "long-enough" }), code("too_many_tries"));
});

test("signup cannot choose a staff role, and logout ends the session", async () => {
  const { api } = await setup();
  const { token } = await api.signup({ name: "Sneaky", email: "s@example.com", phone: "9000000000", password: "long-enough", role: "team" });
  assert.equal((await api.userFor(token)).role, "client");
  await api.logout(token);
  assert.equal((await api.userFor(token)), null);
});

test("two clients cannot hold the same slot, and a repeat returns your own hold", async () => {
  const { api, client, startsAt, request } = await setup();
  const [a, b] = [await client(1), await client(2)];
  const first = (await api.createBooking(a, request())).booking;
  await assert.rejects(() => api.createBooking(b, request()), code("slot_unavailable"));
  assert.equal((await api.createBooking(a, request())).booking.id, first.id);
  assert.equal((await api.getAvailability(slug)).days.flatMap((d) => d.slots).find((s) => s.startsAt === startsAt).available, false);
});

test("past, too-soon, invented and incomplete requests are refused", async () => {
  const { api, client, request } = await setup();
  const user = await client();
  for (const startsAt of ["2026-12-01T10:30:00.000Z", "2026-12-29T10:30:00.000Z", "2026-12-30T10:07:00.000Z"])
    await assert.rejects(() => api.createBooking(user, request({ startsAt })), code("slot_unavailable"));
  await assert.rejects(() => api.createBooking(user, request({ phone: "12", consent: false })), (e) => e.fields.phone && Boolean(e.fields.consent));
});

test("a screenshot alone never confirms: only the team can", async () => {
  const { api, as, client, request, proof } = await setup();
  const user = await client();
  const { booking } = await api.createBooking(user, request());
  const sent = (await api.submitProof(user, booking.id, proof())).booking;
  assert.equal(sent.status, "payment_review");
  assert.equal(sent.receipt, null);
  assert.equal((await api.portal(await as("devika@x.test"))).items.length, 0);
  await assert.rejects(api.approve(user, booking.id), code("not_allowed"));
  await assert.rejects(api.approve(await as("devika@x.test"), booking.id), code("not_allowed"));
  await api.approve(await as("team@x.test"), booking.id);
  const done = (await api.getBooking(user, booking.id)).booking;
  assert.equal(done.status, "confirmed");
  assert.equal(done.receipt.number, "KR-2026-0001");
  assert.equal((await api.team(await as("team@x.test"))).receivedTodayInr, done.feeInr);
  await assert.rejects(api.approve(await as("team@x.test"), booking.id), code("already_done"));
});

test("one screenshot cannot pay for two bookings", async () => {
  const { api, client, request, proof } = await setup();
  const user = await client();
  const first = (await api.createBooking(user, request())).booking;
  await api.submitProof(user, first.id, proof());
  const next = (await api.getPsychologist(slug)).psychologist.nextSlotAt;
  const second = (await api.createBooking(user, request({ startsAt: next }))).booking;
  await assert.rejects(() => api.submitProof(user, second.id, proof()), (e) => /already sent/.test(e.fields.screenshot));
});

test("people only see their own bookings", async () => {
  const { api, as, client, paid } = await setup();
  const owner = await client(1);
  const id = await paid(owner);
  await assert.rejects(async () => api.getBooking(await client(2), id), code("not_found"));
  await assert.rejects(() => api.getBooking(null, id), code("login_required"));
  await assert.rejects(() => api.proofFor(owner, id), code("not_allowed"));
  await assert.rejects(() => api.team(owner), code("not_allowed"));
  await assert.rejects(() => api.portal(owner), code("not_allowed"));
  assert.equal((await api.portal(await as("devika@x.test"))).items.length, 1);
  assert.equal((await api.portal(await as("nihal@x.test"))).items.length, 0);
  await assert.rejects(api.setMeet(await as("nihal@x.test"), id, "https://meet.google.com/abc-defg-hij"), code("not_found"));
});

test("an unpaid hold expires and frees the slot; a slot under review stays held", async () => {
  const { api, client, request, proof, wait } = await setup();
  const [a, b] = [await client(1), await client(2)];
  const { booking } = await api.createBooking(a, request());
  wait(21);
  assert.equal((await api.getBooking(a, booking.id)).booking.status, "expired");
  const next = (await api.createBooking(b, request())).booking;
  await api.submitProof(b, next.id, proof());
  wait(5);
  await assert.rejects(() => api.createBooking(a, request()), code("slot_unavailable"));
});

test("late proof keeps the slot if free, and is flagged if lost", async () => {
  for (const lost of [false, true]) {
    const { api, as, client, request, proof, wait } = await setup();
    const [a, b] = [await client(1), await client(2)];
    const { booking } = await api.createBooking(a, request());
    wait(21);
    if (lost) (await api.createBooking(b, request()));
    await api.submitProof(a, booking.id, proof());
    await api.approve(await as("team@x.test"), booking.id);
    assert.equal((await api.getBooking(a, booking.id)).booking.status, lost ? "paid_slot_lost" : "confirmed");
  }
});

test("a rejected proof tells the client why and lets them resend", async () => {
  const { api, as, client, request, proof } = await setup();
  const user = await client();
  const { booking } = await api.createBooking(user, request());
  await api.submitProof(user, booking.id, proof());
  await assert.rejects(async () => api.reject(await as("team@x.test"), booking.id, " "), code("invalid"));
  await api.reject(await as("team@x.test"), booking.id, "The amount is ₹150, not ₹1,500.");
  const back = (await api.getBooking(user, booking.id)).booking;
  assert.equal(back.status, "pending_payment");
  assert.match(back.rejection, /₹150/);
  assert.equal((await api.submitProof(user, booking.id, proof())).booking.status, "payment_review");
});

test("reminders go once, at the right times, with the link", async () => {
  const sent = [];
  let fail = false;
  const whatsapp = { send: async (m) => { if (fail) throw new Error("down"); sent.push(m); } };
  const { api, as, client, paid, at } = await setup({ whatsapp });
  const slots = (await api.getAvailability(slug)).days.flatMap((d) => d.slots);
  const startsAt = slots[6].startsAt;
  const id = await paid(await client(), { startsAt });
  await api.setMeet(await as("devika@x.test"), id, "https://meet.google.com/abc-defg-hij?authuser=0");
  // The link came after the first message, so the client is sent it.
  assert.deepEqual(sent.map((m) => m.kind), ["confirmed", "link"]);
  at(startsAt, -90); await api.tick();
  assert.equal(sent.length, 2);
  at(startsAt, -58); await api.tick(); await api.tick();
  fail = true;
  at(startsAt, -2); await api.tick();
  fail = false;
  await Promise.all([api.tick(), api.tick()]); await api.tick();
  assert.deepEqual(sent.map((m) => m.kind), ["confirmed", "link", "hour", "now"]);
  assert.equal(sent[3].link, "https://meet.google.com/abc-defg-hij");
  assert.equal(sent[3].to, "919000000000");
});

test("without WhatsApp the team gets each message ready to send by hand", async () => {
  const { api, as, client, paid } = await setup();
  await paid(await client());
  const team = await as("team@x.test");
  const [message] = (await api.team(team)).messages;
  assert.match(decodeURIComponent(message.url), /^https:\/\/wa\.me\/919000000000\?text=Your Kappiness session is booked/);
  await api.messageSent(team, message.id);
  assert.equal((await api.team(team)).messages.length, 0);
});

test("a confirmed session goes into the psychologist's Google Calendar once, with a Meet link", async () => {
  const calls = [];
  const events = new Map();
  let down = true;
  const reply = (status, data) => ({ ok: status < 400, status, json: async () => data });
  const google = createGoogle({
    clientId: "id", clientSecret: "secret", redirectUri: "http://x/cb",
    request: async (url, init) => {
      if (url.includes("oauth2")) return reply(200, { access_token: "a", refresh_token: "refresh-me" });
      if (init.method === "GET") return reply(200, events.get(url.split("/").pop()));
      const body = JSON.parse(init.body);
      calls.push(body);
      if (events.has(body.id)) return reply(409, {});
      events.set(body.id, { id: body.id, hangoutLink: "https://meet.google.com/abc-defg-hij" });
      return down ? reply(500, {}) : reply(200, events.get(body.id));
    },
  });
  const { api, as, client, paid, wait } = await setup({ google });
  const devika = await as("devika@x.test");
  const state = new URL((await api.googleStart(devika))).searchParams.get("state");
  await assert.rejects(api.googleFinish(await as("nihal@x.test"), { state, code: "c" }), code("calendar_not_connected"));
  await assert.rejects(api.googleFinish(devika, { state, code: "c" }), code("calendar_not_connected"));
  await api.googleFinish(devika, { state: new URL((await api.googleStart(devika))).searchParams.get("state"), code: "c" });
  const { rows: [stored] } = await db.query("select google_token from kappi.psychologists where slug = $1", [slug]);
  assert.ok(stored.google_token && !stored.google_token.includes("refresh-me"));

  const user = await client();
  const id = await paid(user);
  assert.equal((await api.getBooking(user, id)).booking.status, "confirmed");
  assert.equal((await api.getBooking(user, id)).booking.meetUrl, null);
  down = false;
  wait(3);
  await api.tick(); await api.tick();
  assert.equal(events.size, 1);
  assert.equal((await api.getBooking(user, id)).booking.meetUrl, "https://meet.google.com/abc-defg-hij");
  assert.equal(calls.length, 2);
  assert.match(calls[0].id, /^[a-v0-9]{5,}$/);
});

test("WhatsApp sends an approved template and reports refusals", async () => {
  let seen;
  const make = (ok) => createWhatsApp({ token: "t", phoneNumberId: "1", request: async (url, init) => { seen = { url, body: JSON.parse(init.body) }; return { ok, status: ok ? 200 : 400 }; } });
  await make(true).send({ to: "91", kind: "now", when: "w", link: "l" });
  assert.equal(seen.body.template.name, "session_starting");
  await assert.rejects(make(false).send({ to: "91", kind: "now", when: "w", link: "l" }));
  assert.equal(createWhatsApp({}), null);
});

test("a saved Meet room reaches every client the moment payment is confirmed", async () => {
  const sent = [];
  const { api, as, client, paid } = await setup({ whatsapp: { send: async (m) => sent.push(m) } });
  const [team, devika, a] = [(await as("team@x.test")), (await as("devika@x.test")), (await client(1))];
  const waiting = await paid(a);
  assert.equal((await api.getBooking(a, waiting)).booking.meetUrl, null);
  assert.match(sent[0].link, /\/booking\//);

  // Saving the room also reaches the client who was already confirmed and messaged.
  const room = "https://meet.google.com/abc-defg-hij";
  await api.setRoom(devika, { url: "meet.google.com/abc-defg-hij?authuser=0" });
  assert.equal((await api.getBooking(a, waiting)).booking.meetUrl, room);
  assert.deepEqual([sent[1].kind, sent[1].link], ["link", room]);

  const b = await client(2);
  const next = (await api.getAvailability(slug)).days.flatMap((d) => d.slots).filter((s) => s.available)[1].startsAt;
  const id = await paid(b, { startsAt: next });
  assert.equal((await api.getBooking(b, id)).booking.meetUrl, room);
  assert.deepEqual([sent[2].kind, sent[2].link], ["confirmed", room]);
  assert.equal(sent.length, 3);

  await assert.rejects(api.setRoom(a, { url: room }), code("not_allowed"));
  await assert.rejects(api.setRoom(devika, { url: "https://evil.example" }), (e) => /Paste a link/.test(e.fields.url));
  await assert.rejects(api.setRoom(team, { slug: "nihal-rahman", url: room }), (e) => /already uses/.test(e.fields.url));
  await api.setRoom(team, { slug: "nihal-rahman", url: "https://meet.google.com/xyz-wxyz-abc" });
  assert.equal((await api.team(team)).rooms.find((r) => r.slug === "nihal-rahman").room, "https://meet.google.com/xyz-wxyz-abc");
  assert.equal((await api.getBooking(a, waiting)).booking.meetUrl, room);
});

test("the calendar event uses the link the client already has", async () => {
  const room = "https://meet.google.com/abc-defg-hij";
  const events = new Map();
  let down = true;
  let lost = false;
  const google = createGoogle({
    clientId: "id", clientSecret: "secret", redirectUri: "http://localhost:3000/api/mock/google/callback",
    request: async (url, { method, body }) => {
      if (url.includes("oauth2")) return Response.json({ access_token: "a", refresh_token: "r" });
      if (down) return new Response("", { status: 503 });
      const event = JSON.parse(body);
      if (method === "PATCH") {
        const id = url.match(/events\/(\w+)/)[1];
        events.set(id, { ...events.get(id), ...event });
        return Response.json(events.get(id));
      }
      if (events.has(event.id)) return new Response("", { status: 409 });
      events.set(event.id, { ...event, hangoutLink: event.conferenceData ? "https://meet.google.com/new-madeb-ygo" : undefined });
      if (lost) return new Response("", { status: 500 });
      return Response.json(events.get(event.id));
    },
  });
  const { api, as, client, paid, startsAt, wait } = await setup({ google });
  const devika = await as("devika@x.test");
  await api.setRoom(devika, { url: room });
  await api.googleFinish(devika, { state: new URL((await api.googleStart(devika))).searchParams.get("state"), code: "c" });
  const user = await client();

  // Google is down when the payment is confirmed, so the client gets the psychologist's room.
  const first = await paid(user);
  assert.equal((await api.getBooking(user, first)).booking.meetUrl, room);
  down = false;
  wait(3);
  await api.tick();
  const [event] = events.values();
  assert.equal(event.location, room);
  assert.equal(event.conferenceData, null);
  assert.equal((await api.portal(devika)).items[0].calendar, "added");

  // Google saved the event, but its reply was lost.
  lost = true;
  const later = (await api.getAvailability(slug)).days.flatMap((d) => d.slots).find((s) => s.available && s.startsAt > startsAt).startsAt;
  const second = await paid(user, { startsAt: later });
  lost = false;
  wait(3);
  await api.tick();
  assert.equal(events.size, 2);
  const fixed = events.get(`kap${second.replaceAll("-", "")}`);
  assert.equal(fixed.location, room);
  assert.equal(fixed.conferenceData, null);
  assert.equal((await api.getBooking(user, second)).booking.meetUrl, room);
});

test("when several people press at once, each slot, payment and receipt counts only once", async () => {
  const { api, as, client, request, proof } = await setup();
  const people = await Promise.all([1, 2, 3, 4, 5].map(client));
  const tries = await Promise.allSettled(people.map((p) => api.createBooking(p, request())));
  assert.equal(tries.filter((r) => r.status === "fulfilled").length, 1);
  assert.ok(tries.filter((r) => r.status === "rejected").every((r) => r.reason.code === "slot_unavailable"));
  const winner = people[tries.findIndex((r) => r.status === "fulfilled")];
  const { booking } = tries.find((r) => r.status === "fulfilled").value;
  await api.submitProof(winner, booking.id, proof());
  const team = await as("team@x.test");
  const approvals = await Promise.allSettled([api.approve(team, booking.id), api.approve(team, booking.id)]);
  assert.deepEqual(approvals.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
  assert.equal((await api.team(team)).messages.length, 1);
});

test("the database itself refuses a double booking and an oversized screenshot", async () => {
  const { api, client, request } = await setup();
  const { booking } = await api.createBooking(await client(), request());
  const copy = `insert into kappi.bookings (id, reference, status, client_id, client_name, client_email, client_phone, slug, starts_at, duration_minutes, fee_inr, hold_expires_at)
    select gen_random_uuid(), 'KAP-COPY', status, client_id, client_name, client_email, client_phone, slug, starts_at, duration_minutes, fee_inr, hold_expires_at from kappi.bookings where id = $1`;
  await assert.rejects(db.query(copy, [booking.id]), /one_booking_per_slot/);
  await assert.rejects(db.query("insert into kappi.proofs (booking_id, type, hash, bytes, sent_at) values ($1, 'image/png', 'x', $2, now())", [booking.id, Buffer.alloc(5 * 1024 * 1024 + 1)]), /check constraint/);
});

test("only the team can open a screenshot, and it comes back unchanged", async () => {
  const { api, as, client, request } = await setup();
  const user = await client();
  const { booking } = await api.createBooking(user, request());
  const bytes = Buffer.from([0, 255, 137, 80, 78, 71]);
  await api.submitProof(user, booking.id, { hash: "h", type: "image/png", bytes });
  await assert.rejects(api.proofFor(await as("devika@x.test"), booking.id), code("not_allowed"));
  assert.deepEqual((await api.proofFor(await as("team@x.test"), booking.id)).bytes, bytes);
  await assert.rejects(api.getBooking(user, "not-an-id"), code("not_found"));
});

test("a new password replaces the old one and ends open logins", async () => {
  const { api } = await setup();
  const { token } = await api.login({ email: "devika@x.test", password: "staff-pass" });
  assert.equal(await api.setPassword("Devika@x.test", "brand-new-pass"), true);
  assert.equal(await api.setPassword("nobody@x.test", "brand-new-pass"), false);
  assert.equal(await api.userFor(token), null);
  await assert.rejects(api.login({ email: "devika@x.test", password: "staff-pass" }), code("wrong_login"));
  assert.equal((await api.login({ email: "devika@x.test", password: "brand-new-pass" })).user.slug, slug);
});
