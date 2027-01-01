import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { HttpError } from "@/lib/mock/errors";
import { enabled, getBackend, readUpload } from "@/lib/server/instance";

const COOKIE = "kappiness_session";
const cookie = (token, maxAge) =>
  `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

async function readJson(request) {
  // A plain HTML form on another site can't send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new HttpError(415, "bad_request", "Send JSON.");
  return request.json().catch(() => {
    throw new HttpError(400, "bad_request", "Send valid JSON.");
  });
}
function cronAllowed(request) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return Boolean(secret) && given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(request, { params }) {
  await connection();
  const [resource, id, action, step] = (await params).path;
  const reply = (data, headers) => Response.json({ ...data, serverTime: new Date().toISOString() }, { headers });
  try {
    if (!enabled) throw new HttpError(404, "not_found", "Not found.");
    const api = await getBackend();
    const token = request.cookies.get(COOKIE)?.value;
    const user = await api.userFor(token);
    const url = new URL(request.url);
    const login = ({ token: fresh, maxAge, user: who }) => reply({ user: who }, { "Set-Cookie": cookie(fresh, maxAge) });
    const route = {
      GET: {
        "me": () => ({ user }),
        "psychologists": () => api.listPsychologists(Object.fromEntries(url.searchParams)),
        "psychologists/:id": () => api.getPsychologist(id),
        "psychologists/:id/availability": () => api.getAvailability(id),
        "bookings": () => api.listBookings(user),
        "bookings/:id": () => api.getBooking(user, id),
        "team": () => api.team(user),
        "portal": () => api.portal(user),
        "proofs/:id": async () => {
          const { type, bytes } = await api.proofFor(user, id);
          return new Response(bytes, { headers: { "Content-Type": type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
        },
        "google/:id": async () => {
          if (id === "connect") return new Response(null, { status: 302, headers: { Location: await api.googleStart(user) } });
          if (id !== "callback") throw new HttpError(404, "not_found", "Not found.");
          const done = await api.googleFinish(user, Object.fromEntries(url.searchParams)).then(() => "connected", (error) => {
            console.error("Google connection failed:", error.message);
            return "failed";
          });
          return new Response(null, { status: 302, headers: { Location: `/portal?calendar=${done}` } });
        },
      },
      POST: {
        "auth/:id": async () => {
          if (id === "signup") return login(await api.signup(await readJson(request)));
          if (id === "login") return login(await api.login(await readJson(request)));
          if (id !== "logout") throw new HttpError(404, "not_found", "Not found.");
          await api.logout(token);
          return reply({ user: null }, { "Set-Cookie": cookie("", 0) });
        },
        "bookings": async () => api.createBooking(user, await readJson(request)),
        "bookings/:id/proof": async () => {
          await api.checkProof(user, id);
          if (Number(request.headers.get("content-length")) > 6 * 1024 * 1024)
            throw new HttpError(413, "invalid", "Choose an image under 5 MB.", { screenshot: "Choose an image under 5 MB." });
          const form = await request.formData();
          return api.submitProof(user, id, await readUpload(form.get("screenshot")));
        },
        "team/:id/approve": () => api.approve(user, id),
        "team/:id/reject": async () => api.reject(user, id, (await readJson(request)).reason),
        "team/:id/sent": () => api.messageSent(user, id),
        "rooms": async () => api.setRoom(user, await readJson(request)),
        "portal/:id/meet": async () => api.setMeet(user, id, (await readJson(request)).url),
        "portal/:id": () => {
          if (id !== "disconnect") throw new HttpError(404, "not_found", "Not found.");
          return api.googleStop(user);
        },
        "cron/:id": async () => {
          if (id !== "reminders" || !cronAllowed(request)) throw new HttpError(404, "not_found", "Not found.");
          await api.tick();
          return {};
        },
      },
    }[request.method]?.[[resource, id && ":id", action, step].filter(Boolean).join("/")];
    if (!route) throw new HttpError(404, "not_found", "Not found.");
    const result = await route();
    return result instanceof Response ? result : reply(result);
  } catch (error) {
    // By name: the server timer and this route load separate copies of the class.
    if (error?.name !== "HttpError") throw error;
    const { status, code, message, fields } = error;
    return Response.json({ error: { code, message, fields } }, { status });
  }
}

export { handle as GET, handle as POST };
