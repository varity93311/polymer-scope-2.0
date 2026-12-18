import { z } from "zod";
import type {
  AnalysisRun,
  AnnotationTask,
  Artifact,
  AuditEvent,
  Capabilities,
  Dashboard,
  Dataset,
  Decision,
  DecisionStatus,
  ExperimentRecord,
  PipelineStep,
  PipelineTemplate,
  RegisteredModel,
  RunDetail,
  TrainingJob,
} from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/backend";

const runSchema = z.object({
  id: z.string(),
  name: z.string(),
  model: z.string(),
  dataset: z.string(),
  status: z.enum(["running", "queued", "completed", "failed", "cancelled"]),
  progress: z.number(),
  elapsed: z.string(),
  owner: z.string(),
  config: z.record(z.string(), z.unknown()).default({}),
  created_at: z.string(),
});

const artifactSchema = z.object({
  id: z.string(),
  run_id: z.string(),
  type: z.string(),
  name: z.string(),
  uri: z.string(),
  checksum: z.string().nullable().optional(),
  schema_version: z.string(),
  content: z.record(z.string(), z.unknown()).nullable().optional(),
  created_at: z.string(),
});

const runDetailSchema = runSchema.extend({
  artifacts: z.array(artifactSchema).default([]),
});

const datasetSchema = z.object({
  id: z.string(),
  sample: z.string(),
  material: z.string(),
  condition: z.string(),
  frames: z.number(),
  size: z.string(),
  status: z.enum(["ready", "processing"]),
  checksum: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  updated_at: z.string(),
});

const modelSchema = z.object({
  id: z.string(),
  name: z.string(),
  provider: z.string(),
  version: z.string(),
  status: z.string(),
  repository: z.string(),
  license: z.string(),
  capability: z.string(),
  config: z.record(z.string(), z.unknown()).default({}),
  created_at: z.string(),
});

const experimentSchema = z.object({
  id: z.string(),
  name: z.string(),
  material: z.string(),
  process: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  structure: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  properties: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  source_dataset: z.string().nullable().optional(),
  source_run: z.string().nullable().optional(),
  quality_score: z.number(),
  synthetic: z.boolean(),
  created_at: z.string(),
});

const trainingJobSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(["queued", "running", "completed", "failed"]),
  progress: z.number(),
  elapsed: z.string(),
  features: z.array(z.string()).default([]),
  targets: z.array(z.string()).default([]),
  config: z.record(z.string(), z.unknown()).default({}),
  metrics: z.record(z.string(), z.unknown()).default({}),
  feature_importance: z.record(z.string(), z.number()).default({}),
  model_id: z.string().nullable().optional(),
  bundle_sha256: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

const pipelineSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  description: z.string(),
  provider: z.string(),
  status: z.string(),
  steps: z.array(z.record(z.string(), z.unknown())).default([]),
  checks: z.array(z.string()).default([]),
  created_at: z.string(),
});

const annotationSchema = z.object({
  id: z.string(),
  dataset_id: z.string(),
  name: z.string(),
  status: z.enum(["open", "in_progress", "review", "completed"]),
  assignee: z.string(),
  progress: z.number(),
  instructions: z.string(),
  label_schema: z.array(z.string()).default([]),
  created_at: z.string(),
  updated_at: z.string(),
});

const decisionSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  confidence: z.number(),
  impact: z.string(),
  status: z.enum(["proposed", "accepted", "rejected", "archived"]),
  evidence: z.array(z.string()).default([]),
  experiment: z.record(z.string(), z.unknown()).default({}),
  source_run_ids: z.array(z.string()).default([]),
  created_at: z.string(),
  updated_at: z.string(),
});

const auditSchema = z.object({
  id: z.string(),
  entity_type: z.string(),
  entity_id: z.string(),
  action: z.string(),
  actor: z.string(),
  detail: z.record(z.string(), z.unknown()).default({}),
  created_at: z.string(),
});

const dashboardSchema = z.object({
  datasets: z.number(),
  frames: z.number(),
  runs: z.number(),
  completed_runs: z.number(),
  active_models: z.number(),
  pending_decisions: z.number(),
  artifacts: z.number(),
  annotation_tasks: z.number(),
  traceability_ratio: z.number(),
  latest_runs: z.array(runSchema),
  latest_decisions: z.array(decisionSchema),
  recent_audit: z.array(auditSchema),
});

