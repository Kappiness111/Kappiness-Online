const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");

/** A filled-in Google Calendar page. Works without connecting an account. */
export function calendarUrl({ title, startsAt, minutes, details, link }) {
  const start = Date.parse(startsAt);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: title, dates: `${stamp(start)}/${stamp(start + minutes * 60_000)}`,
    details: link ? `${details}\nJoin: ${link}` : details, ...(link && { location: link }),
  })}`;
}
