"use client";
import { useEffect, useRef } from "react";
import { useNow } from "@/lib/clock";
import { describeAvailability } from "@/lib/time";

/** Live label for the server's next slot. When it passes, asks for a new one. */
export default function Availability({ nextSlotAt, onPassed, className = "" }) {
  const now = useNow();
  const status = now ? describeAvailability(nextSlotAt, now) : null;
  const reported = useRef(null);
  useEffect(() => {
    if (status?.state !== "passed" || reported.current === nextSlotAt) return;
    reported.current = nextSlotAt;
    onPassed?.();
  }, [status?.state, nextSlotAt, onPassed]);

  return (
    <span className={`inline-flex min-h-[1.6em] items-center gap-2 font-semibold ${status?.soon ? "text-open" : ""} ${className}`}>
      {status?.soon && <span className="size-2 shrink-0 rounded-full bg-open" />}
      {status?.text}
    </span>
  );
}
