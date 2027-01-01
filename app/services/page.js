import Link from "next/link";
import { SERVICES, CONTACT, WHATSAPP_URL } from "@/lib/kappiness";

export const metadata = { title: "Services", description: "Individual, couple and child therapy, psychiatry and more at Kappiness." };

export default function ServicesPage() {
  return (
    <div className="wrap pt-10">
      <h1 className="title max-w-2xl">Support for where you are now</h1>
      <p className="mt-3 max-w-xl text-lg text-ink-soft">You can book individual and couple therapy on this site. For everything else, message us and we&rsquo;ll help you find the right person.</p>
      <ul className="mt-10 grid gap-x-12 md:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((s) => (
          <li key={s.title} className="flex flex-col items-start border-t border-line py-6">
            <h2 className="text-xl">{s.title}</h2>
            <p className="mb-3 mt-1.5 text-ink-soft">{s.text}</p>
            {s.href ? (
              <Link href={s.href} className="link mt-auto">{s.action}</Link>
            ) : (
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="link mt-auto">Ask on WhatsApp<span className="sr-only"> about {s.title}</span></a>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-6 rounded-2xl bg-cocoa-pale p-7 sm:p-10">
        <h2 className="heading">Not sure which one you need?</h2>
        <p className="mb-5 mt-2 max-w-xl">That&rsquo;s okay. Call us, say what&rsquo;s been happening in your own words, and we&rsquo;ll suggest where to start.</p>
        <a href={`tel:${CONTACT.phone}`} className="btn btn-primary">Call {CONTACT.phoneLabel}</a>
      </div>
    </div>
  );
}
