import { expect, test } from "@playwright/test";
import { errorResource, idleResource, normalizeJobStatus, successResource } from "../src/lib/resource-state";
import { readApiData } from "../src/lib/api-envelope";
import { JobPoller } from "../src/lib/job-poller";

test("FE-002: demo and live data sources remain distinguishable", () => {
  const demo = idleResource([{ id: "demo" }]);
  const live = successResource([{ id: "real" }], 1);
  expect(demo.source).toBe("demo");
  expect(live.source).toBe("live");
  expect(errorResource(live, new Error("network"), 2).source).toBe("live");
  expect(errorResource(idleResource(), new Error("network"), 2).source).toBe("unavailable");
});

test("FE-003: resource state transitions and stale request identity", () => {
  const idle = idleResource<string[]>();
  expect(idle.status).toBe("idle");
  expect(successResource(["ok"], 4)).toMatchObject({ status: "success", requestId: 4 });
  expect(errorResource(idle, "offline", 5)).toMatchObject({ status: "error", source: "unavailable", requestId: 5 });
});

test("FE-003: API envelope adapter unwraps { data } and preserves legacy raw payloads", async () => {
  const enveloped = new Response(JSON.stringify({ data: [1] }), { status: 200 });
  const legacy = new Response(JSON.stringify([2]), { status: 200 });
  await expect(readApiData<number[]>(enveloped)).resolves.toEqual([1]);
  await expect(readApiData<number[]>(legacy)).resolves.toEqual([2]);
});

test("FE-004: each job is polled independently and terminal jobs stop", async () => {
  const updates: string[] = [];
  let resolveA!: (value: { id: string; status: string }) => void;
  const poller = new JobPoller<{ id: string; status: string }>({
    intervalMs: 10,
    fetchJob: async (id) => {
      if (id === "A") return await new Promise((resolve) => { resolveA = resolve; });
      return { id, status: "succeeded" };
    },
    getStatus: (job) => job.status as "running" | "succeeded",
    onUpdate: (job) => updates.push(`${job.id}:${job.status}`),
  });
  poller.start("A");
  poller.start("B");
  await new Promise((resolve) => setTimeout(resolve, 30));
  expect(updates).toContain("B:succeeded");
  expect(poller.isPolling("B")).toBe(false);
  expect(poller.isPolling("A")).toBe(true);
  resolveA({ id: "A", status: "cancelled" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(poller.isPolling("A")).toBe(false);
  poller.stopAll();
});

test("FE-004: same job cannot overlap and stop aborts/cleans it", async () => {
  let calls = 0;
  let resolve!: (value: { id: string; status: string }) => void;
  const poller = new JobPoller<{ id: string; status: string }>({
    intervalMs: 5,
    fetchJob: async () => {
      calls += 1;
      return await new Promise((done) => { resolve = done; });
    },
    getStatus: () => "running",
    onUpdate: () => undefined,
  });
  poller.start("job-1");
  await new Promise((done) => setTimeout(done, 20));
  expect(calls).toBe(1);
  poller.stop("job-1");
  resolve({ id: "job-1", status: "running" });
  await new Promise((done) => setTimeout(done, 20));
  expect(calls).toBe(1);
  expect(poller.isPolling("job-1")).toBe(false);
});

test("FE-004: legacy completed maps to succeeded terminal status", () => {
  expect(normalizeJobStatus("completed")).toBe("succeeded");
});
