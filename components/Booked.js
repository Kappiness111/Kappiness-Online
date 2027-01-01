"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Receipt from "@/components/Receipt";
import { calendarUrl } from "@/lib/calendar";
import { serif } from "@/lib/fonts";
import { formatFullDate, formatLongDate, formatTime, relativeDay } from "@/lib/time";

/** A confirmed booking: who and when beside a photo, then the link, then the receipt. */
export default function Booked({ booking, now }) {
  const { psychologist: person, meetUrl } = booking;
  const [copied, setCopied] = useState(false);
  const first = person.name.split(" ")[0];
  const over = now > Date.parse(booking.startsAt) + booking.durationMinutes * 60_000;
  const near = now ? relativeDay(booking.startsAt, now) : "";
  const date = formatLongDate(booking.startsAt);
  const facts = [
    [/^To/.test(near) ? near : "Date", date],
    ["Time", formatTime(booking.startsAt), "India time"],
    ["Session", `${booking.durationMinutes} minutes`, "Online"],
  ];
  return (
    <>
      <div className="no-print overflow-hidden rounded-2xl bg-white lg:grid lg:grid-cols-[0.72fr_1fr]">
        <div className="relative min-h-48 sm:min-h-64">
          <Image src="/photos/kappiness-therapy-room.webp" alt="A counselling room at Kappiness" fill preload sizes="(min-width: 64rem) 34rem, 100vw" className="object-cover object-[12%_60%]" />
        </div>

        <div className="p-6 sm:p-10 lg:px-14 lg:py-12">
          <h1 className={`${serif.className} max-w-md !font-normal text-[clamp(1.875rem,2.9vw,2.625rem)] !leading-[1.15] text-cocoa`} aria-live="polite">{over ? `Your session with ${first} has finished` : `Your session with ${first} is booked`}</h1>
          <p className="mt-2 text-ink-soft">{person.name}, {person.title.toLowerCase()}</p>

          <dl className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-[1.5fr_1fr_1fr]">
            {facts.map(([term, detail, extra]) => (
              <div key={term}><dt className="text-base text-ink-soft">{term}</dt><dd className="mt-0.5 text-lg font-semibold leading-snug">{detail}{extra && <span className="block text-base font-normal text-ink-soft">{extra}</span>}</dd></div>
            ))}
          </dl>

          <div className="mt-8">
            {over ? <Link href={`/book/${person.slug}`} className="btn btn-primary max-sm:w-full">Book {first} again</Link> : (
              <>
                {meetUrl ? (
                  <p className="mb-4 flex flex-wrap items-baseline gap-x-4"><span className="break-all">{meetUrl.replace("https://", "")}</span><button type="button" className="link" onClick={() => navigator.clipboard.writeText(meetUrl).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy link"}</button></p>
                ) : <p className="mb-4 max-w-md"><strong className="font-semibold">Your Meet link is on its way.</strong> It will appear here, and we&rsquo;ll WhatsApp it to you.</p>}
                <div className="flex flex-wrap gap-3">
                  {meetUrl && <a href={meetUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary max-sm:w-full">Join on Google Meet</a>}
                  <a className="btn btn-quiet max-sm:w-full" target="_blank" rel="noopener noreferrer" href={calendarUrl({ title: "Kappiness session", startsAt: booking.startsAt, minutes: booking.durationMinutes, details: `With ${person.name}`, link: meetUrl })}>Add to my calendar</a>
                </div>
              </>
            )}
          </div>

          <article aria-label="Receipt" className="mt-10 border-t border-line pt-7">
            <div className="flex items-baseline justify-between gap-6">
              <h2 className={`${serif.className} !font-normal text-2xl text-cocoa`}>Receipt</h2>
              <p className="text-2xl font-semibold tracking-[-0.02em] text-cocoa">₹{booking.feeInr.toLocaleString("en-IN")}</p>
            </div>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <p className="text-ink-soft">Paid by {booking.client.name} with UPI<br />{formatFullDate(booking.receipt.at)}</p>
              <button type="button" className="link py-1" onClick={() => window.print()}>Save receipt as PDF</button>
            </div>
          </article>
        </div>
      </div>
      {/* The full receipt, only for the PDF. */}
      <div className="hidden print:block"><Receipt booking={booking} /></div>
    </>
  );
}
