import { useEffect, useRef } from "react";
import { JobPoller, type JobPollerOptions } from "@/lib/job-poller";

type Options<T> = Omit<JobPollerOptions<T>, "onUpdate" | "onError"> & {
  jobIds: string[];
  enabled?: boolean;
  onUpdate: (job: T) => void;
  onError?: (jobId: string, error: unknown) => void;
};

export function useJobPolling<T>({
  jobIds,
  enabled = true,
  fetchJob,
  getStatus,
  onUpdate,
  onError,
  intervalMs,
  maxIntervalMs,
  backoffFactor,
}: Options<T>): void {
  const callbacks = useRef({ fetchJob, getStatus, onUpdate, onError });
  useEffect(() => {
    callbacks.current = { fetchJob, getStatus, onUpdate, onError };
  }, [fetchJob, getStatus, onUpdate, onError]);

  const key = [...new Set(jobIds)].sort().join("\u0000");

  useEffect(() => {
    if (!enabled || !key) return;
    const ids = key.split("\u0000");
    const poller = new JobPoller<T>({
      fetchJob: (id, signal) => callbacks.current.fetchJob(id, signal),
      getStatus: (job) => callbacks.current.getStatus(job),
      onUpdate: (job) => callbacks.current.onUpdate(job),
      onError: (id, error) => callbacks.current.onError?.(id, error),
      intervalMs,
      maxIntervalMs,
      backoffFactor,
    });
    ids.forEach((id) => poller.start(id));
    return () => poller.stopAll();
  }, [enabled, key, intervalMs, maxIntervalMs, backoffFactor]);
}
