import { useCallback, useEffect, useRef, useState } from "react";
import {
  errorResource,
  idleResource,
  loadingResource,
  successResource,
  type ResourceState,
} from "@/lib/resource-state";

type Fetcher<T> = (signal: AbortSignal) => Promise<T>;

export function useResource<T>(fetcher: Fetcher<T>, options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const [state, setState] = useState<ResourceState<T>>(() => idleResource<T>());
  const requestIdRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(false);
  const fetcherRef = useRef(fetcher);

  useEffect(() => { fetcherRef.current = fetcher; }, [fetcher]);

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState((previous) => loadingResource(previous, requestId));

    try {
      const data = await fetcherRef.current(controller.signal);
      if (!mountedRef.current || controller.signal.aborted || requestId !== requestIdRef.current) return;
      setState(successResource(data, requestId));
      return data;
    } catch (error) {
      if (!mountedRef.current || controller.signal.aborted || requestId !== requestIdRef.current) return;
      setState((previous) => errorResource(previous, error, requestId));
      throw error;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (enabled) void reload().catch(() => undefined);
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, [enabled, reload]);

  return { ...state, reload };
}
