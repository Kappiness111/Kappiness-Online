"use client";
import { useEffect, useState } from "react";
import DeskBand from "@/components/DeskBand";
import Field from "@/components/Field";
import Gate from "@/components/Gate";
import MeetRoom from "@/components/MeetRoom";
import { LoadError } from "@/components/Notice";
import { api, useApi } from "@/lib/api";
import { API_BASE } from "@/lib/config";
import { serif } from "@/lib/fonts";
import { formatShortDate, formatTime } from "@/lib/time";

const KINDS = { confirmed: "Booking confirmed", link: "Google Meet link", hour: "Reminder: starts in an hour", now: "Reminder: starting now" };
const heading = `${serif.className} !font-normal text-2xl text-cocoa`;
const when = (b) => `${formatShortDate(b.startsAt)}, ${formatTime(b.startsAt)}`;

function Payment({ booking: b, onDone }) {
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function act(path, body = {}) {
    setBusy(true);
    setError(null);
    try {
      await api(`/team/${b.id}/${path}`, { body });
      onDone();
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
      if (problem.code === "already_done") onDone();
    }
  }
  const src = `${API_BASE}/proofs/${b.id}`;
  return (
    <li className="grid gap-7 p-5 sm:grid-cols-[11rem_1fr] sm:p-7">
      <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`Open the screenshot from ${b.client.name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-64 w-44 rounded-xl bg-mist object-contain" />
      </a>
      <div className="min-w-0">
        <p className="text-3xl font-semibold tracking-[-0.02em] text-cocoa">₹{b.feeInr.toLocaleString("en-IN")}</p>
        <dl className="mt-3 grid grid-cols-[6.5rem_1fr] gap-x-4 gap-y-1 [&_dd]:min-w-0 [&_dd]:break-words [&_dd]:font-semibold [&_dt]:text-ink-soft">
          <dt>UPI note</dt><dd>{b.reference}</dd>
          <dt>From</dt><dd>{b.client.name}, <a className="link" href={`https://wa.me/${b.client.phone}`} target="_blank" rel="noopener noreferrer">+{b.client.phone}</a></dd>
          <dt>Session</dt><dd>{b.psychologist.name}, {when(b)}</dd>
        </dl>
        {b.late && <p className="mt-3 font-medium text-alert">This time is no longer open. You can still record the payment, but then you need to agree a new time with the client or return the money.</p>}
        {error && <p role="alert" className="mt-3 font-medium text-alert">{error}</p>}
        {rejecting ? (
          <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); act("reject", { reason: new FormData(e.currentTarget).get("reason") }); }}>
            <Field label="What should the client fix?">{(p) => <input {...p} name="reason" maxLength={300} autoFocus placeholder="We received ₹150, not ₹1,500." />}</Field>
            <div className="flex flex-wrap gap-2"><button className="btn btn-primary" disabled={busy}>Send back</button><button type="button" className="btn btn-quiet" onClick={() => setRejecting(false)}>Keep checking</button></div>
          </form>
        ) : (
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act("approve")}>{busy ? "Confirming" : "Money received"}</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => setRejecting(true)}>Can&rsquo;t find it</button>
          </div>
        )}
      </div>
    </li>
  );
}

