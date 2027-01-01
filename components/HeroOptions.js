"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Availability from "@/components/Availability";
import VoiceIntro from "@/components/VoiceIntro";
import { useApi } from "@/lib/api";
import { languageLabel } from "@/lib/options";

const bookUrl = (p) => `/book/${p.slug}?at=${encodeURIComponent(p.nextSlotAt)}`;
const usePeople = () => {
  const { data, reload } = useApi("/psychologists?sort=soonest");
  return [data?.items.filter((p) => p.nextSlotAt && p.introAudio) ?? [], reload];
};

/* 1. Voices: the introduction itself is the picture. */
export function VoiceHero() {
  const [people, reload] = usePeople();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const player = useRef(null);
  const person = people[index];
  useEffect(() => {
    const element = player.current;
    return () => element?.pause();
  }, []);
  const choose = (i) => {
    setIndex(i);
    setAt(0);
    const element = player.current;
    element.src = people[i].introAudio.url;
    element.play().catch(() => setPlaying(false));
  };
  const toggle = () => {
    const element = player.current;
    if (!element.src) return choose(index);
    if (element.paused) element.play().catch(() => setPlaying(false));
    else element.pause();
  };
  const peaks = person?.introAudio.peaks ?? Array(32).fill(14);
  // Fill in between the measured points so the wave reads as one line of speech.
  const bars = peaks.flatMap((p, i) => [p, (p + (peaks[i + 1] ?? 12)) / 2.3]);
  return (
    <section className="overflow-hidden bg-[#f6bd6f] text-cocoa-deep">
      <div className="wrap pt-12 lg:pt-16">
        <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr] lg:items-end lg:gap-16">
          <h1 className="text-[clamp(2.75rem,6.6vw,5.75rem)] font-semibold leading-[0.98] tracking-[-0.045em]">Hear them before you meet them.</h1>
          <p className="max-w-sm text-xl leading-normal lg:pb-3">Private online sessions with psychologists who speak your language. Start with their voice.</p>
        </div>
      </div>
      <button type="button" onClick={toggle} disabled={!person} aria-label={person ? `${playing ? "Pause" : "Play"} ${person.name}'s introduction` : "Loading"} className="group/wave relative mt-8 flex h-52 w-full items-center gap-[0.35vw] px-[2vw] sm:h-64">
        {bars.map((p, i) => <span key={i} style={{ height: `${Math.max(7, p)}%`, transitionDelay: `${i * 5}ms` }} className={`flex-1 rounded-full transition-[height,background-color] duration-300 ${at > 0 && i / bars.length <= at ? "bg-white" : "bg-cocoa"}`} />)}
        <span className="absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-cocoa shadow-[0_0_0_0.75rem_#f6bd6f] transition-transform group-hover/wave:scale-105">
          <svg viewBox="0 0 16 16" className="size-9" fill="currentColor" aria-hidden="true">{playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 2.8v10.4L13.2 8z" />}</svg>
        </span>
      </button>
      <audio ref={player} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setAt(0)} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime / (e.currentTarget.duration || 1))} />
      <div className="wrap flex min-h-28 flex-wrap items-center justify-between gap-x-10 gap-y-5 pb-10 pt-7">
        {person && <>
          <div><p className="text-3xl font-semibold tracking-[-0.02em]">{person.name}</p><p className="text-lg">{person.title}, {person.languages.map(languageLabel).join(", ")}</p></div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn" onClick={() => choose((index + 1) % people.length)}>Hear someone else</button>
            <Link href={bookUrl(person)} className="btn btn-primary gap-1.5">Book <Availability nextSlotAt={person.nextSlotAt} onPassed={reload} /></Link>
          </div>
        </>}
      </div>
    </section>
  );
}

