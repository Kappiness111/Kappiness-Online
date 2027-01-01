"use client";
import Link from "next/link";
import Availability from "@/components/Availability";
import Monogram from "@/components/Monogram";
import VoiceIntro from "@/components/VoiceIntro";
import { concernLabel, languageLabel } from "@/lib/options";

export default function PsychologistCard({ person, onSlotPassed }) {
  const { languages } = person;
  const facts = [
    [`${person.experienceYears} years`, "Experience"],
    [languages.length > 1 ? `${languageLabel(languages[0])} +${languages.length - 1}` : languageLabel(languages[0]), "Languages"],
    [`₹${person.feeInr.toLocaleString("en-IN")}`, `${person.sessionMinutes} minutes`],
  ];
  return (
    <li className="group relative flex flex-col rounded-2xl border border-line bg-white p-5 transition-[border-color,box-shadow] hover:border-amber hover:shadow-[0_14px_36px_-18px_rgb(89_48_11/0.45)]">
      <div className="flex items-center gap-4">
        <Monogram person={person} className="w-[5.5rem]" />
        <div className="min-w-0">
          <h3 className="text-xl">
            <Link href={`/psychologists/${person.slug}`} className="after:absolute after:inset-0">{person.name}</Link>
          </h3>
          <p className="mb-2.5 mt-0.5 text-base leading-snug text-ink-soft">{person.title}</p>
          <VoiceIntro name={person.name} audio={person.introAudio} />
        </div>
      </div>
      <div className="chips mt-4">
        {[false, true].map((copy) => (
          <ul key={String(copy)} aria-label={copy ? undefined : "Works with"} aria-hidden={copy || undefined}>
            {person.concerns.map((c) => (
              <li key={c} className="whitespace-nowrap rounded-full border border-line px-3 py-1 text-[0.9375rem] leading-snug">{concernLabel(c)}</li>
            ))}
          </ul>
        ))}
      </div>
      <dl className="mb-5 mt-4 grid grid-cols-[auto_1fr_auto] gap-1.5 sm:gap-2">
        {facts.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end rounded-xl bg-mist px-2.5 py-2.5 leading-snug sm:px-3">
            <dt className="text-[0.9375rem] text-ink-soft">{label}</dt>
            <dd className="whitespace-nowrap text-[0.9375rem] font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex items-center justify-between gap-3">
        <div className="min-w-0 leading-snug">
          <p className="text-[0.9375rem] text-ink-soft">Next session</p>
          <Availability nextSlotAt={person.nextSlotAt} onPassed={onSlotPassed} className="text-[0.9375rem] leading-snug" />
        </div>
        {/* Above the card-wide profile link, so this button goes straight to booking. */}
        {person.nextSlotAt ? (
          <Link href={`/book/${person.slug}?at=${encodeURIComponent(person.nextSlotAt)}`} aria-label={`Book now with ${person.name}`} className="btn btn-book relative z-10 shrink-0 px-6">Book now</Link>
        ) : <span aria-hidden="true" className="btn shrink-0 px-5">View profile</span>}
      </div>
    </li>
  );
}

export function CardSkeletons({ count = 6 }) {
  return Array.from({ length: count }, (_, i) => <li key={i} className="h-[20rem] rounded-2xl border border-line bg-white p-5"><div className="skeleton h-24 w-3/4" /><div className="skeleton mt-5 h-40" /></li>);
}
