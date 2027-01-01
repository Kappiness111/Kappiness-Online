import Image from "next/image";
import { formatFullDate, formatLongDate, formatTime } from "@/lib/time";

export default function Receipt({ booking }) {
  const { receipt, psychologist, client } = booking;
  const rows = [
    ["With", <>{psychologist.name}<span className="block font-normal text-ink-soft">{psychologist.title}</span></>],
    ["When", <>{formatLongDate(booking.startsAt)}<span className="block font-normal text-ink-soft">{formatTime(booking.startsAt)} IST, {booking.durationMinutes} minutes</span></>],
    ["Where", "Online, on Google Meet"],
    ["Paid by", <>{client.name}<span className="block font-normal text-ink-soft">By UPI, {formatFullDate(receipt.at)}</span></>],
  ];
  return (
    <article aria-label="Receipt" className="receipt w-full max-w-[26rem] drop-shadow-[0_18px_30px_rgb(89_48_11/0.22)] print:drop-shadow-none">
      <div className="slip overflow-hidden rounded-t-2xl bg-white pb-8">
        <div className="flex items-center justify-between border-t-8 border-amber px-7 pb-5 pt-6">
          <Image src="/logo.png" alt="Kappiness" width={536} height={234} sizes="110px" loading="eager" className="h-12 w-auto" />
          <h2 className="text-xl">Receipt</h2>
        </div>
        <div className="border-y border-line bg-cocoa-pale px-7 py-6">
          <p className="text-ink-soft">Received with thanks</p>
          <p className="text-5xl font-semibold tracking-[-0.03em] text-cocoa">₹{booking.feeInr.toLocaleString("en-IN")}</p>
        </div>
        <div className="px-7">
          <dl className="mt-1">
            {rows.map(([term, detail]) => (
              <div key={term} className="grid grid-cols-[5rem_1fr] gap-3 border-b border-line py-3 last:border-0"><dt className="text-ink-soft">{term}</dt><dd className="min-w-0 break-words font-semibold">{detail}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </article>
  );
}
