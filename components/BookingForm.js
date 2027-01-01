"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Field from "@/components/Field";
import Notice, { LoadError } from "@/components/Notice";
import SlotPicker from "@/components/SlotPicker";
import { api, useApi } from "@/lib/api";
import { serif } from "@/lib/fonts";
import { CONCERNS } from "@/lib/options";
import { formatLongDate, formatTime } from "@/lib/time";

const heading = `${serif.className} !font-normal text-2xl text-cocoa`;

export default function BookingForm({ slug, initialTime, user }) {
  const router = useRouter();
  const { data, error: loadError, reload } = useApi(`/psychologists/${slug}`);
  const [startsAt, setStartsAt] = useState(initialTime);
  const [choosing, setChoosing] = useState(!initialTime);
  const [pickerRound, setPickerRound] = useState(0);
  const [problem, setProblem] = useState(null);
  const [sending, setSending] = useState(false);
  const form = useRef(null);
  const fields = problem?.fields ?? {};
  useEffect(() => {
    if (problem?.fields) form.current?.querySelector("[aria-invalid=true]")?.focus();
  }, [problem]);

  if (loadError?.status === 404)
    return <Notice title="We couldn't find that psychologist"><Link className="btn btn-primary" href="/psychologists">See all psychologists</Link></Notice>;
  if (loadError) return <LoadError error={loadError} onRetry={reload} />;
  if (!data) return <div className="skeleton h-96" role="status"><span className="sr-only">Loading</span></div>;
  const person = data.psychologist;

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    if (!startsAt) return setProblem({ code: "no_time", message: "Choose a time for your session first." });
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setSending(true);
    setProblem(null);
    try {
      const { booking } = await api("/bookings", {
        body: {
          psychologistSlug: slug,
          startsAt,
          phone: values.phone,
          concern: values.concern || undefined,
          note: values.note || undefined,
          consent: values.consent === "on",
        },
      });
      router.push(`/booking/${booking.id}`);
    } catch (error) {
      setProblem(error);
      if (error.code === "slot_unavailable") {
        setStartsAt(null);
        setChoosing(true);
        setPickerRound((n) => n + 1);
      }
    } finally {
      setSending(false);
    }
  }

  const facts = [
    ["Date", startsAt ? formatLongDate(startsAt) : "Not chosen yet"],
    ["Time", startsAt ? formatTime(startsAt) : "Not chosen yet", startsAt && "India time"],
    ["Session", `${person.sessionMinutes} minutes`, "Online"],
    ["Fee", `₹${person.feeInr.toLocaleString("en-IN")}`],
  ];
  return (
    <div className="grid overflow-hidden rounded-2xl bg-white lg:grid-cols-[0.72fr_1fr]">
      <section aria-label="Your session" className="on-cocoa relative isolate bg-[#3a1c07] p-6 text-white sm:p-10">
        <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 max-lg:hidden [mask-image:linear-gradient(0deg,#000_40%,transparent)]">
          <Image src="/photos/kappiness-books.webp" alt="" fill sizes="34rem" className="object-cover object-[45%_60%] brightness-75" />
        </div>
        <h1 className={`${serif.className} !font-normal text-[clamp(1.875rem,2.9vw,2.625rem)] !leading-[1.15]`}>Book with {person.name}</h1>
        <p className="mt-2 text-[#ead8c5]">{person.title}. <Link href={`/psychologists/${slug}`} className="link text-white">See full profile</Link></p>
        <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5">
          {facts.map(([term, detail, extra]) => (
            <div key={term}><dt className="text-base text-[#ead8c5]">{term}</dt><dd className="mt-0.5 text-lg font-semibold leading-snug">{detail}{extra && <span className="block text-base font-normal text-[#ead8c5]">{extra}</span>}</dd></div>
          ))}
        </dl>
        {!choosing && <button type="button" className="btn mt-7 border-white/50 text-white hover:border-white hover:bg-white hover:text-cocoa" onClick={() => setChoosing(true)}>Change time</button>}
      </section>

      <form ref={form} onSubmit={submit} noValidate className="min-w-0 space-y-5 p-6 sm:p-10 lg:px-14 lg:py-12">
        {problem && !problem.fields && (
          <div role="alert" className="rounded-xl bg-[#fcf1f0] p-5">
            <h2 className="text-lg text-alert">{problem.code === "slot_unavailable" ? "Choose another time" : "Your booking wasn't made"}</h2>
            <p className="mt-1">{problem.message}{problem.code === "slot_unavailable" && " What you wrote is still here."}</p>
          </div>
        )}
        {choosing && (
          <div className="border-b border-line pb-7">
            <h2 className={`${heading} mb-3`}>Pick a time</h2>
            <SlotPicker key={pickerRound} slug={slug} value={startsAt} onChange={(time) => { setStartsAt(time); setProblem(null); }} />
          </div>
        )}
        <div>
          <h2 className={heading}>Your details</h2>
          <p className="mt-1.5 text-ink-soft">Booking as <strong className="font-semibold text-ink">{user.name}</strong>, <span className="break-all">{user.email}</span></p>
        </div>
        <Field label="WhatsApp number" hint="Your Google Meet link and reminders come here." error={fields.phone}>{(p) => <input {...p} name="phone" type="tel" autoComplete="tel" defaultValue={`+${user.phone}`} />}</Field>
        <Field label="What would you like to talk about? (optional)" error={fields.concern}>
          {(p) => (
            <select {...p} name="concern" defaultValue="">
              <option value="">I&rsquo;d rather say in the session</option>
              {CONCERNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          )}
        </Field>
        <Field label={`Anything ${person.name.split(" ")[0]} should know first? (optional)`} error={fields.note}>
          {(p) => <textarea {...p} name="note" rows={3} maxLength={500} />}
        </Field>
        <div>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="consent" className="mt-1 size-5 shrink-0 accent-cocoa" aria-invalid={fields.consent ? true : undefined} aria-describedby={fields.consent ? "consent-error" : undefined} />
            <span>I agree to share these details with {person.name} for this session, and I understand Kappiness is not an emergency service.</span>
          </label>
          {fields.consent && <p id="consent-error" className="mt-1 font-medium text-alert">{fields.consent}</p>}
        </div>
        <button className="btn btn-primary w-full sm:w-auto" disabled={sending}>{sending ? "Holding your time" : "Continue to payment"}</button>
      </form>
    </div>
  );
}
