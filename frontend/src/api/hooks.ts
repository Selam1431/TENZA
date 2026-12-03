import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "./client";

export type Load<T> =
  | { status: "loading"; data?: T; error?: undefined }
  | { status: "ready"; data: T; error?: undefined }
  | { status: "error"; data?: T; error: ApiError };

const asApiError = (e: unknown) => (e instanceof ApiError ? e : new ApiError((e as Error)?.message ?? "Something went wrong", 0));

/**
 * Runs `fn` whenever `key` changes (after `delay` ms) and cancels stale requests,
 * so fast typing or clicking never shows an out-of-date answer. Pass key = null to skip.
 * The previous data is kept while a new request is loading.
 */
export function useApi<T>(fn: (signal: AbortSignal) => Promise<T>, key: string | null, delay = 0): Load<T> & { reload: () => void } {
  const [state, setState] = useState<Load<T>>({ status: "loading" });
  const [nonce, setNonce] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    if (key === null) return;
    const ctrl = new AbortController();
    setState((s) => ({ status: "loading", data: s.data }));
    const t = setTimeout(() => {
      fnRef.current(ctrl.signal).then(
        (data) => { if (!ctrl.signal.aborted) setState({ status: "ready", data }); },
        (e) => { if (!ctrl.signal.aborted) setState((s) => ({ status: "error", data: s.data, error: asApiError(e) })); },
      );
    }, delay);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [key, nonce, delay]);
  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}

export { asApiError };
