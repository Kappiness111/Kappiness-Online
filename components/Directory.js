"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Notice, { LoadError } from "@/components/Notice";
import PsychologistCard, { CardSkeletons } from "@/components/PsychologistCard";
import { useApi } from "@/lib/api";
import { CONCERNS, FEE_LIMITS, LANGUAGES, TYPES } from "@/lib/options";

const FILTERS = ["q", "type", "concern", "language", "maxFee", "sort"];
const EXTRA = ["maxFee", "sort"];
const TABS = [{ id: "", label: "Everyone" }, ...TYPES];

export default function Directory() {
  // Filters live in the URL so a search can be shared or bookmarked.
  const params = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [text, setText] = useState(urlQuery);
  const [sent, setSent] = useState(urlQuery);
  const [seen, setSeen] = useState(urlQuery);
  const [open, setOpen] = useState(false);
  // Follow the URL when something else changed it, never our own typing.
  if (urlQuery !== seen) {
    setSeen(urlQuery);
    if (urlQuery !== sent) {
      setText(urlQuery);
      setSent(urlQuery);
    }
  }
  const timer = useRef(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const update = (changes) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  };
  const search = (value) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setSent(value.trim());
      update({ q: value.trim() });
    }, 300);
  };
  const clear = () => {
    clearTimeout(timer.current);
    setText("");
    setSent("");
    window.history.replaceState(null, "", window.location.pathname);
  };

  const query = new URLSearchParams(FILTERS.flatMap((key) => (params.get(key) ? [[key, params.get(key)]] : [])));
  const { data, error, reload } = useApi(`/psychologists?${query}`);
  const filtered = FILTERS.some((key) => key !== "sort" && params.get(key));
  const extras = EXTRA.filter((key) => params.get(key)).length;
  const select = (key) => ({ className: "field", value: params.get(key) ?? "", onChange: (e) => update({ [key]: e.target.value }) });
  const type = params.get("type") ?? "";

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-[1.8fr_1.2fr_1fr_auto]">
        <label className="relative col-span-2 lg:col-span-1">
          <span className="sr-only">Search by name or therapy</span>
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-soft" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5" /><path d="m13.2 13.2 3.8 3.8" /></svg>
          <input type="search" className="field !pl-12" placeholder="Name or therapy" value={text} onChange={(e) => search(e.target.value)} />
        </label>
        <label><span className="sr-only">Help with</span>
          <select {...select("concern")}><option value="">Any topic</option>{CONCERNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label><span className="sr-only">Language</span>
          <select {...select("language")}><option value="">Any language</option>{LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
        <button type="button" aria-expanded={open} aria-controls="more-filters" onClick={() => setOpen(!open)} className="btn btn-quiet col-span-2 !rounded-[0.625rem] !border-[#978675] bg-white sm:col-span-1 max-lg:sm:col-span-2">Fee and order{extras > 0 && ` (${extras})`}</button>
        {open && (
          <div id="more-filters" className="col-span-full grid gap-3 rounded-xl bg-mist p-4 sm:grid-cols-2">
            <label><span className="mb-1 block font-medium">Session fee</span>
              <select {...select("maxFee")}><option value="">Any fee</option>{FEE_LIMITS.map((fee) => <option key={fee} value={fee}>Up to ₹{fee.toLocaleString("en-IN")}</option>)}</select></label>
            <label><span className="mb-1 block font-medium">Show first</span>
              <select {...select("sort")}><option value="">Free soonest</option><option value="fee">Lowest fee</option><option value="experience">Most experienced</option></select></label>
          </div>
        )}
      </form>
      <fieldset className="mt-6 min-w-0">
        <legend className="sr-only">Type of psychologist</legend>
        <div className="flex gap-7 overflow-x-auto border-b border-line [scrollbar-width:none]">
          {TABS.map((c) => (
            <label key={c.id} className="relative shrink-0 whitespace-nowrap border-b-[3px] border-transparent pb-3 pt-1 font-semibold text-ink-soft hover:text-ink has-checked:border-cocoa has-checked:text-cocoa has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-cocoa">
              <input type="radio" name="type" className="absolute inset-0 opacity-0" checked={type === c.id} onChange={() => update({ type: c.id })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
        <section aria-label="Results" className="mt-6">
          <div className="mb-4 flex min-h-11 items-center justify-between gap-5">
            <p role="status" className="font-semibold">
              {data ? `${data.items.length} ${data.items.length === 1 ? "psychologist" : "psychologists"}` : error ? "" : "Looking for psychologists"}
            </p>
            {filtered && <button type="button" className="link" onClick={clear}>Clear filters</button>}
          </div>
          {error ? (
            <LoadError error={error} onRetry={reload} />
          ) : data?.items.length === 0 ? (
            <Notice title="Nobody matches all of these">
              <p>Try another language or a higher fee, or start again with everyone.</p>
              <button type="button" className="btn btn-quiet" onClick={clear}>Show everyone</button>
            </Notice>
          ) : (
            <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data ? data.items.map((p) => <PsychologistCard key={p.slug} person={p} onSlotPassed={reload} />) : <CardSkeletons />}
            </ul>
          )}
        </section>
    </>
  );
}
