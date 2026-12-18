export type DataSource = "live" | "demo" | "unavailable";
export type ResourceStatus = "idle" | "loading" | "success" | "error";

export type ResourceState<T> = {
  status: ResourceStatus;
  source: DataSource;
  data: T | null;
  error: string | null;
  requestId: number;
  updatedAt: string | null;
};

export function idleResource<T>(demoData?: T): ResourceState<T> {
  return {
    status: "idle",
    source: demoData === undefined ? "unavailable" : "demo",
    data: demoData === undefined ? null : demoData,
    error: null,
    requestId: 0,
    updatedAt: null,
  };
}

export function loadingResource<T>(previous: ResourceState<T>, requestId: number): ResourceState<T> {
  return { ...previous, status: "loading", error: null, requestId };
}

export function successResource<T>(data: T, requestId: number): ResourceState<T> {
  return {
    status: "success",
    source: "live",
    data,
    error: null,
    requestId,
    updatedAt: new Date().toISOString(),
  };
}

/** A failed live request never silently substitutes demo data. */
export function errorResource<T>(previous: ResourceState<T>, error: unknown, requestId: number): ResourceState<T> {
  return {
    ...previous,
    status: "error",
    source: previous.data === null ? "unavailable" : previous.source,
    error: error instanceof Error ? error.message : String(error),
    requestId,
  };
}

export function demoResource<T>(data: T): ResourceState<T> {
  return {
    status: "success",
    source: "demo",
    data,
    error: null,
    requestId: 0,
    updatedAt: null,
  };
}

export function isTerminalJobStatus(status: string): status is "succeeded" | "failed" | "cancelled" {
  return status === "succeeded" || status === "failed" || status === "cancelled";
}

export function normalizeJobStatus(status: string): string {
  // Legacy API compatibility only. Keep old labels out of the public UI model.
  if (status === "completed") return "succeeded";
  return status;
}
