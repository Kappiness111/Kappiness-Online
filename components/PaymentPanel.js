"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Field from "@/components/Field";
import Qr from "@/components/Qr";
import { api } from "@/lib/api";
import { serif } from "@/lib/fonts";

const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;

/** The brown side of the payment page: the amount and the code to scan. */
export function PayCode({ booking }) {
  const { payTo, feeInr, reference } = booking;
  const [copied, setCopied] = useState(false);
  const upi = payTo?.upiId &&
    `upi://pay?pa=${encodeURIComponent(payTo.upiId)}&pn=Kappiness&am=${feeInr.toFixed(2)}&cu=INR&tn=${reference}`;
  return (
    <section aria-labelledby="pay-title" className="on-cocoa relative isolate flex h-full flex-col overflow-hidden bg-[#3a1c07] p-6 text-white sm:p-10">
      <div className="absolute inset-x-0 bottom-0 -z-10 h-3/5 [mask-image:linear-gradient(0deg,#000_35%,transparent)]">
        <Image src="/photos/kappiness-therapy-room.webp" alt="" fill sizes="(min-width: 64rem) 34rem, 100vw" className="object-cover object-[12%_70%] brightness-[.6]" />
      </div>
      <h2 id="pay-title" className={`${serif.className} !font-normal text-2xl sm:text-[1.75rem]`}>Pay {rupees(feeInr)} by UPI</h2>
      {upi ? (
        <>
          <p className="mt-2 text-[#ead8c5]">Scan with any UPI app. The amount is already filled in.</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1"><strong className="break-all font-semibold">{payTo.upiId}</strong>
            <button type="button" className="link" onClick={() => navigator.clipboard.writeText(payTo.upiId).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy UPI ID"}</button></p>
        </>
      ) : (
        <p className="mt-2 text-[#ead8c5]">{payTo?.link ? "Open the payment page, scan its QR code, then come back here." : "Test version: the Kappiness UPI ID hasn't been added, so this code takes no money."}</p>
      )}
      <div className="my-auto py-7">
        <div className="mx-auto w-56 rounded-2xl bg-white p-3 lg:w-64">
          <Qr text={upi ?? "The Kappiness UPI ID has not been added yet."} label={upi ? `UPI QR code to pay ${rupees(feeInr)} to Kappiness` : "Placeholder QR code"} className="w-full" />
        </div>
      </div>
      {(upi || payTo?.link) && (
        <div className="flex flex-wrap justify-center gap-3">
          {upi && <a href={upi} className="btn w-full border-white bg-white hover:bg-cocoa-pale sm:hidden">Open my UPI app</a>}
          {payTo?.link && <a href={payTo.link} target="_blank" rel="noopener noreferrer" className={`btn border-white max-sm:w-full ${upi ? "bg-[#3a1c07]/70 text-white hover:bg-[#3a1c07]" : "bg-white hover:bg-cocoa-pale"}`}>Pay on UPILink</a>}
        </div>
      )}
    </section>
  );
}

/** Takes the payment screenshot. It stays in place if the hold ends, so a chosen picture isn't lost. */
export function ProofForm({ booking, onSent }) {
  const expired = booking.status === "expired";
  const [file, setFile] = useState(null);
  const [problem, setProblem] = useState(null);
  const [sending, setSending] = useState(false);
  const form = useRef(null);
  const fields = problem?.fields ?? {};
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  useEffect(() => {
    if (problem?.fields) form.current?.querySelector("[aria-invalid=true]")?.focus();
  }, [problem]);

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    const body = new FormData(event.currentTarget);
    if (body.get("screenshot")?.size > 5 * 1024 * 1024) return setProblem({ fields: { screenshot: "Choose an image under 5 MB." } });
    setSending(true);
    setProblem(null);
    try {
      onSent((await api(`/bookings/${booking.id}/proof`, { body })).booking);
    } catch (error) {
      setProblem(error);
      setSending(false);
    }
  }

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <h2 className={`${serif.className} !font-normal text-2xl text-cocoa`}>{expired ? "Already paid?" : "Then add the screenshot"}</h2>
      <p className="mb-4 mt-1.5 text-ink-soft">{expired ? "Send the screenshot here. If your time is still free, it's yours." : "Use the page your UPI app shows after you pay, with the UPI number visible."}</p>
      {problem && !problem.fields && <p role="alert" className="mb-4 rounded-xl bg-[#fcf1f0] p-4 font-medium text-alert">{problem.message}</p>}
      <Field label="Payment screenshot" error={fields.screenshot}>
        {(p) => (
          <div className="relative">
            {/* The real file input covers the box, so clicking and dropping a picture both work. */}
            <input {...p} name="screenshot" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const picked = e.target.files[0]; setFile(picked ? { name: picked.name, url: URL.createObjectURL(picked) } : null); setProblem(null); }}
              className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" />
            <div className="flex min-h-24 items-center gap-4 rounded-xl bg-mist p-4 outline-offset-2 outline-cocoa ring-1 ring-inset ring-[#b9a48f] peer-hover:bg-cocoa-pale peer-focus-visible:outline-2 peer-aria-invalid:ring-2 peer-aria-invalid:ring-alert">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {file && <img src={file.url} alt="Your screenshot" className="h-20 w-14 shrink-0 rounded-lg border border-line bg-white object-cover object-top" />}
              <span className="min-w-0 flex-1">{file ? <span className="block truncate font-semibold">{file.name}</span> : <span className="text-ink-soft">PNG, JPG or WebP, up to 5 MB</span>}</span>
              <span aria-hidden="true" className="link shrink-0">{file ? "Change" : "Choose picture"}</span>
            </div>
          </div>
        )}
      </Field>
      <button className="btn btn-primary mt-5 max-sm:w-full" disabled={sending}>{sending ? "Sending" : "Send screenshot"}</button>
    </form>
  );
}