const capabilitiesSchema = z.object({
  gpu_available: z.boolean(),
  docker_available: z.boolean(),
  python_version: z.string(),
  integrations: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      category: z.string(),
      status: z.enum(["online", "adapter", "offline", "planned"]),
      version: z.string().nullable().optional(),
      repository: z.string(),
    }),
  ),
  execution_providers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      status: z.enum(["available", "unconfigured", "unavailable"]),
      capabilities: z.array(z.string()),
      description: z.string(),
    }),
  ),
});

export type ApiCapabilities = Capabilities;

function toRun(value: z.infer<typeof runSchema>): AnalysisRun {
  return {
    id: value.id,
    name: value.name,
    model: value.model,
    dataset: value.dataset,
    status: value.status,
    progress: value.progress,
    elapsed: value.elapsed,
    owner: value.owner,
    config: value.config,
    createdAt: value.created_at,
  };
}

function toArtifact(value: z.infer<typeof artifactSchema>): Artifact {
  return {
    id: value.id,
    runId: value.run_id,
    type: value.type,
    name: value.name,
    uri: value.uri,
    checksum: value.checksum,
    schemaVersion: value.schema_version,
    content: value.content,
    createdAt: value.created_at,
  };
}

export function toDataset(value: z.infer<typeof datasetSchema>): Dataset {
  return {
    id: value.id,
    sample: value.sample,
    material: value.material,
    condition: value.condition,
    frames: value.frames,
    size: value.size,
    status: value.status,
    checksum: value.checksum,
    notes: value.notes,
    updatedAt: formatTime(value.updated_at),
  };
}

function toModel(value: z.infer<typeof modelSchema>): RegisteredModel {
  return {
    id: value.id,
    name: value.name,
    provider: value.provider,
    version: value.version,
    status: value.status,
    repository: value.repository,
    license: value.license,
    capability: value.capability,
    config: value.config,
    createdAt: value.created_at,
  };
}

function toExperiment(value: z.infer<typeof experimentSchema>): ExperimentRecord {
  return {
    id: value.id,
    name: value.name,
    material: value.material,
    process: value.process,
    structure: value.structure,
    properties: value.properties,
    sourceDataset: value.source_dataset,
    sourceRun: value.source_run,
    qualityScore: value.quality_score,
    synthetic: value.synthetic,
    createdAt: value.created_at,
  };
}

function toTrainingJob(value: z.infer<typeof trainingJobSchema>): TrainingJob {
  return {
    id: value.id,
    name: value.name,
    status: value.status,
    progress: value.progress,
    elapsed: value.elapsed,
    features: value.features,
    targets: value.targets,
    config: value.config,
    metrics: value.metrics,
    featureImportance: value.feature_importance,
    modelId: value.model_id,
    bundleSha256: value.bundle_sha256,
    error: value.error,
    createdAt: value.created_at,
    updatedAt: value.updated_at,
  };
}

function toPipeline(value: z.infer<typeof pipelineSchema>): PipelineTemplate {
  return {
    id: value.id,
    name: value.name,
    version: value.version,
    description: value.description,
    provider: value.provider,
    status: value.status,
    steps: value.steps.map((step, index) => ({
      ...step,
      id: String(step.id ?? `stage-${index + 1}`),
    })) as PipelineStep[],
    checks: value.checks,
    createdAt: value.created_at,
  };
}

function toAnnotation(value: z.infer<typeof annotationSchema>): AnnotationTask {
  return {
    id: value.id,
    datasetId: value.dataset_id,
    name: value.name,
    status: value.status,
    assignee: value.assignee,
    progress: value.progress,
    instructions: value.instructions,
    labelSchema: value.label_schema,
    createdAt: value.created_at,
    updatedAt: value.updated_at,
  };
}

function toDecision(value: z.infer<typeof decisionSchema>): Decision {
  return {
    id: value.id,
    title: value.title,
    description: value.description,
    confidence: value.confidence,
    impact: value.impact,
    status: value.status,
    evidence: value.evidence,
    experiment: value.experiment,
    sourceRunIds: value.source_run_ids,
    createdAt: value.created_at,
    updatedAt: value.updated_at,
  };
}

