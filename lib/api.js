"use client";
import { useCallback, useEffect, useState } from "react";
import { syncClock } from "./clock";
import { API_BASE } from "./config";

export class ApiError extends Error {
  constructor(code, message, status, fields) {
    super(message);
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

export async function api(path, { body, signal } = {}) {
  let response;
  try {
    response = await fetch(API_BASE + path, {
      method: body ? "POST" : "GET",
      headers: body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : undefined,
      body: body instanceof FormData ? body : body && JSON.stringify(body),
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("network", "We couldn't reach Kappiness. Check your connection and try again.", 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new ApiError(
      data?.error?.code ?? "server",
      data?.error?.message ?? "Something went wrong on our side. Try again in a moment.",
      response.status,
      data?.error?.fields,
    );
  }
  syncClock(data.serverTime);
  return data;
}

/** GET with loading, error and reload. Pass null to wait. */
export function useApi(path) {
  const [state, setState] = useState({ path: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { signal: controller.signal }).then(
      (data) => setState({ path, data }),
      (error) => {
        if (!controller.signal.aborted) setState({ path, error });
      },
    );
    return () => controller.abort();
  }, [path, attempt]);

  const current = state.path === path;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : undefined,
    loading: !current,
    reload: useCallback(() => setAttempt((n) => n + 1), []),
  };
}
