"use client";
import { useEffect, useSyncExternalStore } from "react";
import { api } from "./api";

// Who is logged in, shared by the header and every page.
// undefined = not known yet, null = nobody.
let user;
let loading;
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export function setUser(next) {
  user = next;
  listeners.forEach((listener) => listener());
}
export function useUser() {
  useEffect(() => {
    if (user !== undefined) return;
    loading ??= api("/me").then((r) => setUser(r.user), () => setUser(null)).finally(() => { loading = undefined; });
  }, []);
  return useSyncExternalStore(subscribe, () => user, () => undefined);
}
export async function logOut() {
  await api("/auth/logout", { body: {} });
  setUser(null);
}

export const HOME = { client: "/dashboard", psychologist: "/portal", team: "/team" };
/** Where to go after login. Only paths on this site are followed. */
export function afterLogin(who, next) {
  const local = typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : null;
  return who.role === "client" && local ? local : HOME[who.role];
}