function toAudit(value: z.infer<typeof auditSchema>): AuditEvent {
  return {
    id: value.id,
    entityType: value.entity_type,
    entityId: value.entity_id,
    action: value.action,
    actor: value.actor,
    detail: value.detail,
    createdAt: value.created_at,
  };
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

async function request(path: string, init?: RequestInit, timeoutMs = 8_000) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    signal: init?.signal ?? AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`API ${response.status}: ${detail.slice(0, 240)}`);
  }

  return response;
}

async function jsonRequest(path: string, method: string, body?: unknown, timeoutMs = 8_000) {
  return request(
    path,
    {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    timeoutMs,
  );
}

export async function checkApiHealth(): Promise<void> {
  const response = await request("/health");
  const body = (await response.json()) as { status?: string };
  if (body.status !== "ok") throw new Error("API health check failed");
}

export async function fetchRuns(): Promise<AnalysisRun[]> {
  const response = await request("/api/v1/runs");
  return z.array(runSchema).parse(await response.json()).map(toRun);
}

export async function fetchRunDetail(runId: string): Promise<RunDetail> {
  const response = await request(`/api/v1/runs/${runId}`);
  const value = runDetailSchema.parse(await response.json());
  return { ...toRun(value), artifacts: value.artifacts.map(toArtifact) };
}

export async function createRun(payload: {
  name: string;
  dataset: string;
  model: string;
  pipelineId?: string;
  config?: Record<string, unknown>;
}): Promise<AnalysisRun> {
  const response = await jsonRequest("/api/v1/runs", "POST", {
    name: payload.name,
    dataset: payload.dataset,
    model: payload.model,
    pipeline_id: payload.pipelineId,
    config: payload.config ?? {},
  });
  return toRun(runSchema.parse(await response.json()));
}

export async function executeRun(runId: string): Promise<AnalysisRun> {
  const response = await jsonRequest(`/api/v1/runs/${runId}/execute`, "POST", undefined, 30_000);
  return toRun(runSchema.parse(await response.json()));
}

export async function retryRun(runId: string): Promise<AnalysisRun> {
  const response = await jsonRequest(`/api/v1/runs/${runId}/retry`, "POST", undefined, 30_000);
  return toRun(runSchema.parse(await response.json()));
}

export async function cancelRun(runId: string): Promise<AnalysisRun> {
  const response = await jsonRequest(`/api/v1/runs/${runId}/cancel`, "POST");
  return toRun(runSchema.parse(await response.json()));
}

export async function fetchDatasets(): Promise<Dataset[]> {
  const response = await request("/api/v1/datasets");
  return z.array(datasetSchema).parse(await response.json()).map(toDataset);
}

export async function uploadDataset(files: File[]): Promise<Dataset> {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));
  formData.append("sample", `IMPORT-${new Date().toISOString().slice(11, 19).replaceAll(":", "")}`);
  formData.append("material", "待分类材料");
  formData.append("condition", "待补充");

  const response = await request(
    "/api/v1/imports",
    {
      method: "POST",
      body: formData,
    },
    120_000,
  );
  return toDataset(datasetSchema.parse(await response.json()));
}

export async function fetchModels(): Promise<RegisteredModel[]> {
  const response = await request("/api/v1/models");
  return z.array(modelSchema).parse(await response.json()).map(toModel);
}

export async function createModel(payload: {
  name: string;
  provider: string;
  version: string;
  repository: string;
  license: string;
  capability: string;
}): Promise<RegisteredModel> {
  const response = await jsonRequest("/api/v1/models", "POST", payload);
  return toModel(modelSchema.parse(await response.json()));
}

export async function updateModelPromotion(
  modelId: string,
  status: "candidate" | "production" | "archived",
  note = "",
): Promise<RegisteredModel> {
  const response = await jsonRequest(`/api/v1/models/${modelId}/promotion`, "PATCH", {
    status,
    note,
  });
  return toModel(modelSchema.parse(await response.json()));
}

export async function fetchExperiments(): Promise<ExperimentRecord[]> {
  const response = await request("/api/v1/experiments");
  return z.array(experimentSchema).parse(await response.json()).map(toExperiment);
}

export async function fetchTrainingJobs(): Promise<TrainingJob[]> {
  const response = await request("/api/v1/training-jobs");
  return z.array(trainingJobSchema).parse(await response.json()).map(toTrainingJob);
}

export async function createTrainingJob(payload: {
  name: string;
  features: string[];
  targets: string[];
  config: Record<string, unknown>;
}): Promise<TrainingJob> {
  const response = await jsonRequest("/api/v1/training-jobs", "POST", payload);
  return toTrainingJob(trainingJobSchema.parse(await response.json()));
}

