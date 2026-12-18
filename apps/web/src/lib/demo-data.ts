import type {
  AnalysisRun,
  AnnotationTask,
  Capabilities,
  Dashboard,
  Dataset,
  Decision,
  ExperimentRecord,
  PipelineTemplate,
  RegisteredModel,
  TrainingJob,
} from "@/lib/types";

const now = new Date().toISOString();

export const metrics = [
  {
    label: "原始图像",
    value: "12,480",
    unit: "帧",
    delta: "API 数据",
    trend: "up" as const,
    icon: "frames",
  },
  {
    label: "孔隙实例",
    value: "48,392",
    unit: "个",
    delta: "API 数据",
    trend: "up" as const,
    icon: "pores",
  },
  {
    label: "活跃模型",
    value: "04",
    unit: "个",
    delta: "API 数据",
    trend: "up" as const,
    icon: "models",
  },
  {
    label: "数据可追溯率",
    value: "100",
    unit: "%",
    delta: "API 数据",
    trend: "flat" as const,
    icon: "trace",
  },
];

export const datasets: Dataset[] = [
  {
    id: "DS-PEEK-042",
    sample: "PEEK-CF-07",
    material: "碳纤维增强聚醚醚酮",
    condition: "380°C / 18 MPa",
    frames: 2480,
    size: "38.4 GB",
    status: "ready",
    updatedAt: "演示缓存",
  },
  {
    id: "DS-PI-019",
    sample: "PI-HP-12",
    material: "热塑性聚酰亚胺",
    condition: "365°C / 14 MPa",
    frames: 1860,
    size: "26.8 GB",
    status: "processing",
    updatedAt: "演示缓存",
  },
  {
    id: "DS-PPS-008",
    sample: "PPS-GF-03",
    material: "玻纤增强聚苯硫醚",
    condition: "342°C / 11 MPa",
    frames: 1120,
    size: "17.2 GB",
    status: "ready",
    updatedAt: "演示缓存",
  },
];

export const analysisRuns: AnalysisRun[] = [
  {
    id: "RUN-DEMO-0248",
    name: "孔隙分割与形态测量",
    model: "Classical Pore Analyzer",
    dataset: "PEEK-CF-07",
    status: "queued",
    progress: 0,
    elapsed: "00:00",
    owner: "workspace",
    config: {},
  },
];

export const registeredModels: RegisteredModel[] = [
  {
    id: "MDL-CLASSICAL-PORE",
    name: "Classical Pore Analyzer",
    provider: "classical",
    version: "1.0.0",
    status: "available",
    repository: "scikit-image/scikit-image",
    license: "BSD-3-Clause",
    capability: "Otsu segmentation, morphology, tracking and quantification",
    config: {},
    createdAt: now,
  },
  {
    id: "MDL-SAM2-HIERA-L",
    name: "SAM 2.1 Hiera-L",
    provider: "remote-sam2",
    version: "2.1 / 224M",
    status: "adapter",
    repository: "facebookresearch/sam2",
    license: "Apache-2.0",
    capability: "Promptable segmentation and video object tracking",
    config: {},
    createdAt: now,
  },
];

export const experimentRecords: ExperimentRecord[] = [];
export const trainingJobs: TrainingJob[] = [];

export const pipelines: PipelineTemplate[] = [
  {
    id: "PIPE-CLASSICAL-PORE",
    name: "Classical Pore Morphology",
    version: "1.0.0",
    description: "CPU image segmentation, morphology, tracking and metrics.",
    provider: "classical",
    status: "active",
    steps: [
      { id: "load", name: "Image loading", provider: "Pillow" },
      { id: "segment", name: "Otsu segmentation", provider: "scikit-image" },
      { id: "track", name: "Centroid tracking", provider: "numpy" },
    ],
    checks: ["readable-input", "artifact-checksum", "provenance"],
    createdAt: now,
  },
];

export const annotationTasks: AnnotationTask[] = [
  {
    id: "ANN-PEEK-BASELINE",
    datasetId: "DS-PEEK-042",
    name: "PEEK 孔隙边界基线标注",
    status: "in_progress",
    assignee: "workspace",
    progress: 42,
    instructions: "标注孔隙边界，并区分孔隙、气泡与成像伪影。",
    labelSchema: ["pore", "bubble", "artifact"],
    createdAt: now,
    updatedAt: now,
  },
];

export const decisions: Decision[] = [
  {
    id: "DEC-TEMP-WINDOW",
    title: "收窄退火温度窗口",
    description:
      "该建议是离线演示缓存。连接 API 后，所有决策都会引用真实运行、产物和审计事件。",
    confidence: 0.84,
    impact: "目标：降低大孔尾部比例",
    status: "proposed",
    evidence: ["离线演示缓存", "等待真实运行证据", "需要专家复核"],
    experiment: { temperature_c: [380, 384], pressure_mpa: 18, hold_min: 30 },
    sourceRunIds: [],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "DEC-PRESSURE-GAP",
    title: "补做压力对照实验",
    description: "主动学习模块需要真实训练集。先补齐压力对照组，再评估交互项不确定性。",
    confidence: 0.71,
    impact: "优先补足参数空间覆盖",
    status: "proposed",
    evidence: ["参数空间缺口", "低样本不确定性", "实验设计建议"],
    experiment: { pressure_mpa: [16, 20], replicates: 1 },
    sourceRunIds: [],
    createdAt: now,
    updatedAt: now,
  },
];

export const capabilities: Capabilities = {
  gpuAvailable: false,
  dockerAvailable: false,
  pythonVersion: "API offline",
  executionProviders: [
    {
      id: "classical",
      name: "Classical Pore Analyzer",
      status: "available",
      capabilities: ["segmentation", "morphology", "tracking", "quantification"],
      description: "CPU baseline.",
    },
  ],
  integrations: [],
};

export const dashboard: Dashboard = {
  datasets: datasets.length,
  frames: datasets.reduce((sum, item) => sum + item.frames, 0),
  runs: analysisRuns.length,
  completedRuns: 0,
  activeModels: registeredModels.length,
  pendingDecisions: decisions.length,
  artifacts: 0,
  annotationTasks: annotationTasks.length,
  traceabilityRatio: 0,
  latestRuns: analysisRuns,
  latestDecisions: decisions,
  recentAudit: [],
};

export const poreDistribution = [
  { range: "0–4", count: 1840, baseline: 1520 },
  { range: "4–8", count: 4960, baseline: 4410 },
  { range: "8–12", count: 7820, baseline: 7240 },
  { range: "12–16", count: 6140, baseline: 5920 },
  { range: "16–20", count: 3480, baseline: 3660 },
  { range: "20–28", count: 2120, baseline: 2540 },
  { range: ">28", count: 860, baseline: 1320 },
];

export const recentActivity = [
  { time: "11:42", text: "运行状态与产物同步", type: "run" },
  { time: "11:36", text: "模型注册表同步", type: "model" },
  { time: "11:18", text: "数据完整性检查", type: "data" },
  { time: "10:54", text: "决策证据链更新", type: "decision" },
];
