"use client";
import Link from "next/link";
import { useState } from "react";
import Availability from "@/components/Availability";
import Notice, { LoadError } from "@/components/Notice";
import Monogram from "@/components/Monogram";
import SlotPicker from "@/components/SlotPicker";
import VoiceIntro from "@/components/VoiceIntro";
import { useApi } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { concernLabel, LANGUAGES } from "@/lib/options";
import { formatTime, relativeDay } from "@/lib/time";

export default function Profile({ slug }) {
  const { data, error, reload } = useApi(`/psychologists/${slug}`);
  const person = data?.psychologist;
  const now = useNow();
  const [picked, setPicked] = useState(null);
  const slot = picked && Date.parse(picked) > now ? picked : null;

  if (error?.status === 404)
    return (
      <Notice title="We couldn't find that psychologist">
        <p>The link may be old, or they may no longer take bookings here.</p>
        <Link className="btn btn-primary" href="/psychologists">See all psychologists</Link>
      </Notice>
    );
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!person) return <div className="skeleton h-96" role="status"><span className="sr-only">Loading profile</span></div>;

  return (
    <>
      <Link href="/psychologists" className="link">All psychologists</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_30rem] lg:gap-16 lg:items-start">
        <article className="min-w-0">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-7">
            <Monogram person={person} className="w-28 sm:w-36" />
            <div>
              <h1 className="title">{person.name}</h1>
              <p className="mt-1 text-xl text-ink-soft">{person.title}</p>
              <div className="mt-4"><VoiceIntro name={person.name} audio={person.introAudio} /></div>
              <p className="mt-4 text-[0.9375rem] text-ink-soft">Next session</p>
              <Availability nextSlotAt={person.nextSlotAt} onPassed={reload} />
              {person.nextSlotAt && <p className="mt-4 lg:hidden"><a href="#pick-time" className="btn btn-book">See open times</a></p>}
            </div>
          </div>
          <p className="mt-8 max-w-xl text-2xl font-medium leading-snug tracking-[-0.015em]">{person.intro}</p>
          <p className="mt-4 max-w-2xl">{person.about}</p>
          <dl className="mt-8 grid gap-x-10 gap-y-6 border-t border-line pt-6 sm:grid-cols-2">
            <div><dt className="font-semibold">Works with</dt>{person.concerns.map((c) => <dd key={c}>{concernLabel(c)}</dd>)}</div>
            <div><dt className="font-semibold">Way of working</dt>{person.approach.map((a) => <dd key={a}>{a}</dd>)}</div>
            <div>
              <dt className="font-semibold">Speaks</dt>
              {person.languages.map((id) => {
                const l = LANGUAGES.find((x) => x.id === id);
                return <dd key={id}>{l?.label ?? id}{l && l.native !== l.label && <span className="text-ink-soft"> {l.native}</span>}</dd>;
              })}
            </div>
            <div><dt className="font-semibold">Training</dt><dd>{person.qualification}</dd><dd>{person.experienceYears} years of practice</dd></div>
          </dl>
        </article>

        <section aria-labelledby="pick-time" className="min-w-0 rounded-2xl border border-line bg-white p-5 shadow-[0_12px_40px_-20px_rgb(89_48_11/0.4)] sm:p-7">
          <h2 id="pick-time" className="text-2xl">Pick a time</h2>
          <p className="mb-4 mt-1">Online session, {person.sessionMinutes} minutes, ₹{person.feeInr.toLocaleString("en-IN")}</p>
          <SlotPicker slug={slug} value={slot} onChange={setPicked} />
          {slot ? (
            <Link className="btn btn-primary mt-4 w-full" href={`/book/${slug}?at=${encodeURIComponent(slot)}`}>
              Continue with {relativeDay(slot, now)}, {formatTime(slot)}
            </Link>
          ) : (
            person.nextSlotAt && <button type="button" className="btn btn-primary mt-4 w-full" disabled>Choose a time to continue</button>
          )}
        </section>
      </div>
    </>
  );
}
