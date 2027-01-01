"use client";
import { useEffect, useRef, useState } from "react";

let playing = null; // only one introduction plays at a time

export default function VoiceIntro({ name, audio }) {
  const player = useRef(null);
  const [active, setActive] = useState(false);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);

  // Stop when the page is left or hidden.
  useEffect(() => {
    const element = player.current;
    return () => element?.pause();
  }, []);

  if (!audio) return null;
  async function toggle() {
    const element = player.current;
    if (!element.paused) return element.pause();
    if (playing !== element) playing?.pause();
    playing = element;
    setFailed(false);
    try {
      await element.play();
    } catch (error) {
      // AbortError only means it was paused before it started.
      if (error.name !== "AbortError") setFailed(true);
    }
  }
  const left = Math.max(0, Math.round(audio.seconds - time));
  const progress = time / audio.seconds;

  return (
    <div className="relative z-10 inline-flex items-center gap-2.5 rounded-full bg-mist py-1 pl-1 pr-3.5">
      <button
        type="button" onClick={toggle}
        aria-label={`${active ? "Pause" : "Play"} ${name}'s introduction, ${audio.seconds} seconds`}
        className="grid size-8.5 shrink-0 place-items-center rounded-full bg-cocoa text-white hover:bg-cocoa-deep"
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
          {active ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 2.8v10.4L13.2 8z" />}
        </svg>
      </button>
      {failed ? (
        <span role="alert" className="text-[0.9375rem]">Couldn&rsquo;t play</span>
      ) : (
        <>
          <span aria-hidden="true" className="flex h-6 items-center gap-[2px]">
            {audio.peaks.map((peak, i) => (
              <span key={i} style={{ height: `${peak}%` }} className={`w-[2px] rounded-full ${i / audio.peaks.length < progress ? "bg-amber" : "bg-[#c9b8a4]"} ${i % 2 ? "max-sm:hidden" : ""}`} />
            ))}
          </span>
          <span aria-hidden="true" className="text-[0.9375rem] tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>
        </>
      )}
      <audio
        ref={player} src={audio.url} preload="none"
        onPlay={() => setActive(true)} onPause={() => setActive(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onEnded={() => { setActive(false); setTime(0); }}
      />
    </div>
  );
}
