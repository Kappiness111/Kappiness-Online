"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Booked from "@/components/Booked";
import Notice, { LoadError } from "@/components/Notice";
import { PayCode, ProofForm } from "@/components/PaymentPanel";
import { api, useApi } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { serif } from "@/lib/fonts";
import { WHATSAPP_URL } from "@/lib/kappiness";
import { formatCountdown, formatLongDate, formatTime } from "@/lib/time";

const HEADINGS = {
  pending_payment: "Pay to keep your time",
  payment_review: "We're checking your payment",
  expired: "Your hold on this time ended",
  paid_slot_lost: "We have your payment, but this time was taken",
};

export default function BookingStatus({ id }) {
  const { data, error, reload } = useApi(`/bookings/${id}`);
  const [updated, setUpdated] = useState(null);
  const now = useNow();
  const booking = updated ?? data?.booking;
  const status = booking?.status;

  const left = status === "pending_payment" && now ? Date.parse(booking.holdExpiresAt) - now : null;
  // Ask the server again whenever only it knows what happens next.
  const every = left !== null && left <= 0 ? 5000 : status === "payment_review" ? 2000 : status === "confirmed" && !booking.meetUrl ? 15000 : null;
  useEffect(() => {
    if (!every) return;
    const check = () => api(`/bookings/${id}`).then((r) => setUpdated(r.booking), () => {});
    const timer = setInterval(check, every);
    return () => clearInterval(timer);
  }, [every, id]);

  if (error?.status === 404)
    return (
      <Notice title="We couldn't find that booking">
        <p>It may belong to a different account.</p>
        <Link className="btn btn-primary" href="/dashboard">See your sessions</Link>
      </Notice>
    );
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!booking) return <div className="skeleton h-96" role="status"><span className="sr-only">Loading your booking</span></div>;

  const { psychologist: person } = booking;
  const time = formatTime(booking.startsAt);
  const sent = (next) => { setUpdated(next); window.scrollTo({ top: 0 }); };

  if (status === "confirmed") return <Booked booking={booking} now={now} />;

  const paying = status === "pending_payment";
  const facts = [
    ["Date", formatLongDate(booking.startsAt)],
    ["Time", time, "India time"],
    ["Session", `${booking.durationMinutes} minutes`, "Online"],
  ];
  // The same panel as the receipt page, so paying turns into the receipt without the page jumping.
  return (
    <div className="grid overflow-hidden rounded-2xl bg-white lg:grid-cols-[0.72fr_1fr] lg:grid-rows-[auto_1fr]">
      <div className="p-6 pb-7 sm:p-10 sm:pb-8 lg:col-start-2 lg:px-14 lg:pb-0 lg:pt-12">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
          <h1 className={`${serif.className} max-w-md !font-normal text-[clamp(1.875rem,2.9vw,2.625rem)] !leading-[1.15] text-cocoa`} aria-live="polite">{HEADINGS[status]}</h1>
          {paying && <p className="leading-tight text-ink-soft">Held for you for<strong role="timer" aria-live="off" className="block min-h-9 text-3xl font-semibold tabular-nums tracking-[-0.02em] text-amber">{left === null ? "" : formatCountdown(left)}</strong></p>}
        </div>
        <p className="mt-2 text-ink-soft">{person.name}, {person.title.toLowerCase()}</p>
        {booking.rejection && (paying || status === "expired") && (
          <div role="alert" className="mt-6 rounded-xl bg-[#fcf1f0] p-5"><h2 className="text-lg text-alert">We couldn&rsquo;t match your payment</h2><p className="mt-1 font-medium">{booking.rejection}</p><p className="mt-1">Send a clear screenshot of the payment. Please don&rsquo;t pay twice for the same session.</p></div>
        )}
        <dl className="mt-7 grid gap-x-8 gap-y-5 max-sm:grid-cols-2 sm:grid-cols-[1.5fr_1fr_1fr]">
          {facts.map(([term, detail, extra]) => (
            <div key={term} className="max-sm:first:col-span-2"><dt className="text-base text-ink-soft">{term}</dt><dd className="mt-0.5 text-lg font-semibold leading-snug">{detail}{extra && <span className="block text-base font-normal text-ink-soft">{extra}</span>}</dd></div>
          ))}
        </dl>
      </div>

      <div className={`lg:col-start-1 lg:row-span-2 lg:row-start-1 ${paying ? "" : "relative min-h-48 max-lg:order-first sm:min-h-64"}`}>
        {paying ? <PayCode booking={booking} /> : <Image src="/photos/kappiness-therapy-room.webp" alt="A counselling room at Kappiness" fill sizes="(min-width: 64rem) 34rem, 100vw" className="object-cover object-[12%_60%]" />}
      </div>

      <div className="p-6 sm:p-10 lg:col-start-2 lg:px-14 lg:pb-12 lg:pt-8">
        <div className="lg:border-t lg:border-line lg:pt-7">
          {status === "expired" && (
            <div className="mb-8"><p>We didn&rsquo;t get your screenshot in time, so {time} is open to others again.</p><Link className="btn btn-primary mt-4" href={`/book/${person.slug}`}>Pick a new time</Link></div>
          )}
          {/* One form for both, so nothing chosen is lost if the hold ends midway. */}
          {(paying || status === "expired") && <ProofForm key="proof" booking={booking} onSent={sent} />}
          {status === "payment_review" && (
            <>
              <h2 className={`${serif.className} !font-normal text-2xl text-cocoa`}>We have your screenshot</h2>
              <p className="mt-2 max-w-lg">Someone at Kappiness is matching your ₹{booking.feeInr.toLocaleString("en-IN")} with our account. Your time stays held. Your receipt and Google Meet link will appear here by themselves.</p>
              <p className="mt-4"><Link className="link" href="/dashboard">You can close this and come back from your sessions</Link></p>
            </>
          )}
          {status === "paid_slot_lost" && (
            <>
              <h2 className={`${serif.className} !font-normal text-2xl text-cocoa`}>Please don&rsquo;t pay again</h2>
              <p className="mt-2 max-w-lg">Your payment is recorded, but {time} could not be kept. The Kappiness team will contact you to move the session or return the money.</p>
              <a className="btn btn-primary mt-5" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
