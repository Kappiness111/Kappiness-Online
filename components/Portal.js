"use client";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import DeskBand from "@/components/DeskBand";
import Field from "@/components/Field";
import MeetRoom from "@/components/MeetRoom";
import { LoadError } from "@/components/Notice";
import { api, useApi } from "@/lib/api";
import { calendarUrl } from "@/lib/calendar";
import { useNow } from "@/lib/clock";
import { API_BASE } from "@/lib/config";
import { serif } from "@/lib/fonts";
import { concernLabel } from "@/lib/options";
import { DAY_MS, dayKey, dayPart, formatLongDate, formatTime, relativeDay } from "@/lib/time";

const end = (b) => Date.parse(b.startsAt) + b.durationMinutes * 60_000;

function MeetLink({ booking, onSaved }) {
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  async function save(event) {
    event.preventDefault();
    const { url } = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    try {
      await api(`/portal/${booking.id}/meet`, { body: { url } });
      onSaved();
    } catch (problem) {
      setError(problem.fields?.url ?? problem.message);
      setSaving(false);
    }
  }
  return (
    <form onSubmit={save} noValidate className="mt-4 rounded-xl bg-mist p-4">
      <Field label="Google Meet link" error={error}>
        {(p) => <div className="flex flex-wrap gap-2"><input {...p} name="url" placeholder="https://meet.google.com/abc-defg-hij" className="field min-w-0 flex-1 basis-56" /><button className="btn btn-primary" disabled={saving}>Save link</button></div>}
      </Field>
      <p className="mt-2 text-base text-ink-soft"><a className="link" href="https://meet.google.com/new" target="_blank" rel="noopener noreferrer">Create a link in Google Meet</a> and paste it here. Your client sees it as soon as you save.</p>
    </form>
  );
}

