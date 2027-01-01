"use client";
import Link from "next/link";
import DeskBand from "@/components/DeskBand";
import Gate from "@/components/Gate";
import { LoadError } from "@/components/Notice";
import { useApi } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { serif } from "@/lib/fonts";
import { dayKey, dayPart, formatTime, relativeDay } from "@/lib/time";

const STATUS = {
  pending_payment: ["Waiting for payment", "bg-[#fff0d6] text-[#7a4300]"],
  payment_review: ["Checking payment", "bg-[#fff0d6] text-[#7a4300]"],
  confirmed: ["Booked", "bg-open-pale text-open"],
  expired: ["Not booked", "bg-mist text-ink-soft"],
  paid_slot_lost: ["We'll contact you", "bg-[#fcf1f0] text-alert"],
};
const ACTION = { pending_payment: "Finish payment", confirmed: "Receipt and link" };

const heading = `${serif.className} !font-normal text-2xl text-cocoa`;

function Session({ booking, over }) {
  const [label, look] = STATUS[booking.status];
  const finished = over && booking.status === "confirmed";
  const day = dayKey(booking.startsAt);
  return (
    <li className="grid grid-cols-[4rem_1fr] items-center gap-x-5 gap-y-4 p-5 sm:grid-cols-[5rem_1fr_auto] sm:gap-x-7 sm:px-7 sm:py-6">
      <p className={`self-start text-center leading-tight ${over ? "text-ink-soft" : "text-cocoa"}`}>
        <span className="block text-base">{dayPart(day, { weekday: "short" })}</span>
        <span className={`${serif.className} my-0.5 block text-4xl`}>{dayPart(day, { day: "numeric" })}</span>
        <span className="block text-base">{dayPart(day, { month: "short" })}</span>
      </p>
      <div className="min-w-0">
        <h3 className="text-xl">{formatTime(booking.startsAt)}</h3>
        <p>with {booking.psychologist.name}</p>
        <p className={`mt-2 inline-block rounded-full px-3 py-0.5 text-[0.9375rem] font-semibold ${finished ? "bg-mist text-ink-soft" : look}`}>{finished ? "Finished" : label}</p>
      </div>
      <div className="flex flex-wrap gap-2 max-sm:col-span-2 max-sm:[&>*]:flex-auto max-sm:[&>*]:whitespace-nowrap max-sm:[&>*]:px-4">
        {booking.meetUrl && !over && <a className="btn btn-primary" href={booking.meetUrl} target="_blank" rel="noopener noreferrer">Join</a>}
        <Link className={`btn ${booking.status === "pending_payment" ? "btn-primary" : "btn-quiet"}`} href={`/booking/${booking.id}`}>{finished ? "Receipt" : ACTION[booking.status] ?? "View"}</Link>
      </div>
    </li>
  );
}
function Sessions({ user }) {
  const { data, error, reload } = useApi("/bookings");
  const now = useNow();
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data || !now) return <div className="skeleton h-96" role="status"><span className="sr-only">Loading your sessions</span></div>;
  const over = (b) => b.status === "expired" || Date.parse(b.startsAt) + b.durationMinutes * 60_000 < now;
  const coming = data.items.filter((b) => !over(b));
  const before = data.items.filter(over).reverse();
  const next = coming.find((b) => b.status === "confirmed");
  const unpaid = coming.find((b) => b.status === "pending_payment");
  const at = (b) => `${relativeDay(b.startsAt, now).replace(/^To/, "to")} at ${formatTime(b.startsAt)}`;
  return (
    <>
      <DeskBand photo="/photos/kappiness-books.webp" position="50% 55%" title={`Hello, ${user.name.split(" ")[0]}`}>
        <p>{next ? `Your next session is with ${next.psychologist.name}, ${at(next)}.` : unpaid ? `Finish your payment to keep your time with ${unpaid.psychologist.name}, ${at(unpaid)}.` : "Your sessions, receipts and Google Meet links are kept here."}</p>
        <Link className="btn mt-6 border-white bg-white text-cocoa hover:bg-cocoa-pale" href="/psychologists">Book a session</Link>
      </DeskBand>
      <section aria-labelledby="coming" className="mt-9">
        <h2 id="coming" className={heading}>Coming up</h2>
        {coming.length ? <ul className="mt-4 divide-y divide-line rounded-2xl bg-white">{coming.map((b) => <Session key={b.id} booking={b} />)}</ul> : <div className="mt-4 rounded-2xl bg-white p-7"><p className="text-lg font-semibold">Nothing booked yet</p><p className="mt-1 text-ink-soft">Once you book, your session and its Google Meet link will be here.</p></div>}
      </section>
      {before.length > 0 && (
        <section aria-labelledby="before" className="mt-10">
          <h2 id="before" className={heading}>Past sessions</h2>
          <ul className="mt-4 divide-y divide-line rounded-2xl bg-white">{before.map((b) => <Session key={b.id} booking={b} over />)}</ul>
        </section>
      )}
    </>
  );
}
export default function Dashboard() {
  return <Gate role="client">{(user) => <Sessions user={user} />}</Gate>;
}
