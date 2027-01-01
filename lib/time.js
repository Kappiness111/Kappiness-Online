// Times travel as UTC ISO strings and are always shown in India time.
export const TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;
export const DAY_MS = 24 * 60 * MINUTE;

const format = (options) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: TIME_ZONE, ...options });
const timeFormat = format({ hour: "numeric", minute: "2-digit", hour12: true });
const longDateFormat = format({ weekday: "long", day: "numeric", month: "long" });
const shortDateFormat = format({ weekday: "short", day: "numeric", month: "short" });

const fullDateFormat = format({ day: "numeric", month: "long", year: "numeric" });

const toDate = (value) => new Date(value);

/** "2026-12-29" for the India calendar day containing this instant. */
export const dayKey = (value) =>
  new Date(toDate(value).getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);

/** UTC instant for a wall-clock time on an India calendar day. */
export const indiaTime = (day, hour, minute = 0) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + (hour * 60 + minute) * MINUTE - IST_OFFSET_MS);

export const indiaHour = (value) =>
  new Date(toDate(value).getTime() + IST_OFFSET_MS).getUTCHours();

export const formatTime = (value) => timeFormat.format(toDate(value));
export const formatLongDate = (value) => longDateFormat.format(toDate(value));
export const formatShortDate = (value) => shortDateFormat.format(toDate(value));

export const formatFullDate = (value) => fullDateFormat.format(toDate(value));

export function relativeDay(value, now) {
  const day = dayKey(value);
  if (day === dayKey(now)) return "Today";
  if (day === dayKey(now + DAY_MS)) return "Tomorrow";
  return formatShortDate(value);
}

export function formatCountdown(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * Turns the server's next bookable slot into a label.
 * `now` must be server-corrected time (see lib/clock.js).
 * soon = the psychologist can be seen within the hour.
 */
export function describeAvailability(nextSlotAt, now) {
  if (!nextSlotAt) return { state: "unavailable", soon: false, text: "No open times right now" };
  const wait = Date.parse(nextSlotAt) - now;
  if (wait <= 0) return { state: "passed", soon: false, text: "Checking times" };
  const minutes = Math.ceil(wait / MINUTE);
  if (minutes <= 5) return { state: "now", soon: true, text: "Available now" };
  if (minutes < 60) return { state: "soon", soon: true, text: `Available in ${minutes} minutes` };
  return {
    state: "later",
    soon: false,
    text: `${relativeDay(nextSlotAt, now)}, ${formatTime(nextSlotAt)}`,
  };
}

/** One piece of a day like "2027-01-31", such as its weekday or number. */
export const dayPart = (key, options) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...options }).format(new Date(`${key}T06:30:00Z`));
