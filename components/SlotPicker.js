"use client";
import { useState } from "react";
import { LoadError } from "@/components/Notice";
import { useApi } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { serif } from "@/lib/fonts";
import { dayPart, formatLongDate, formatTime, indiaHour, relativeDay } from "@/lib/time";

const PARTS = [["Night", 0, 5], ["Morning", 5, 12], ["Afternoon", 12, 17], ["Evening", 17, 24]];

export default function SlotPicker({ slug, value, onChange }) {
  const { data, error, reload } = useApi(`/psychologists/${slug}/availability`);
  const now = useNow();
  const [chosenDay, setChosenDay] = useState(null);

  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <div className="skeleton h-72" role="status"><span className="sr-only">Loading times</span></div>;

  const days = data.days.map((day) => {
    const slots = day.slots.filter((s) => Date.parse(s.startsAt) > now);
    return { ...day, slots, free: slots.filter((s) => s.available).length };
  });
  const day = days.find((d) => d.date === chosenDay) ?? days.find((d) => d.free) ?? days[0];
  const noon = (date) => `${date}T06:30:00Z`;

  if (!days.some((d) => d.free))
    return <p className="rounded-xl bg-mist p-5">No open times in the next two weeks. Try another psychologist, or check back later.</p>;

  return (
    <div className="min-w-0">
      <div role="group" aria-label="Date" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-3 pt-1">
        {days.map((d) => { const near = relativeDay(noon(d.date), now); return (
          <button
            key={d.date} type="button" disabled={!d.free} aria-pressed={d === day}
            onClick={() => { setChosenDay(d.date); onChange(null); }}
            className="group relative w-[5.5rem] shrink-0 rounded-xl px-1 py-3 text-center leading-tight enabled:hover:bg-mist disabled:text-ink-soft aria-pressed:bg-cocoa aria-pressed:text-white enabled:aria-pressed:hover:bg-cocoa"
          >
            <span className="block text-base text-ink-soft group-aria-pressed:text-[#ead8c5]">{/^To/.test(near) ? near : dayPart(d.date, { weekday: "short" })}</span>
            <span className={`${serif.className} mt-1 block text-2xl`}>{dayPart(d.date, { day: "numeric" })}<span className="sr-only"> {dayPart(d.date, { month: "long" })}</span></span>
            <span className={`mt-1 block whitespace-nowrap text-base ${d.free ? "font-semibold text-open group-aria-pressed:text-white" : ""}`}>{d.free ? `${d.free} open` : "None open"}</span>
          </button>
        ); })}
      </div>
      <h3 className="mt-3 text-lg">{formatLongDate(noon(day.date))}</h3>
      {PARTS.map(([label, from, to]) => {
        const slots = day.slots.filter((s) => indiaHour(s.startsAt) >= from && indiaHour(s.startsAt) < to);
        if (!slots.length) return null;
        return (
          <div key={label} role="group" aria-label={label} className="mt-3">
            <p className="text-base text-ink-soft">{label}</p>
            <div className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s) => (
                <button
                  key={s.startsAt} type="button" disabled={!s.available} aria-pressed={value === s.startsAt}
                  aria-label={s.available ? undefined : `${formatTime(s.startsAt)}, taken`}
                  onClick={() => onChange(s.startsAt)}
                  className="min-h-11 whitespace-nowrap rounded-xl border border-open text-base font-semibold text-open enabled:hover:bg-open-pale disabled:border-transparent disabled:bg-mist disabled:font-normal disabled:text-ink-soft disabled:line-through aria-pressed:bg-open aria-pressed:text-white enabled:aria-pressed:hover:bg-open"
                >
                  {formatTime(s.startsAt)}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <p className="mt-4 text-base text-ink-soft">Times are in India Standard Time (IST).</p>
    </div>
  );
}
