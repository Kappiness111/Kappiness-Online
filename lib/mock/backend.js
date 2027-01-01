import { randomBytes, randomUUID } from "node:crypto";
import { CONCERNS } from "../options.js";
import { DAY_MS, dayKey, formatShortDate, formatTime, indiaTime } from "../time.js";
import { createAccounts, normalPhone } from "./accounts.js";
import { HttpError } from "./errors.js";

// The booking rules, following docs/api-contract.md. The database, Google and WhatsApp are
// passed in. Tables are in db/. Anything that must not happen twice is decided by the database.
export { HttpError };
export const SESSION_MINUTES = 50;
export const HOLD_MINUTES = 20;
// A person has to check each payment, so sessions can't be booked at the last second.
export const NOTICE_MINUTES = 60;
const WINDOW_DAYS = 14;
const MAX_OPEN = 3;
const MINUTE = 60_000;
const HOLDS = "status in ('pending_payment', 'payment_review', 'confirmed') and not slot_lost";
const MEET = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const iso = (date) => date && new Date(date).toISOString();
const BOOKINGS = `select b.*, p.name as host_name, p.title as host_title, p.photo_url as host_photo, x.sent_at
  from kappi.bookings b join kappi.psychologists p on p.slug = b.slug left join kappi.proofs x on x.booking_id = b.id`;

