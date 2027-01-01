import Link from "next/link";
import { Suspense } from "react";
import Directory from "@/components/Directory";
import { CardSkeletons } from "@/components/PsychologistCard";
import Hero from "@/components/Hero";
import { WHATSAPP_URL } from "@/lib/kappiness";

const TOPICS = [
  ["anxiety", "Anxiety and stress", "Your mind won't slow down, or worry keeps you awake."],
  ["low-mood", "Low mood and depression", "Everything feels heavy, even the things you used to enjoy."],
  ["relationships", "Relationships", "The same argument keeps coming back, or you've grown apart."],
  ["grief", "Grief and loss", "You miss someone, and life hasn't felt the same since."],
  ["work-study", "Work and study", "You're burnt out, falling behind, or scared of failing."],
  ["parenting", "Parenting and family", "You love your family, and some days it's still too much."],
];
const STEPS = [
  ["Listen and choose", "Play a few introductions. Pick the person whose voice and way of working feel right to you."],
  ["Pick a time", "Create an account and choose any open time. Tell your psychologist what's on your mind, if you want to."],
  ["Pay by UPI", "Scan the QR code and send us the screenshot. We keep your time while we check it."],
  ["Meet online", "Your receipt and Google Meet link arrive once we've checked the payment. Find a quiet spot and join."],
];
const PRIVACY = [
  ["Your session", "Only you and your psychologist are on the video call."],
  ["Your note", "What you write while booking goes to your psychologist. It isn't shown to the Kappiness team."],
  ["Your details", "The team sees your contact and payment details, only to confirm your booking."],
];
const QUESTIONS = [
  ["What happens in the first session?", "Your psychologist will ask what brought you here and what you'd like to be different. You decide how much to share, and it's fine not to know where to start."],
  ["How do I know who is right for me?", "Listen to the introductions and read how each person works. If you're still unsure, message us on WhatsApp and we'll help you choose."],
  ["Which languages can I speak in?", "Malayalam, English, Tamil or Hindi, depending on the psychologist. Each profile lists the languages they work in."],
  ["How long is a session?", "50 minutes, unless the psychologist's profile says otherwise."],
  ["Do I need to install anything?", "On a computer, Google Meet opens in your browser. On a phone, the free Google Meet app works best."],
  ["Why does someone check my payment?", "UPI doesn't tell our website when money arrives, so a person matches your payment before your session is confirmed."],
  ["I live outside India. What time will my session be?", "Every time on this site is India Standard Time (IST), so check the difference before you book."],
];

export default function Home() {
  return (
    <>
      <Hero />

      <section id="find" className="wrap pt-14">
        <h2 className="title">Who would you like to talk to?</h2>
        <Suspense fallback={<ul className="grid gap-5 pt-52 md:grid-cols-2 xl:grid-cols-3"><CardSkeletons /></ul>}>
          <Directory />
        </Suspense>
      </section>

      <section className="mt-20 bg-white py-16">
        <div className="wrap">
          <h2 className="title">What&rsquo;s been on your mind?</h2>
          <ul className="mt-8 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map(([id, title, text]) => (
              <li key={id} className="border-t border-line">
                <Link href={`/psychologists?concern=${id}`} className="group/topic flex h-full items-center justify-between gap-5 py-5">
                  <span><span className="block text-xl font-semibold underline-offset-4 group-hover/topic:underline">{title}</span><span className="mt-1 block text-ink-soft">{text}</span></span>
                  <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-amber" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path d="m5.500 2.500 5 5.500-5 5.500" /></svg>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="how-it-works" className="wrap py-16">
        <h2 className="title">Your first session, step by step</h2>
        <ol className="mt-9 grid gap-9 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-cocoa text-lg font-semibold text-white">{i + 1}</span>
              <h3 className="mt-4 text-xl">{title}</h3>
              <p className="mt-1.5 max-w-xs text-ink-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-cocoa-pale py-16">
        <div className="wrap grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <h2 className="title">Who sees what you share</h2>
          <dl className="grid gap-7 sm:grid-cols-3 sm:gap-8">
            {PRIVACY.map(([term, text]) => <div key={term}><dt className="text-lg font-semibold">{term}</dt><dd className="mt-1.5">{text}</dd></div>)}
          </dl>
        </div>
      </section>

      <section id="questions" className="wrap grid gap-8 pt-16 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <h2 className="title">Before you book</h2>
          <p className="mt-3 max-w-xs text-ink-soft">Still have a question? <a className="link text-ink" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a></p>
        </div>
        <div className="border-t border-line">
          {QUESTIONS.map(([question, answer]) => (
            <details key={question} className="group border-b border-line">
              <summary className="flex list-none items-center justify-between gap-6 py-5 text-xl font-medium [&::-webkit-details-marker]:hidden">
                {question}
                <svg viewBox="0 0 16 16" className="size-4 shrink-0 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path d="m2.5 5.5 5.5 5 5.5-5" /></svg>
              </summary>
              <p className="max-w-2xl pb-6 text-ink-soft">{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
