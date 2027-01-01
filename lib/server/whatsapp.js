/** WhatsApp Cloud API, or null until its keys are set (docs/setup.md). */
export function createWhatsApp({ token, phoneNumberId, version = "v23.0", language = "en", request = fetch }) {
  if (!token || !phoneNumberId) return null;
  // Names of the message templates Meta must approve first.
  const templates = { confirmed: "session_booked", link: "session_link", hour: "session_in_an_hour", now: "session_starting" };
  return {
    async send({ to, kind, when, link }) {
      const response = await request(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp", to, type: "template",
          template: {
            name: templates[kind], language: { code: language },
            components: [{ type: "body", parameters: [when, link].map((text) => ({ type: "text", text })) }],
          },
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`WhatsApp replied ${response.status}`);
    },
  };
}