export async function executeTrainingJob(jobId: string): Promise<TrainingJob> {
  const response = await jsonRequest(
    `/api/v1/training-jobs/${jobId}/execute`,
    "POST",
    undefined,
    30_000,
  );
  return toTrainingJob(trainingJobSchema.parse(await response.json()));
}

export async function predictWithModel(
  modelId: string,
  features: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const response = await jsonRequest(`/api/v1/models/${modelId}/predict`, "POST", {
    features,
  });
  const body = (await response.json()) as { result?: Record<string, unknown> };
  if (!body.result) throw new Error("Prediction response did not include a result");
  return body.result;
}

export async function fetchPipelines(): Promise<PipelineTemplate[]> {
  const response = await request("/api/v1/pipelines");
  return z.array(pipelineSchema).parse(await response.json()).map(toPipeline);
}

export async function createPipeline(payload: {
  name: string;
  version: string;
  description: string;
  provider: string;
}): Promise<PipelineTemplate> {
  const response = await jsonRequest("/api/v1/pipelines", "POST", {
    ...payload,
    steps: [
      { id: "ingest", name: "Data validation", provider: "PolymerScope" },
      { id: "execute", name: "Provider execution", provider: payload.provider },
      { id: "quantify", name: "Artifact and metrics", provider: "PolymerScope" },
    ],
    checks: ["input-integrity", "artifact-checksum", "schema-valid"],
  });
  return toPipeline(pipelineSchema.parse(await response.json()));
}

export async function fetchAnnotationTasks(): Promise<AnnotationTask[]> {
  const response = await request("/api/v1/annotation-tasks");
  return z.array(annotationSchema).parse(await response.json()).map(toAnnotation);
}

export async function createAnnotationTask(payload: {
  datasetId: string;
  name: string;
  assignee: string;
  instructions: string;
}): Promise<AnnotationTask> {
  const response = await jsonRequest("/api/v1/annotation-tasks", "POST", {
    dataset_id: payload.datasetId,
    name: payload.name,
    assignee: payload.assignee,
    instructions: payload.instructions,
  });
  return toAnnotation(annotationSchema.parse(await response.json()));
}

export async function updateAnnotationTask(
  taskId: string,
  payload: { status?: AnnotationTask["status"]; progress?: number; assignee?: string },
): Promise<AnnotationTask> {
  const response = await jsonRequest(`/api/v1/annotation-tasks/${taskId}`, "PATCH", payload);
  return toAnnotation(annotationSchema.parse(await response.json()));
}

export async function fetchDecisions(): Promise<Decision[]> {
  const response = await request("/api/v1/decisions");
  return z.array(decisionSchema).parse(await response.json()).map(toDecision);
}

export async function updateDecision(
  decisionId: string,
  status: DecisionStatus,
  note = "",
): Promise<Decision> {
  const response = await jsonRequest(`/api/v1/decisions/${decisionId}`, "PATCH", { status, note });
  return toDecision(decisionSchema.parse(await response.json()));
}

export async function fetchAuditEvents(): Promise<AuditEvent[]> {
  const response = await request("/api/v1/audit-events?limit=100");
  return z.array(auditSchema).parse(await response.json()).map(toAudit);
}

export async function fetchDashboard(): Promise<Dashboard> {
  const response = await request("/api/v1/dashboard");
  const value = dashboardSchema.parse(await response.json());
  return {
    datasets: value.datasets,
    frames: value.frames,
    runs: value.runs,
    completedRuns: value.completed_runs,
    activeModels: value.active_models,
    pendingDecisions: value.pending_decisions,
    artifacts: value.artifacts,
    annotationTasks: value.annotation_tasks,
    traceabilityRatio: value.traceability_ratio,
    latestRuns: value.latest_runs.map(toRun),
    latestDecisions: value.latest_decisions.map(toDecision),
    recentAudit: value.recent_audit.map(toAudit),
  };
}

export async function fetchCapabilities(): Promise<Capabilities> {
  const response = await request("/api/v1/capabilities");
  const value = capabilitiesSchema.parse(await response.json());
  return {
    gpuAvailable: value.gpu_available,
    dockerAvailable: value.docker_available,
    pythonVersion: value.python_version,
    executionProviders: value.execution_providers,
    integrations: value.integrations,
  };
}
