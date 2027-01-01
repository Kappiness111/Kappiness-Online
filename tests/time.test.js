import assert from "node:assert/strict";
import test from "node:test";
import { dayKey, describeAvailability, formatCountdown, formatTime, indiaTime } from "../lib/time.js";

const now = Date.parse("2026-12-29T10:00:00Z"); // 3:30 pm in India
const inMinutes = (n) => new Date(now + n * 60_000).toISOString();

test("availability label follows the server's next slot", () => {
  assert.equal(describeAvailability(null, now).state, "unavailable");
  assert.equal(describeAvailability(inMinutes(-1), now).state, "passed");
  assert.equal(describeAvailability(inMinutes(5), now).text, "Available now");
  assert.equal(describeAvailability(inMinutes(21), now).text, "Available in 21 minutes");
  assert.equal(describeAvailability(inMinutes(59), now).soon, true);
  assert.equal(describeAvailability(inMinutes(60), now).soon, false);
  assert.match(describeAvailability(inMinutes(120), now).text, /^Today, 5:30/);
  assert.match(describeAvailability("2026-12-29T18:30:00Z", now).text, /^Tomorrow, 12:00/);
});

test("India calendar day and time convert correctly around midnight", () => {
  assert.equal(dayKey("2026-12-29T18:29:00Z"), "2026-12-29");
  assert.equal(dayKey("2026-12-29T18:30:00Z"), "2026-12-30");
  assert.equal(indiaTime("2027-01-01", 0, 30).toISOString(), "2026-12-31T19:00:00.000Z");
  assert.match(formatTime("2026-12-29T10:00:00Z"), /3:30/);
});

test("countdown never goes negative", () => {
  assert.equal(formatCountdown(65_000), "1:05");
  assert.equal(formatCountdown(-5), "0:00");
});