export function createBackend({
  db,
  now = Date.now,
  siteUrl = "http://localhost:3000",
  payee = { upiId: null, link: null },
  google = null,
  whatsapp = null,
}) {
  const accounts = createAccounts({ db, now });
  const time = (shift = 0) => new Date(now() + shift);
  const past = (at) => new Date(at).getTime() <= now();
  /** Makes everyone who names the same thing take turns until their transaction ends. */
  const lock = (q, name) => q.query("select pg_advisory_xact_lock(hashtext($1))", [name]);

  const need = (user, role) => {
    if (!user) throw new HttpError(401, "login_required", "Log in to continue.");
    if (role && user.role !== role) throw new HttpError(403, "not_allowed", "This page belongs to a different kind of account.");
    return user;
  };
  const noPerson = () => new HttpError(404, "not_found", "We couldn't find that psychologist.");
  const noBooking = () => new HttpError(404, "not_found", "We couldn't find that booking.");

  // ---- Times ----
  /** Ends holds that ran out. Rows someone is working on are left for next time. */
  const settle = () =>
    db.query(
      `update kappi.bookings set status = 'expired' where id in (
         select id from kappi.bookings where status = 'pending_payment' and hold_expires_at <= $1 for update skip locked)`,
      [time()],
    );
  async function takenTimes(q = db) {
    const { rows } = await q.query(`select slug, starts_at from kappi.bookings where ${HOLDS} and starts_at > $1`, [time()]);
    return new Set(rows.map((r) => `${r.slug}|${iso(r.starts_at)}`));
  }
  function days(p, taken) {
    return Array.from({ length: WINDOW_DAYS }, (_, index) => {
      const date = dayKey(now() + index * DAY_MS);
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      const slots = [];
      if (!p.days_off.includes(weekday)) {
        for (let hour = p.first_hour; hour <= p.last_hour; hour++) {
          const start = indiaTime(date, hour, p.start_minute);
          if (start.getTime() < now() + NOTICE_MINUTES * MINUTE) continue;
          const startsAt = start.toISOString();
          slots.push({ startsAt, available: p.accepting && !taken.has(`${p.slug}|${startsAt}`) });
        }
      }
      return { date, slots };
    });
  }
  const openSlots = (p, taken) => days(p, taken).flatMap((day) => day.slots).filter((slot) => slot.available);
  const publicProfile = (p, taken) => ({
    slug: p.slug, name: p.name, nativeName: p.native_name, title: p.title, type: p.type, qualification: p.qualification,
    experienceYears: p.experience_years, feeInr: p.fee_inr, languages: p.languages, concerns: p.concerns, approach: p.approach,
    intro: p.intro, about: p.about, photoUrl: p.photo_url, introAudio: p.intro_audio,
    sessionMinutes: SESSION_MINUTES, nextSlotAt: openSlots(p, taken)[0]?.startsAt ?? null,
  });
  async function person(slug, q = db) {
    const { rows: [p] } = await q.query("select * from kappi.psychologists where slug = $1", [String(slug ?? "")]);
    if (!p) throw noPerson();
    return p;
  }

  // ---- Bookings ----
  async function find(id, q = db, { forUpdate = false } = {}) {
    if (!UUID.test(id)) throw noBooking();
    if (forUpdate) await q.query("select 1 from kappi.bookings where id = $1 for update", [id]);
    const { rows: [b] } = await q.query(`${BOOKINGS} where b.id = $1`, [id]);
    if (!b) throw noBooking();
    return b;
  }
  async function mine(user, id, q, options) {
    need(user);
    const b = await find(id, q, options);
    // Someone else's booking looks the same as one that doesn't exist.
    if (b.client_id !== user.id) throw noBooking();
    return b;
  }
  const list = async (where, params = []) => (await db.query(`${BOOKINGS} where ${where} order by b.starts_at`, params)).rows;

  const base = (b) => ({
    id: b.id, reference: b.reference, status: b.status, startsAt: iso(b.starts_at),
    durationMinutes: b.duration_minutes, feeInr: b.fee_inr, meetUrl: b.status === "confirmed" ? b.meet_url : null,
    psychologist: { slug: b.slug, name: b.host_name, title: b.host_title, photoUrl: b.host_photo },
  });
  const clientView = (b) => ({
    ...base(b),
    client: { name: b.client_name, email: b.client_email, phone: b.client_phone },
    holdExpiresAt: iso(b.hold_expires_at),
    rejection: b.rejection,
    receipt: b.receipt_number && { number: b.receipt_number, at: iso(b.receipt_at) },
    payTo: ["pending_payment", "expired"].includes(b.status) ? payee : undefined,
  });
  const psychologistView = (b) => ({
    ...base(b), client: { name: b.client_name, phone: b.client_phone }, concern: b.concern, note: b.note,
    calendar: b.calendar_event_id ? "added" : b.calendar_failed ? "failed" : "waiting",
  });
  const teamView = (b) => ({
    ...base(b), client: { name: b.client_name, email: b.client_email, phone: b.client_phone },
    sentAt: iso(b.sent_at), late: past(b.starts_at) || b.slot_lost,
  });

  function validate({ phone, concern, note, consent }) {
    const fields = {};
    if (!normalPhone(phone)) fields.phone = "Enter a phone number with at least 10 digits.";
    if (concern && !CONCERNS.some((c) => c.id === concern)) fields.concern = "Choose a topic from the list.";
    if (String(note ?? "").length > 500) fields.note = "Keep this under 500 characters.";
    if (consent !== true) fields.consent = "Tick this box to continue.";
    if (Object.keys(fields).length) throw new HttpError(422, "invalid", "Check the highlighted details.", fields);
  }
  async function refuseUsedProof(q, id, hash) {
    const { rows } = await q.query(
      `select 1 from kappi.proofs x join kappi.bookings b on b.id = x.booking_id
       where x.hash = $1 and b.id <> $2 and b.status in ('payment_review', 'confirmed', 'paid_slot_lost')`, [hash, id]);
    if (rows.length)
      throw new HttpError(422, "invalid", "Check the highlighted details.", { screenshot: "This screenshot was already sent for another booking. Choose the one for this payment." });
  }
  function needPayable(b) {
    if (!["pending_payment", "expired"].includes(b.status))
      throw new HttpError(409, "not_payable", "We already have the screenshot for this booking.");
  }

  // ---- WhatsApp ----
  const joinLink = (b) => b.meet_url ?? `${siteUrl}/booking/${b.id}`;
  const when = (b) => `${formatShortDate(b.starts_at)}, ${formatTime(b.starts_at)} IST`;
  const MESSAGES = {
    confirmed: (b) => `Your Kappiness session is booked for ${when(b)}. Join here: ${joinLink(b)}`,
    link: (b) => `Here is the Google Meet link for your Kappiness session on ${when(b)}: ${joinLink(b)}`,
    hour: (b) => `Your Kappiness session is at ${formatTime(b.starts_at)} IST today. Join here: ${joinLink(b)}`,
    now: (b) => `Your Kappiness session is starting now. Join here: ${joinLink(b)}`,
  };
  const queue = (q, bookingId, kind) =>
    q.query(
      "insert into kappi.messages (id, booking_id, kind, status, created_at) values ($1, $2, $3, $4, $5) on conflict (booking_id, kind) do nothing",
      [randomUUID(), bookingId, kind, whatsapp ? "queued" : "manual", time()],
    );
  async function deliver() {
    if (!whatsapp) return;
    // Claiming first means two servers never send the same message. A claim lapses if its server stops.
    const { rows } = await db.query(
      `update kappi.messages set attempts = attempts + 1, claimed_at = $1 where id in (
         select id from kappi.messages where status = 'queued' and (claimed_at is null or claimed_at < $2)
         order by seq limit 20 for update skip locked) returning id, booking_id, kind, attempts, seq`,
      [time(), time(-2 * MINUTE)],
    );
    for (const m of rows.sort((a, b) => Number(a.seq) - Number(b.seq))) {
      const b = await find(m.booking_id);
      let status = "sent";
      try {
        await whatsapp.send({ to: b.client_phone, kind: m.kind, when: when(b), link: joinLink(b) });
      } catch (error) {
        console.error(`WhatsApp ${m.kind} for ${b.reference} failed: ${error.message}`);
        // After three failures the team sees it and can send it by hand.
        status = m.attempts >= 3 ? "manual" : "queued";
      }
      await db.query("update kappi.messages set status = $2, claimed_at = null where id = $1", [m.id, status]);
    }
  }

  // ---- Google Meet rooms ----
  function meetLink(url) {
    const link = String(url ?? "").trim().replace(/[?#].*$/, "").replace(/^(?=meet\.google\.com\/)/, "https://");
    if (!MEET.test(link)) throw new HttpError(422, "invalid", "Check the link.", { url: "Paste a link like https://meet.google.com/abc-defg-hij" });
    return link;
  }
  /** Puts a link on a booking. If the client was already messaged with another one, they get the new one. */
  async function giveLink(q, b, url) {
    if (b.meet_url === url) return;
    await q.query("update kappi.bookings set meet_url = $2 where id = $1", [b.id, url]);
    const { rows } = await q.query("select 1 from kappi.messages where booking_id = $1 and kind in ('confirmed', 'link') and status = 'sent'", [b.id]);
    if (!rows.length) return;
    await q.query("delete from kappi.messages where booking_id = $1 and kind = 'link'", [b.id]);
    await queue(q, b.id, "link");
  }

  // ---- Google Calendar ----
  async function addToCalendar(id) {
    if (!google) return;
    // Only one try every two minutes, whoever asks.
    const { rows: [b] } = await db.query(
      `update kappi.bookings b set calendar_tried_at = $2 from kappi.psychologists p
       where b.id = $1 and p.slug = b.slug and p.google_token is not null and b.status = 'confirmed' and b.starts_at > $2
         and (b.calendar_event_id is null or b.meet_url is null) and (b.calendar_tried_at is null or b.calendar_tried_at <= $3)
       returning b.*, p.google_token`,
      [id, time(), time(-2 * MINUTE)],
    );
    if (!b) return;
    try {
      const event = await google.addEvent(b.google_token, {
        // Fixed per booking, so a retry can never add it twice.
        eventId: `kap${b.id.replaceAll("-", "")}`,
        title: `Kappiness session: ${b.client_name}`,
        description: `Booking ${b.reference}. Details are in your Kappiness dashboard.`,
        startsAt: iso(b.starts_at),
        endsAt: iso(new Date(b.starts_at).getTime() + b.duration_minutes * MINUTE),
        meetUrl: b.meet_url,
      });
      await db.query("update kappi.bookings set calendar_event_id = $2, calendar_failed = false, meet_url = coalesce(meet_url, $3) where id = $1", [id, event.eventId, event.meetUrl]);
    } catch (error) {
      console.error(`Calendar event for ${b.reference} failed: ${error.message}`);
      await db.query("update kappi.bookings set calendar_failed = true where id = $1", [id]);
      if (error.disconnected) await db.query("update kappi.psychologists set google_token = null where slug = $1 and google_token = $2", [b.slug, b.google_token]);
    }
  }
  /** What follows a confirmed payment: the calendar event, the link, then the client's message. */
  async function finish(id) {
    await addToCalendar(id);
    // A new link from Google if it is connected, or else the psychologist's own room.
    await db.query("update kappi.bookings b set meet_url = p.meet_room from kappi.psychologists p where p.slug = b.slug and b.id = $1 and b.meet_url is null", [id]);
    await queue(db, id, "confirmed");
    await deliver();
  }

  let ticking = false;
  /** Runs every half minute: calendar retries, then reminders that are due. */
  async function tick() {
    if (ticking) return;
    ticking = true;
    try {
      await settle();
      const { rows } = await db.query(
        `select b.id, b.starts_at, b.receipt_at, exists (select 1 from kappi.messages m where m.booking_id = b.id and m.kind = 'confirmed') as told
         from kappi.bookings b where b.status = 'confirmed' and b.starts_at > $1`, [time(-10 * MINUTE)]);
      for (const b of rows) {
        if (b.told) await addToCalendar(b.id);
        // The server stopped halfway through confirming this one.
        else if (new Date(b.receipt_at) < time(-MINUTE)) await finish(b.id);
      }
      for (const b of rows) {
        const starts = new Date(b.starts_at).getTime();
        const minutes = (starts - now()) / MINUTE;
        if (minutes <= 3) await queue(db, b.id, "now");
        // Someone confirmed inside the last hour already has the link.
        else if (minutes <= 60 && new Date(b.receipt_at).getTime() < starts - 70 * MINUTE) await queue(db, b.id, "hour");
      }
      await deliver();
    } finally {
      ticking = false;
    }
  }

  return {
    ...accounts,
    tick,
    /** Adds sample psychologists, keeping any that already exist. */
    async seedPsychologists(people) {
      for (const p of people)
        await db.query(
          `insert into kappi.psychologists (slug, name, native_name, title, type, qualification, experience_years, fee_inr, languages, concerns,
             approach, intro, about, photo_url, intro_audio, first_hour, last_hour, start_minute, days_off, accepting)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, $16, $17, $18, $19, $20) on conflict (slug) do nothing`,
          [p.slug, p.name, p.nativeName ?? null, p.title, p.type, p.qualification, p.experienceYears, p.feeInr, p.languages, p.concerns,
            p.approach, p.intro, p.about, p.photoUrl ?? null, p.introAudio ? JSON.stringify(p.introAudio) : null, p.hours[0], p.hours[1], p.minute, p.daysOff, p.accepting ?? true],
        );
    },
    async listPsychologists({ q = "", type, concern, language, maxFee, sort } = {}) {
      await settle();
      const query = q.trim().toLowerCase();
      const taken = await takenTimes();
      const { rows } = await db.query("select * from kappi.psychologists order by position");
      const items = rows.map((p) => publicProfile(p, taken)).filter(
        (p) =>
          (!query || [p.name, p.title, ...p.approach].join(" ").toLowerCase().includes(query)) &&
          (!type || p.type === type) &&
          (!concern || p.concerns.includes(concern)) &&
          (!language || p.languages.includes(language)) &&
          (!Number(maxFee) || p.feeInr <= Number(maxFee)),
      );
      const soonest = (p) => (p.nextSlotAt ? Date.parse(p.nextSlotAt) : Infinity);
      const by = {
        fee: (a, b) => a.feeInr - b.feeInr,
        experience: (a, b) => b.experienceYears - a.experienceYears,
      }[sort] ?? ((a, b) => (soonest(a) === soonest(b) ? 0 : soonest(a) - soonest(b)));
      return { items: items.sort(by) };
    },
    async getPsychologist(slug) {
      await settle();
      return { psychologist: publicProfile(await person(slug), await takenTimes()) };
    },
    async getAvailability(slug) {
      await settle();
      return { timeZone: "Asia/Kolkata", days: days(await person(slug), await takenTimes()) };
    },

    // ---- Client ----
    async createBooking(user, input) {
      need(user);
      if (user.role !== "client") throw new HttpError(403, "not_allowed", "Use a client account to book a session.");
      await person(input.psychologistSlug);
      validate(input);
      await settle();
      const gone = () => new HttpError(409, "slot_unavailable", "That time has just been taken or has passed. Choose another time.");
      try {
        const id = await db.tx(async (q) => {
          await lock(q, `client ${user.id}`);
          await lock(q, `slot ${input.psychologistSlug} ${input.startsAt}`);
          const p = await person(input.psychologistSlug, q);
          const { rows: own } = await q.query(`select id, slug, starts_at, status from kappi.bookings where client_id = $1 and ${HOLDS}`, [user.id]);
          const repeat = own.find((b) => b.slug === p.slug && iso(b.starts_at) === input.startsAt);
          if (repeat) return repeat.id;
          if (own.filter((b) => b.status !== "confirmed").length >= MAX_OPEN)
            throw new HttpError(409, "too_many_open", "You already have three sessions waiting for payment. Finish or let one of those go first.");
          const slot = openSlots(p, await takenTimes(q)).find((s) => s.startsAt === input.startsAt);
          if (!slot) throw gone();
          const fresh = randomUUID();
          await q.query(
            `insert into kappi.bookings (id, reference, status, client_id, client_name, client_email, client_phone, slug, starts_at, duration_minutes, fee_inr, concern, note, hold_expires_at, created_at)
             values ($1, $2, 'pending_payment', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
            [fresh, `KAP-${randomBytes(4).toString("hex").toUpperCase()}`, user.id, user.name, user.email, normalPhone(input.phone), p.slug, new Date(slot.startsAt),
              SESSION_MINUTES, p.fee_inr, input.concern || null, String(input.note ?? "").trim() || null, time(HOLD_MINUTES * MINUTE), time()],
          );
          return fresh;
        });
        return { booking: clientView(await find(id)) };
      } catch (error) {
        if (error.code === "23505" && /one_booking_per_slot/.test(error.constraint ?? error.message)) throw gone();
        throw error;
      }
    },
    async getBooking(user, id) {
      await settle();
      return { booking: clientView(await mine(user, id)) };
    },
    async listBookings(user) {
      need(user);
      await settle();
      return { items: (await list("b.client_id = $1", [user.id])).map(clientView) };
    },
    /** Throws unless this booking can take a proof, before the file is read. */
    async checkProof(user, id) {
      needPayable(await mine(user, id));
    },
    async submitProof(user, id, { hash, type, bytes }) {
      await settle();
      await db.tx(async (q) => {
        await lock(q, `proof ${hash}`);
        const seen = await mine(user, id, q);
        await lock(q, `slot ${seen.slug} ${iso(seen.starts_at)}`);
        const b = await mine(user, id, q, { forUpdate: true });
        needPayable(b);
        await refuseUsedProof(q, id, hash);
        // Paid after the hold ran out: take the slot back if nobody else has it.
        const { rows: rivals } = await q.query(`select 1 from kappi.bookings where slug = $1 and starts_at = $2 and id <> $3 and ${HOLDS}`, [b.slug, b.starts_at, id]);
        const lost = b.status === "expired" && (past(b.starts_at) || rivals.length > 0);
        await q.query("update kappi.bookings set status = 'payment_review', rejection = null, slot_lost = $2 where id = $1", [id, lost]);
        await q.query(
          `insert into kappi.proofs (booking_id, type, hash, bytes, sent_at) values ($1, $2, $3, $4, $5)
           on conflict (booking_id) do update set type = excluded.type, hash = excluded.hash, bytes = excluded.bytes, sent_at = excluded.sent_at`,
          [id, type, hash, bytes, time()],
        );
      });
      return { booking: clientView(await find(id)) };
    },

    // ---- Kappiness team ----
    async team(user) {
      need(user, "team");
      const [review, stuck, confirmed, messages, total, rooms] = await Promise.all([
        list("b.status = 'payment_review'"),
        list("b.status = 'paid_slot_lost'"),
        list("b.status = 'confirmed' and b.starts_at > $1", [time(-DAY_MS)]),
        db.query("select m.id, m.kind, b.id as booking_id, b.client_name, b.client_phone, b.reference, b.starts_at, b.duration_minutes, b.meet_url from kappi.messages m join kappi.bookings b on b.id = m.booking_id where m.status = 'manual' order by m.seq"),
        db.query("select coalesce(sum(fee_inr), 0)::int as inr from kappi.bookings where receipt_at >= $1", [indiaTime(dayKey(now()), 0)]),
        db.query("select slug, name, meet_room, google_token is not null as connected from kappi.psychologists order by position"),
      ]);
      return {
        review: review.map(teamView),
        stuck: stuck.map(teamView),
        confirmed: confirmed.map(teamView),
        messages: messages.rows
          // A reminder is no use once the session is over.
          .filter((m) => new Date(m.starts_at).getTime() + m.duration_minutes * MINUTE >= now())
          .map((m) => ({ id: m.id, kind: m.kind, name: m.client_name, reference: m.reference, url: `https://wa.me/${m.client_phone}?text=${encodeURIComponent(MESSAGES[m.kind]({ ...m, id: m.booking_id }))}` })),
        receivedTodayInr: total.rows[0].inr,
        whatsappConnected: Boolean(whatsapp),
        rooms: rooms.rows.map((r) => ({ slug: r.slug, name: r.name, room: r.meet_room, automatic: Boolean(google && r.connected) })),
      };
    },
    async proofFor(user, id) {
      need(user, "team");
      if (!UUID.test(id)) throw noBooking();
      const { rows: [proof] } = await db.query("select type, bytes from kappi.proofs where booking_id = $1", [id]);
      if (!proof) throw new HttpError(404, "not_found", "No screenshot was sent for this booking.");
      return { type: proof.type, bytes: Buffer.from(proof.bytes) };
    },
    async approve(user, id) {
      need(user, "team");
      const lost = await db.tx(async (q) => {
        const b = await find(id, q, { forUpdate: true });
        if (b.status !== "payment_review") throw new HttpError(409, "already_done", "This payment has already been dealt with.");
        const { rows: [{ value }] } = await q.query("insert into kappi.counters (name, value) values ('receipts', 1) on conflict (name) do update set value = kappi.counters.value + 1 returning value");
        const gone = b.slot_lost || past(b.starts_at);
        await q.query("update kappi.bookings set status = $2, receipt_number = $3, receipt_at = $4 where id = $1",
          [id, gone ? "paid_slot_lost" : "confirmed", `KR-${dayKey(now()).slice(0, 4)}-${String(value).padStart(4, "0")}`, time()]);
        return gone;
      });
      if (!lost) await finish(id);
      return { booking: teamView(await find(id)) };
    },
    async reject(user, id, reason) {
      need(user, "team");
      const text = String(reason ?? "").trim().slice(0, 300);
      if (!text) throw new HttpError(422, "invalid", "Say what was wrong, so the client can fix it.", { reason: "Say what was wrong, so the client can fix it." });
      await db.tx(async (q) => {
        const b = await find(id, q, { forUpdate: true });
        if (b.status !== "payment_review") throw new HttpError(409, "already_done", "This payment has already been dealt with.");
        // Longer than a new hold: the client may not be looking at the page.
        const until = new Date(Math.min(now() + 60 * MINUTE, new Date(b.starts_at).getTime()));
        await q.query("update kappi.bookings set status = $2, rejection = $3, hold_expires_at = $4 where id = $1", [id, b.slot_lost ? "expired" : "pending_payment", text, until]);
      });
      return { booking: teamView(await find(id)) };
    },
    async messageSent(user, id) {
      need(user, "team");
      if (UUID.test(id)) await db.query("update kappi.messages set status = 'sent' where id = $1 and status = 'manual'", [id]);
      return {};
    },

    // ---- Psychologist ----
    async portal(user) {
      need(user, "psychologist");
      const host = await person(user.slug);
      return {
        profile: { name: user.name, slug: user.slug, room: host.meet_room },
        calendar: { available: Boolean(google), connected: Boolean(host.google_token) },
        items: (await list("b.slug = $1 and b.status = 'confirmed'", [user.slug])).map(psychologistView),
      };
    },
    async setMeet(user, id, url) {
      need(user, "psychologist");
      const link = meetLink(url);
      await db.tx(async (q) => {
        const b = await find(id, q, { forUpdate: true });
        if (b.slug !== user.slug || b.status !== "confirmed") throw noBooking();
        await giveLink(q, b, link);
      });
      await deliver();
      return { booking: psychologistView(await find(id)) };
    },
    /** Saves the room every new session uses. Psychologists set their own, the team can set anyone's. */
    async setRoom(user, { url, slug }) {
      need(user);
      if (!["psychologist", "team"].includes(user.role)) throw new HttpError(403, "not_allowed", "This page belongs to a different kind of account.");
      const host = await person(user.role === "team" ? slug : user.slug);
      const room = meetLink(url);
      await db.tx(async (q) => {
        await lock(q, "rooms");
        const { rows: [other] } = await q.query("select name from kappi.psychologists where meet_room = $1 and slug <> $2", [room, host.slug]);
        if (other) throw new HttpError(422, "invalid", "Check the link.", { url: `${other.name} already uses this room. Each psychologist needs their own.` });
        const { meet_room: before } = await person(host.slug, q);
        await q.query("update kappi.psychologists set meet_room = $2 where slug = $1", [host.slug, room]);
        const { rows } = await q.query(
          `select id, meet_url from kappi.bookings where slug = $1 and status = 'confirmed' and starts_at + duration_minutes * interval '1 minute' > $2
             and (meet_url is null or meet_url = $3) for update`, [host.slug, time(), before]);
        for (const b of rows) await giveLink(q, b, room);
      });
      await deliver();
      return { room };
    },
    async googleStart(user) {
      need(user, "psychologist");
      if (!google) throw new HttpError(503, "not_set_up", "Google Calendar isn't set up on this site yet.");
      const key = randomBytes(24).toString("base64url");
      await db.query("delete from kappi.oauth_states where expires_at <= $1", [time()]);
      await db.query("insert into kappi.oauth_states (key, user_id, expires_at) values ($1, $2, $3)", [key, user.id, time(10 * MINUTE)]);
      return google.consentUrl(key);
    },
    async googleFinish(user, { state: key, code }) {
      need(user, "psychologist");
      const { rows: [started] } = await db.query("delete from kappi.oauth_states where key = $1 returning user_id, expires_at", [String(key ?? "")]);
      if (!google || !code || started?.user_id !== user.id || past(started.expires_at))
        throw new HttpError(400, "calendar_not_connected", "Google Calendar wasn't connected. Try again.");
      await db.query("update kappi.psychologists set google_token = $2 where slug = $1", [user.slug, await google.exchange(code)]);
      await tick();
    },
    async googleStop(user) {
      need(user, "psychologist");
      await db.query("update kappi.psychologists set google_token = null where slug = $1", [user.slug]);
      return {};
    },
  };
}
