export type WorkspaceSection =
  | "overview"
  | "studio"
  | "datasets"
  | "runs"
  | "models"
  | "pipelines"
  | "decisions";

export type RunStatus = "running" | "queued" | "completed" | "failed" | "cancelled";

export type Dataset = {
  id: string;
  sample: string;
  material: string;
  condition: string;
  frames: number;
  size: string;
  status: "ready" | "processing";
  checksum?: string | null;
  notes?: string | null;
  updatedAt: string;
};

export type AnalysisRun = {
  id: string;
  name: string;
  model: string;
  dataset: string;
  status: RunStatus;
  progress: number;
  elapsed: string;
  owner: string;
  config: Record<string, unknown>;
  createdAt?: string;
};

export type Artifact = {
  id: string;
  runId: string;
  type: string;
  name: string;
  uri: string;
  checksum?: string | null;
  schemaVersion: string;
  content?: Record<string, unknown> | null;
  createdAt: string;
};

export type RunDetail = AnalysisRun & {
  artifacts: Artifact[];
};

export type ExperimentRecord = {
  id: string;
  name: string;
  material: string;
  process: Record<string, number | string>;
  structure: Record<string, number | string>;
  properties: Record<string, number | string>;
  sourceDataset?: string | null;
  sourceRun?: string | null;
  qualityScore: number;
  synthetic: boolean;
  createdAt: string;
};

export type TrainingJobStatus = "queued" | "running" | "completed" | "failed";

export type TrainingJob = {
  id: string;
  name: string;
  status: TrainingJobStatus;
  progress: number;
  elapsed: string;
  features: string[];
  targets: string[];
  config: Record<string, unknown>;
  metrics: Record<string, unknown>;
  featureImportance: Record<string, number>;
  modelId?: string | null;
  bundleSha256?: string | null;
  error?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RegisteredModel = {
  id: string;
  name: string;
  provider: string;
  version: string;
  status: string;
  repository: string;
  license: string;
  capability: string;
  config: Record<string, unknown>;
  createdAt: string;
};

export type PipelineStep = {
  id: string;
  name?: string;
  provider?: string;
  [key: string]: unknown;
};

export type PipelineTemplate = {
  id: string;
  name: string;
  version: string;
  description: string;
  provider: string;
  status: string;
  steps: PipelineStep[];
  checks: string[];
  createdAt: string;
};

export type AnnotationTask = {
  id: string;
  datasetId: string;
  name: string;
  status: "open" | "in_progress" | "review" | "completed";
  assignee: string;
  progress: number;
  instructions: string;
  labelSchema: string[];
  createdAt: string;
  updatedAt: string;
};

export type DecisionStatus = "proposed" | "accepted" | "rejected" | "archived";

export type Decision = {
  id: string;
  title: string;
  description: string;
  confidence: number;
  impact: string;
  status: DecisionStatus;
  evidence: string[];
  experiment: Record<string, unknown>;
  sourceRunIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type AuditEvent = {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actor: string;
  detail: Record<string, unknown>;
  createdAt: string;
};

export type Dashboard = {
  datasets: number;
  frames: number;
  runs: number;
  completedRuns: number;
  activeModels: number;
  pendingDecisions: number;
  artifacts: number;
  annotationTasks: number;
  traceabilityRatio: number;
  latestRuns: AnalysisRun[];
  latestDecisions: Decision[];
  recentAudit: AuditEvent[];
};

export type ExecutionProvider = {
  id: string;
  name: string;
  status: "available" | "unconfigured" | "unavailable";
  capabilities: string[];
  description: string;
};

export type Capabilities = {
  gpuAvailable: boolean;
  dockerAvailable: boolean;
  pythonVersion: string;
  executionProviders: ExecutionProvider[];
  integrations: Array<{
    id: string;
    name: string;
    category: string;
    status: "online" | "adapter" | "offline" | "planned";
    version?: string | null;
    repository: string;
  }>;
};
