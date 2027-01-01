"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { HOME, logOut, useUser } from "@/lib/session";

const LINKS = [["/psychologists", "Psychologists"], ["/services", "Services"], ["/#how-it-works", "How it works"], ["/about", "About"], ["/contact", "Contact"]];

function Account({ user, onLeave, onClick }) {
  const home = user ? HOME[user.role] : "/login";
  const inside = usePathname() === home;
  if (user && inside) return <button type="button" onClick={onLeave} className="btn btn-quiet min-h-11 px-5 max-sm:px-4">Log out</button>;
  const label = !user ? "Log in" : user.role === "client" ? "My sessions" : "My page";
  return <Link href={home} onClick={onClick} className={`btn btn-primary min-h-11 whitespace-nowrap px-5 max-sm:px-3.5 ${user === undefined ? "invisible" : ""}`}>{label}</Link>;
}

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const user = useUser();
  const router = useRouter();
  const leave = () => { close(); logOut().then(() => router.push("/"), () => {}); };
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white" onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="wrap flex min-h-18 items-center gap-4 font-medium">
        <Link href="/" onClick={close} className="mr-auto shrink-0">
          <Image src="/logo.png" alt="Kappiness home" width={536} height={234} sizes="106px" preload className="h-[46px] w-auto" />
        </Link>
        <nav aria-label="Main" className="mr-4 flex gap-8 max-lg:hidden">
          {LINKS.map(([href, label]) => <Link key={href} href={href} className="underline-offset-4 hover:underline">{label}</Link>)}
        </nav>
        <Suspense fallback={<span className="min-h-11 min-w-28" />}><Account user={user} onLeave={leave} onClick={close} /></Suspense>
        <button type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label="Menu" onClick={() => setOpen(!open)} className="-mr-2 grid size-11 shrink-0 place-items-center lg:hidden">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
          </svg>
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Menu" className="wrap border-t border-line bg-white pb-4 pt-2 lg:hidden">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} onClick={close} className="block py-3 text-lg font-medium">{label}</Link>
          ))}
          {user && <button type="button" onClick={leave} className="block py-3 text-lg font-medium">Log out</button>}
        </nav>
      )}
    </header>
  );
}
