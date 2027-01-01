// Starts the reminder timer with the server instead of on the first visit.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { enabled, getBackend } = await import("./lib/server/instance.js");
  if (enabled) await getBackend().catch(() => {});
}
