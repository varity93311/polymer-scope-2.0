export type JobStatus =
  | "pending"
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export type JobPollerOptions<T> = {
  fetchJob: (jobId: string, signal: AbortSignal) => Promise<T>;
  getStatus: (job: T) => JobStatus;
  onUpdate: (job: T) => void;
  onError?: (jobId: string, error: unknown) => void;
  intervalMs?: number;
  maxIntervalMs?: number;
  backoffFactor?: number;
};

type Entry = {
  timer?: ReturnType<typeof setTimeout>;
  controller?: AbortController;
  running: boolean;
  stopped: boolean;
  delayMs: number;
};

/** Independent, single-flight polling per job ID. */
export class JobPoller<T> {
  private readonly entries = new Map<string, Entry>();
  private readonly intervalMs: number;
  private readonly maxIntervalMs: number;
  private readonly backoffFactor: number;

  constructor(private readonly options: JobPollerOptions<T>) {
    this.intervalMs = options.intervalMs ?? 3_000;
    this.maxIntervalMs = options.maxIntervalMs ?? 30_000;
    this.backoffFactor = options.backoffFactor ?? 2;
  }

  start(jobId: string): void {
    if (!jobId || this.entries.has(jobId)) return;
    const entry: Entry = { running: false, stopped: false, delayMs: this.intervalMs };
    this.entries.set(jobId, entry);
    this.schedule(jobId, entry, 0);
  }

  stop(jobId: string): void {
    const entry = this.entries.get(jobId);
    if (!entry) return;
    entry.stopped = true;
    if (entry.timer) clearTimeout(entry.timer);
    entry.controller?.abort();
    this.entries.delete(jobId);
  }

  stopAll(): void {
    for (const id of [...this.entries.keys()]) this.stop(id);
  }

  isPolling(jobId: string): boolean {
    return this.entries.has(jobId);
  }

  private schedule(jobId: string, entry: Entry, delay: number): void {
    if (entry.stopped || !this.entries.has(jobId)) return;
    entry.timer = setTimeout(() => {
      entry.timer = undefined;
      void this.tick(jobId, entry);
    }, delay);
  }

  private async tick(jobId: string, entry: Entry): Promise<void> {
    if (entry.stopped || entry.running || !this.entries.has(jobId)) return;
    entry.running = true;
    const controller = new AbortController();
    entry.controller = controller;

    try {
      const job = await this.options.fetchJob(jobId, controller.signal);
      if (entry.stopped || controller.signal.aborted || this.entries.get(jobId) !== entry) return;
      this.options.onUpdate(job);

      if (["succeeded", "failed", "cancelled"].includes(this.options.getStatus(job))) {
        this.stop(jobId);
        return;
      }
      entry.delayMs = this.intervalMs;
    } catch (error) {
      if (!entry.stopped && !controller.signal.aborted) {
        entry.delayMs = Math.min(this.maxIntervalMs, Math.max(this.intervalMs, entry.delayMs * this.backoffFactor));
        try { this.options.onError?.(jobId, error); } catch { /* observer isolation */ }
      }
    } finally {
      entry.running = false;
      if (this.entries.get(jobId) === entry && !entry.stopped) {
        this.schedule(jobId, entry, entry.delayMs);
      }
    }
  }
}
