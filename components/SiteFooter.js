import Image from "next/image";
import Link from "next/link";
import { CONTACT } from "@/lib/kappiness";

const LINKS = [["/about", "About Kappiness"], ["/services", "Services"], ["/psychologists", "Find a psychologist"], ["/#questions", "Common questions"], ["/contact", "Contact"]];

export default function SiteFooter() {
  const link = "underline-offset-4 hover:underline";
  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="wrap grid gap-10 pb-24 pt-12 sm:grid-cols-2 lg:grid-cols-[auto_auto_1fr_1.3fr] lg:gap-14">
        <Image src="/logo-full.png" alt="Kappiness. Nourishing minds, pouring happiness." width={532} height={234} sizes="170px" className="h-auto w-[170px]" />
        <nav aria-label="Footer" className="flex flex-col items-start gap-1.5">
          {LINKS.map(([href, label]) => <Link key={href} className={link} href={href}>{label}</Link>)}
        </nav>
        <div>
          <h2 className="text-lg">Contact</h2>
          <address className="mt-2 not-italic">
            <a className={`${link} block`} href={`tel:${CONTACT.phone}`}>{CONTACT.phoneLabel}</a>
            <a className={`${link} block`} href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            <a className={`${link} block`} href={CONTACT.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
          </address>
          <Link className={`${link} mt-4 inline-block`} href="/login">Staff and psychologist login</Link>
        </div>
        <div>
          <h2 className="text-lg">If you are in danger right now</h2>
          <p className="mt-2">
            Kappiness is not an emergency service. In India, call <a className="link whitespace-nowrap" href="tel:14416">Tele-MANAS on 14416</a> for
            free mental health support at any hour, or <a className="link" href="tel:112">112</a> for emergencies.
          </p>
        </div>
      </div>
    </footer>
  );
}
