// Temporary: three landing pages to choose from. Delete once one is picked.
import { Anek_Devanagari, Anek_Malayalam, Anek_Tamil } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Directory from "@/components/Directory";
import { HomeHero, TalkHero, VoiceHero } from "@/components/HeroOptions";

const ml = Anek_Malayalam({ subsets: ["malayalam", "latin"], variable: "--font-ml", preload: false });
const ta = Anek_Tamil({ subsets: ["tamil"], variable: "--font-ta", preload: false });
const hi = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-hi", preload: false });
const HEROES = { 1: VoiceHero, 2: TalkHero, 3: HomeHero };

export const metadata = { title: "Options", robots: { index: false } };
export const generateStaticParams = () => Object.keys(HEROES).map((n) => ({ n }));

async function Content({ params }) {
  const { n } = await params;
  const Hero = HEROES[n];
  if (!Hero) notFound();
  return (
    <>
    <div className={`${ml.variable} ${ta.variable} ${hi.variable}`}>
      <Hero />
      <section id="find" className="wrap pt-14">
        <h2 className="title">Find a psychologist</h2>
        <Suspense fallback={<div className="skeleton mt-6 h-96" />}><Directory /></Suspense>
      </section>
    </div>
      <nav aria-label="Options" className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 gap-1 whitespace-nowrap rounded-full bg-ink p-1.5 text-white shadow-xl">
        {[1, 2, 3].map((x) => <Link key={x} href={`/options/${x}`} aria-current={String(x) === n ? "page" : undefined} className="rounded-full px-5 py-2 font-semibold aria-[current=page]:bg-white aria-[current=page]:text-ink max-sm:px-3.5">Option {x}</Link>)}
      </nav>
    </>
  );
}

export default function Page({ params }) {
  return <Suspense fallback={<div className="h-[40rem]" />}><Content params={params} /></Suspense>;
}
