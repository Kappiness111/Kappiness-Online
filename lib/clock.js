"use client";
import { useSyncExternalStore } from "react";

// One ticking clock for the page, corrected to server time so that a wrong
// device clock cannot change what looks available.
let offset = 0;
let timer;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

export function syncClock(serverTime) {
  const parsed = Date.parse(serverTime);
  if (!Number.isNaN(parsed)) offset = parsed - Date.now();
}

function subscribe(listener) {
  listeners.add(listener);
  timer ??= setInterval(notify, 1000);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
const read = () => Math.floor((Date.now() + offset) / 1000) * 1000;

/** Server-corrected epoch ms, updated each second. 0 before hydration. */
export const useNow = () => useSyncExternalStore(subscribe, read, () => 0);
