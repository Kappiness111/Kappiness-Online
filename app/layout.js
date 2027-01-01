import { Figtree, Noto_Sans_Malayalam } from "next/font/google";
import ContactButtons from "@/components/ContactButtons";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin", "latin-ext"] });
const malayalam = Noto_Sans_Malayalam({ variable: "--font-malayalam", subsets: ["malayalam"], preload: false });

export const metadata = {
  title: { default: "Kappiness: talk to a psychologist online", template: "%s | Kappiness" },
  description:
    "Private video sessions with psychologists who speak Malayalam, English, Tamil and Hindi. Hear their voices, then book a time.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${figtree.variable} ${malayalam.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="btn btn-primary sr-only z-50 focus:not-sr-only focus:absolute focus:left-3 focus:top-3">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter />
        <ContactButtons />
      </body>
    </html>
  );
}