/* 2. Language: the first word, in the language you think in. */
const WORDS = [
  ["malayalam", "സംസാരിക്കാം", "ml", "var(--font-ml)", "clamp(3rem,11vw,10rem)"],
  ["english", "Let’s talk", "en", "var(--font-ml)", "clamp(4.5rem,15vw,14rem)"],
  ["tamil", "பேசலாம்", "ta", "var(--font-ta)", "clamp(4rem,13vw,12rem)"],
  ["hindi", "बात करते हैं", "hi", "var(--font-hi)", "clamp(3.75rem,13vw,12rem)"],
];
export function TalkHero() {
  const [pick, setPick] = useState(0);
  const [id, word, lang, font, size] = WORDS[pick];
  return (
    <section className="relative isolate overflow-hidden bg-[#fff8ef]">
      <div aria-hidden="true" className="absolute inset-0 -z-10 [background:radial-gradient(50%_70%_at_12%_100%,#f7a95b,transparent),radial-gradient(45%_75%_at_88%_95%,#e98a73,transparent),radial-gradient(55%_60%_at_55%_115%,#8f3f2b,transparent),radial-gradient(40%_50%_at_75%_0%,#ffe3b5,transparent)]" />
      <div className="wrap flex min-h-[40rem] flex-col items-center pb-16 pt-12 text-center lg:pt-16">
        <div role="group" aria-label="Language" className="flex flex-wrap justify-center gap-1 rounded-full bg-white/75 p-1.5">
          {WORDS.map(([key], i) => <button key={key} type="button" aria-pressed={i === pick} onClick={() => setPick(i)} className="min-h-11 rounded-full px-5 font-semibold aria-pressed:bg-cocoa aria-pressed:text-white max-sm:px-3">{languageLabel(key)}</button>)}
        </div>
        <h1 className="flex flex-1 flex-col items-center justify-center">
          <span className="sr-only">Online therapy in Malayalam, English, Tamil and Hindi. </span>
          <span lang={lang} style={{ fontFamily: font, fontSize: size }} className="whitespace-nowrap font-bold leading-[1.25] tracking-[-0.03em] text-cocoa">{word}</span>
        </h1>
        <div className="rounded-3xl bg-white/90 px-7 py-6 sm:px-10">
          <p className="max-w-xl text-xl leading-normal">Private online sessions with a psychologist who speaks {languageLabel(id)}. Pick a time, and meet on Google Meet.</p>
          <Link href={`/psychologists?language=${id}`} className="btn btn-primary mt-5">See {languageLabel(id)} psychologists</Link>
        </div>
      </div>
    </section>
  );
}

/* 3. At home: a real photograph, and the next open session. */
export function HomeHero() {
  const [people, reload] = usePeople();
  const person = people[0];
  return (
    <section className="relative isolate overflow-hidden bg-[#2a1a10] text-white">
      <Image src="/at-home.webp" alt="A man on a sofa at home, looking at his laptop in soft window light" width={2000} height={1333} preload sizes="100vw" className="absolute inset-0 -z-20 size-full object-cover object-[72%_40%]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#2a1509]/90 via-[#2a1509]/45 to-transparent max-lg:bg-linear-to-t max-lg:from-[#2a1509] max-lg:via-[#2a1509]/75 max-lg:to-[#2a1509]/5" />
      <div className="wrap flex min-h-[42rem] flex-col justify-end pb-12 pt-72 lg:pt-28">
        <h1 className="max-w-2xl text-[clamp(2.75rem,5.6vw,5rem)] font-semibold leading-[1] tracking-[-0.04em]">Therapy, from your side of the sofa.</h1>
        <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="max-w-md text-xl leading-normal">Meet a psychologist online, in Malayalam, English, Tamil or Hindi.</p>
            <div className="mt-6 flex flex-wrap gap-3"><a href="#find" className="btn btn-book px-7">Find a psychologist</a><Link href="/#how-it-works" className="btn border-white/60 text-white hover:border-white hover:bg-white/10">How it works</Link></div>
          </div>
          {person && (
            <div className="w-full rounded-2xl bg-white p-5 text-ink lg:w-[22rem]">
              <p className="text-ink-soft">Next open session</p>
              <Availability nextSlotAt={person.nextSlotAt} onPassed={reload} className="text-2xl" />
              <p className="mt-1">{person.name}</p>
              <div className="mt-3"><VoiceIntro name={person.name} audio={person.introAudio} /></div>
              <Link href={bookUrl(person)} className="btn btn-primary mt-4 w-full">Book this time</Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
