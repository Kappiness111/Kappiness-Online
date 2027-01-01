"use client";
import Image from "next/image";
import Link from "next/link";
import Availability from "@/components/Availability";
import VoiceIntro from "@/components/VoiceIntro";
import { useApi } from "@/lib/api";
import { serif } from "@/lib/fonts";
import styles from "./Hero.module.css";

function Times() {
  const { data, error, reload } = useApi("/psychologists?sort=soonest");
  const people = data?.items.filter((p) => p.nextSlotAt).slice(0, 3);
  // The full list below explains any loading problem.
  if (error || people?.length === 0) return null;
  return (
    <section aria-labelledby="soonest" className="mt-12 lg:mt-20">
      <h2 id="soonest" className="text-base font-medium tracking-normal text-[#ead8c5]">Next open sessions</h2>
      <ul className="mt-3 grid divide-white/15 rounded-xl bg-[#57300f]/90 backdrop-blur-md max-md:divide-y md:grid-cols-3 md:divide-x">
        {(people ?? [0, 1, 2]).map((p) => typeof p === "number" ? <li key={p} className="p-5"><div className="h-24 animate-pulse rounded bg-white/10" /></li> : (
          <li key={p.slug} className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 leading-snug">
                <Link href={`/psychologists/${p.slug}`} className="font-semibold underline-offset-4 hover:underline">{p.name}</Link>
                <Availability nextSlotAt={p.nextSlotAt} onPassed={reload} className="!flex !font-normal text-base !text-[#ead8c5]" />
              </div>
              <Link href={`/book/${p.slug}?at=${encodeURIComponent(p.nextSlotAt)}`} aria-label={`Book ${p.name}'s next session`} className="btn min-h-10 shrink-0 border-white/40 px-5 text-white hover:border-white hover:bg-white hover:text-cocoa">Book</Link>
            </div>
            <div className={`mt-4 ${styles.voice}`}><VoiceIntro name={p.name} audio={p.introAudio} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Hero() {
  return (
    <section className="on-cocoa relative isolate overflow-hidden bg-[#3a1c07] text-white">
      <div className={`absolute inset-y-0 right-[max(0px,calc(50%-70rem))] -z-10 w-[min(62%,86rem)] max-lg:inset-x-0 max-lg:bottom-auto max-lg:h-[22rem] max-lg:w-full ${styles.room}`}>
        <Image src="/photos/kappiness-books.webp" alt="The reading corner at Kappiness, with books, old radios and a guitar" fill preload sizes="(min-width: 64rem) 62vw, 100vw" className="object-cover object-[70%_50%] brightness-90" />
      </div>
      <div className="wrap pb-10 pt-14 max-lg:pt-60 lg:pt-20">
        <h1 className={`${serif.className} max-w-xl !font-normal text-[clamp(2.250rem,3.9vw,3.500rem)] !leading-[1.1] !tracking-[-0.02em]`}>Talk to someone who knows how to listen</h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-[#ead8c5]">Private video sessions with psychologists who speak Malayalam, English, Tamil and Hindi. Hear their voices first, then book the one you feel comfortable with.</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
          <a href="#find" className="btn border-white bg-white hover:bg-cocoa-pale">Find a psychologist</a>
          <a href="#how-it-works" className="link py-2 text-white">How it works</a>
        </div>
        <Times />
      </div>
    </section>
  );
}
