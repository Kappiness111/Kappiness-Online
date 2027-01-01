import { CONTACT, WHATSAPP_URL } from "@/lib/kappiness";

export const metadata = { title: "Contact", description: "Call, message or email Kappiness about online sessions." };

export default function ContactPage() {
  return (
    <div className="wrap max-w-3xl pt-12">
      <div>
        <h1 className="title">We&rsquo;re here to help</h1>
        <p className="mt-3 max-w-md text-lg text-ink-soft">Not sure who to choose, or stuck on a payment? Send us a message or give us a call.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Message on WhatsApp</a>
          <a href={`tel:${CONTACT.phone}`} className="btn">Call {CONTACT.phoneLabel}</a>
        </div>
        <dl className="mt-9">
          <div className="border-t border-line py-4"><dt className="font-semibold">Email</dt><dd><a className="link" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></dd></div>
          <div className="border-t border-line py-4">
            <dt className="font-semibold">Address</dt>
            {CONTACT.address.map((line) => <dd key={line}>{line}</dd>)}
            <dd className="mt-2"><a className="link" href={CONTACT.map} target="_blank" rel="noopener noreferrer">Open in Google Maps</a></dd>
          </div>
          <div className="border-y border-line py-4"><dt className="font-semibold">Instagram</dt><dd><a className="link" href={CONTACT.instagram} target="_blank" rel="noopener noreferrer">@kappi_ness</a></dd></div>
        </dl>
      </div>
    </div>
  );
}