function Session({ booking: b, now, onSaved }) {
  const live = now >= Date.parse(b.startsAt) - 5 * 60_000 && now < end(b);
  const done = now >= end(b);
  return (
    <li className={`grid gap-x-6 gap-y-2 p-5 sm:grid-cols-[7.5rem_1fr] sm:p-7 ${live ? "bg-[#fff6e6]" : ""}`}>
      <p className={`text-xl font-semibold tabular-nums ${done ? "text-ink-soft" : "text-cocoa"}`}>{formatTime(b.startsAt)}<span className="block text-base font-normal text-ink-soft">{live ? "Now" : done ? "Finished" : `${b.durationMinutes} minutes`}</span></p>
      <article>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-xl">{b.client.name}</h3>
            <p className="text-ink-soft">{b.concern ? concernLabel(b.concern) : "Hasn’t chosen a topic"}</p>
          </div>
          {b.meetUrl && !done && <a className="btn btn-primary" href={b.meetUrl} target="_blank" rel="noopener noreferrer">Join on Meet</a>}
        </div>
        {b.note && <blockquote className="mt-4 rounded-xl bg-mist px-4 py-3"><span className="block text-base text-ink-soft">What they want you to know first</span>{b.note}</blockquote>}
        {!b.meetUrl && !done && <MeetLink booking={b} onSaved={onSaved} />}
        {!done && (
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5">
            {b.calendar === "added" ? <span className="font-semibold text-open">In your Google Calendar</span> : (
              <a className="link" target="_blank" rel="noopener noreferrer" href={calendarUrl({ title: `Kappiness session: ${b.client.name}`, startsAt: b.startsAt, minutes: b.durationMinutes, details: `Booking ${b.reference}`, link: b.meetUrl })}>Add to Google Calendar</a>
            )}
            <a className="link" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${b.client.phone}`}>WhatsApp {b.client.name.split(" ")[0]}</a>
          </p>
        )}
      </article>
    </li>
  );
}

function Calendar({ calendar, onChange }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    // Read once after Google sends us back, then tidy the address.
    const value = new URLSearchParams(window.location.search).get("calendar");
    if (!value) return;
    window.history.replaceState(null, "", window.location.pathname);
    queueMicrotask(() => setResult(value));
  }, []);
  return (
    <section aria-labelledby="calendar" className="p-6">
      <h2 id="calendar" className="text-xl">Google Calendar</h2>
      {result === "failed" && <p role="alert" className="mt-2 font-medium text-alert">Google Calendar wasn&rsquo;t connected. Try again.</p>}
      {calendar.connected ? (
        <><p className="mt-1.5"><strong className="text-open">Connected.</strong> Each new session goes into your calendar with its own Meet link.</p>
          <button type="button" className="link mt-3" onClick={() => api("/portal/disconnect", { body: {} }).then(onChange, () => {})}>Disconnect</button></>
      ) : calendar.available ? (
        <><p className="mt-1.5">Connect it once, and each new session goes into your calendar with its own Meet link.</p><a className="btn btn-primary mt-4" href={`${API_BASE}/google/connect`}>Connect Google Calendar</a></>
      ) : (
        <p className="mt-1.5">For now, press &ldquo;Add to Google Calendar&rdquo; on each session. Adding them automatically isn&rsquo;t switched on yet.</p>
      )}
    </section>
  );
}

function Day({ user }) {
  const { data, error, reload } = useApi("/portal");
  const now = useNow();
  const [picked, setPicked] = useState(null);
  useEffect(() => {
    const timer = setInterval(reload, 30_000);
    return () => clearInterval(timer);
  }, [reload]);
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data || !now) return <div className="skeleton h-96" role="status"><span className="sr-only">Loading your day</span></div>;

  const today = dayKey(now);
  const day = picked ?? today;
  const on = (key) => data.items.filter((b) => dayKey(b.startsAt) === key);
  const week = Array.from({ length: 14 }, (_, i) => dayKey(now + i * DAY_MS));
  const noon = (key) => `${key}T06:30:00Z`;
  const list = on(day);
  const next = data.items.find((b) => end(b) > now);
  const left = on(today).filter((b) => end(b) > now).length;
  return (
    <>
      <DeskBand photo="/photos/kappiness-therapy-room.webp" position="50% 62%" title={<>Hello {user.name.split(" ")[0]}, {left === 0 ? "no more sessions today" : left === 1 ? "you have one session to go today" : `you have ${left} sessions to go today`}</>}>
        <p>{next ? `Next is ${next.client.name}, ${relativeDay(next.startsAt, now).replace(/^To/, "to")} at ${formatTime(next.startsAt)}` : "New sessions appear here as soon as the client’s payment is confirmed."}</p>
      </DeskBand>
      <div role="group" aria-label="Day" className="mt-5 flex gap-1 overflow-x-auto rounded-2xl bg-white p-2">
        {week.map((key) => {
          const count = on(key).length;
          return (
            <button key={key} type="button" aria-pressed={key === day} onClick={() => setPicked(key)} className="group relative min-w-[5.5rem] lg:min-w-0 flex-1 rounded-xl px-1 py-3 text-center leading-tight hover:bg-mist aria-pressed:bg-cocoa aria-pressed:text-white">
              <span className="block text-base text-ink-soft group-aria-pressed:text-[#ead8c5]">{key === today ? "Today" : dayPart(key, { weekday: "short" })}</span>
              <span className={`${serif.className} mt-1 block text-2xl`}>{dayPart(key, { day: "numeric" })}<span className="sr-only"> {dayPart(key, { month: "long" })}</span></span>
              <span className={`mt-1 block whitespace-nowrap text-base font-semibold ${count ? "text-amber group-aria-pressed:text-white" : "text-transparent"}`}>{count ? `${count} booked` : <span className="sr-only">None</span>}&nbsp;</span>
            </button>
          );
        })}
      </div>
      <div className="mt-9 grid gap-9 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start lg:gap-8">
        <section aria-labelledby="day">
          <h2 id="day" className={`${serif.className} !font-normal text-2xl text-cocoa`}>{day === today ? "Today" : formatLongDate(noon(day))}</h2>
          {list.length ? <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-white">{list.map((b) => <Session key={b.id} booking={b} now={now} onSaved={reload} />)}</ul> : <div className="mt-4 rounded-2xl bg-white p-7"><p className="text-lg font-semibold">Nothing booked for this day</p><p className="mt-1 text-ink-soft">Sessions appear here once the client’s payment is confirmed.</p></div>}
        </section>
        <div className="divide-y divide-line rounded-2xl bg-white lg:mt-[2.9rem]">
          {!data.calendar.connected && (
            <section aria-labelledby="room" className="p-6">
              <h2 id="room" className="text-xl">Your Google Meet room</h2>
              <p className="mb-3 mt-1.5">{data.profile.room ? "Clients get this link as soon as their payment is confirmed. Let them in one at a time." : "Save one Meet link here, and every client gets it as soon as their payment is confirmed."}</p>
              <MeetRoom room={data.profile.room} onSaved={reload} />
              {!data.profile.room && <p className="mt-3 text-base text-ink-soft"><a className="link" href="https://meet.google.com/landing" target="_blank" rel="noopener noreferrer">Open Google Meet</a>, press New meeting, choose &ldquo;Create a meeting for later&rdquo;, and paste the link.</p>}
            </section>
          )}
          <Calendar calendar={data.calendar} onChange={reload} />
        </div>
      </div>
    </>
  );
}
export default function Portal() {
  return <Gate role="psychologist">{(user) => <Day user={user} />}</Gate>;
}
