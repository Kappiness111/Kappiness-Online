import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const EVENTS = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

/** Google Calendar and Meet, or null until its keys are set (docs/setup.md). */
export function createGoogle({ clientId, clientSecret, redirectUri, request = fetch }) {
  if (!clientId || !clientSecret) return null;
  // Refresh tokens open someone's calendar, so they are never stored readable.
  const key = scryptSync(clientSecret, "kappiness-google-token", 32);
  const seal = (text) => {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
  };
  const open = (sealed) => {
    const raw = Buffer.from(sealed, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
  };

  async function token(params) {
    const response = await request("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...params }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await response.json();
    // invalid_grant means the psychologist removed our access.
    if (!response.ok) throw Object.assign(new Error(`Google token: ${data.error}`), { disconnected: data.error === "invalid_grant" });
    return data;
  }

  return {
    consentUrl: (state) =>
      `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
        client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: SCOPE,
        access_type: "offline", prompt: "consent", state,
      })}`,
    async exchange(code) {
      const data = await token({ grant_type: "authorization_code", code, redirect_uri: redirectUri });
      if (!data.refresh_token) throw new Error("Google sent no refresh token");
      return seal(data.refresh_token);
    },
    async addEvent(sealed, { eventId, title, description, startsAt, endsAt, meetUrl }) {
      const { access_token } = await token({ grant_type: "refresh_token", refresh_token: open(sealed) });
      const call = (url, body, method = body ? "POST" : "GET") =>
        request(url, {
          method,
          headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
          body: body && JSON.stringify(body),
          signal: AbortSignal.timeout(10_000),
        });
      const details = {
        summary: title, description, visibility: "private",
        start: { dateTime: startsAt, timeZone: "Asia/Kolkata" },
        end: { dateTime: endsAt, timeZone: "Asia/Kolkata" },
        // A client who already has a link must find the psychologist there, so no second one is made.
        ...(meetUrl
          ? { location: meetUrl, conferenceData: null }
          : { conferenceData: { createRequest: { requestId: eventId, conferenceSolutionKey: { type: "hangoutsMeet" } } } }),
      };
      let response = await call(`${EVENTS}?conferenceDataVersion=1`, { id: eventId, ...details });
      // 409: an earlier try already added it. Read that one, or point it at the client's link.
      if (response.status === 409)
        response = meetUrl
          ? await call(`${EVENTS}/${eventId}?conferenceDataVersion=1`, details, "PATCH")
          : await call(`${EVENTS}/${eventId}`);
      if (!response.ok) throw new Error(`Google Calendar replied ${response.status}`);
      const event = await response.json();
      return { eventId: event.id, meetUrl: meetUrl ?? event.hangoutLink ?? null };
    },
  };
}