function Desk() {
  const { data, error, reload } = useApi("/team");
  useEffect(() => {
    const timer = setInterval(reload, 15_000);
    return () => clearInterval(timer);
  }, [reload]);
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <div className="skeleton h-96" role="status"><span className="sr-only">Loading payments</span></div>;
  const count = data.review.length;
  const waiting = data.rooms.filter((r) => !r.room && !r.automatic).length;
  return (
    <>
      <DeskBand photo="/photos/kappiness-garden-entrance.webp" position="50% 38%" title={count === 0 ? "All payments are checked" : count === 1 ? "One payment to check" : `${count} payments to check`}>
        <p>Received today: <strong className="font-semibold text-white">₹{data.receivedTodayInr.toLocaleString("en-IN")}</strong></p>
      </DeskBand>
      <div className="mt-9 grid gap-9 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="space-y-9">
          {count > 0 && (
            <section aria-labelledby="payments"><h2 id="payments" className={heading}>Payments</h2>
              <p className="mt-1.5 max-w-2xl text-ink-soft">Find the same UPI number in the Kappiness bank account before you press Money received. Never confirm from the screenshot alone, because it can be edited.</p>
              <ul className="mt-4 divide-y divide-line rounded-2xl bg-white">{data.review.map((b) => <Payment key={b.id} booking={b} onDone={reload} />)}</ul>
            </section>
          )}
          {data.stuck.length > 0 && (
            <section aria-labelledby="stuck"><h2 id="stuck" className={heading}>Paid, but needs a new time</h2>
              <ul className="mt-4 divide-y divide-line rounded-2xl bg-white px-6">{data.stuck.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4"><span><strong className="block">{b.client.name}</strong><span className="text-ink-soft">₹{b.feeInr.toLocaleString("en-IN")} paid, UPI note {b.reference}</span></span><a className="link" href={`https://wa.me/${b.client.phone}`} target="_blank" rel="noopener noreferrer">Message on WhatsApp</a></li>
              ))}</ul></section>
          )}
          <section aria-labelledby="sessions"><h2 id="sessions" className={heading}>Confirmed sessions</h2>
            {data.confirmed.length ? <ul className="mt-4 divide-y divide-line rounded-2xl bg-white px-6">{data.confirmed.map((b) => (
              <li key={b.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[11rem_1fr_auto] sm:items-center"><strong>{when(b)}</strong><span>{b.client.name}<span className="block text-ink-soft">with {b.psychologist.name}</span>{!b.meetUrl && <span className="block font-medium text-alert">Waiting for the Meet link</span>}</span><a className="link justify-self-start" href={`${API_BASE}/proofs/${b.id}`} target="_blank" rel="noopener noreferrer">Screenshot</a></li>
            ))}</ul> : <p className="mt-4 rounded-2xl bg-white p-6 text-ink-soft">Sessions appear here after you confirm the payment.</p>}
          </section>
        </div>
        <div className="space-y-9">
          <section aria-labelledby="messages"><h2 id="messages" className={heading}>WhatsApp messages to send</h2>
            {data.messages.length ? (
              <>{!data.whatsappConnected && <p className="mt-1.5 text-ink-soft">Send opens WhatsApp with the message already written.</p>}
                <ul className="mt-4 divide-y divide-line rounded-2xl bg-white px-6">{data.messages.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-3.5">
                    <span className="min-w-0"><strong className="block">{m.name}</strong><span className="text-ink-soft">{KINDS[m.kind]}</span></span>
                    <a className="btn min-h-10 shrink-0 border-[#12743f] bg-[#12743f] px-5 text-white" href={m.url} target="_blank" rel="noopener noreferrer" onClick={() => api(`/team/${m.id}/sent`, { body: {} }).then(reload, () => {})}>Send</a>
                  </li>
                ))}</ul></>
            ) : <p className="mt-4 rounded-2xl bg-white p-6 text-ink-soft">No messages to send right now.</p>}
          </section>
          <section aria-labelledby="rooms"><h2 id="rooms" className={heading}>Google Meet rooms</h2>
            <p className="mt-1.5 text-ink-soft">Clients get their psychologist&rsquo;s room as soon as you press Money received.{waiting > 0 && <strong className="font-medium text-alert"> {waiting === 1 ? "One psychologist has" : `${waiting} psychologists have`} no room yet.</strong>}</p>
            <ul className="mt-4 divide-y divide-line rounded-2xl bg-white px-6">{data.rooms.map((r) => <li key={r.slug} className="py-3.5">{r.automatic ? <><strong>{r.name}</strong><span className="block text-ink-soft">Google Calendar makes a new link for each session</span></> : <MeetRoom room={r.room} slug={r.slug} name={r.name} onSaved={reload} />}</li>)}</ul>
          </section>
        </div>
      </div>
    </>
  );
}
export default function Team() {
  return <Gate role="team">{() => <Desk />}</Gate>;
}
