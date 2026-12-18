"use client";

import {
  ArrowRight,
  Boxes,
  Check,
  FileImage,
  FlaskConical,
  Layers3,
  LoaderCircle,
  Search,
  Tags,
  TriangleAlert,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { workspaceSections } from "@/lib/sections";
import type {
  Dataset,
  ExperimentRecord,
  PipelineTemplate,
  RegisteredModel,
  WorkspaceSection,
} from "@/lib/types";
import { cn } from "@/lib/utils";

function Modal({
  open,
  onClose,
  title,
  description,
  children,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  width?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#0b1512]/55 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        className={cn(
          "max-h-[92vh] w-full overflow-y-auto rounded-lg border border-[#d8dad3] bg-[#fbfbf8] shadow-[0_28px_90px_rgba(8,18,14,0.28)]",
          width,
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#e4e5df] bg-[#fbfbf8] px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#17201d]">{title}</h2>
            {description && <p className="mt-1 text-xs leading-5 text-[#777c75]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 place-items-center rounded-md text-[#6f746e] hover:bg-[#ebede7]"
          >
            <X size={17} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PrimaryButton({
  children,
  disabled,
  type = "button",
}: {
  children: ReactNode;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[#102b26] px-3.5 text-xs font-semibold text-white hover:bg-[#17423a] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

const inputClass =
  "h-10 w-full rounded-md border border-[#d7d9d2] bg-white px-3 text-xs text-[#1e2924] outline-none focus:border-[#0c8579]";
const labelClass = "space-y-2 text-xs font-medium text-[#3d4641]";

export function ImportDialog({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: (files: File[]) => Promise<void>;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    if (!files.length || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await onImported(files);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "导入失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="导入原始数据"
      description="图像、视频和元数据会保留来源、校验值与处理链记录。"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <div className="space-y-4 p-5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              setFiles(Array.from(event.dataTransfer.files));
            }}
            className={cn(
              "flex min-h-44 w-full flex-col items-center justify-center rounded-md border border-dashed px-6 text-center transition",
              dragging ? "border-[#0f8b80] bg-[#eaf6f2]" : "border-[#c9cdc4] bg-[#f5f6f1]",
            )}
          >
            <span className="grid h-11 w-11 place-items-center rounded-md border border-[#d6d9d1] bg-white text-[#0b776e]">
              <UploadCloud size={20} />
            </span>
            <span className="mt-3 text-sm font-semibold text-[#23302b]">
              拖入 TIFF、PNG、MP4 或数据清单
            </span>
            <span className="mt-1 text-xs text-[#7c817a]">支持多文件；自动提取帧数与 SHA-256。</span>
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/*,video/*,.csv,.json,.txt,.ome.tiff,.tif,.tiff"
            className="sr-only"
            onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
          />
          {files.map((file) => (
            <div
              key={`${file.name}-${file.size}`}
              className="flex items-center gap-3 rounded-md border border-[#e0e1dc] bg-white px-3 py-2.5"
            >
              <FileImage size={16} className="text-[#0b776e]" />
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#313a35]">
                {file.name}
              </span>
              <span className="text-[10px] text-[#8b8f89]">
                {(file.size / 1024 / 1024).toFixed(1)} MB
              </span>
            </div>
          ))}
          {error && <ErrorBox message={error} />}
        </div>
        <DialogFooter onClose={onClose}>
          <PrimaryButton type="submit" disabled={!files.length || submitting}>
            {submitting ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={14} />}
            {submitting ? "正在导入" : "创建导入任务"}
          </PrimaryButton>
        </DialogFooter>
      </form>
    </Modal>
  );
}

type AnalysisMode = "time_series" | "z_stack";

function analysisModeForPipeline(pipeline: PipelineTemplate): AnalysisMode {
  return pipeline.steps.some((step) => step.id === "reconstruct-3d") ? "z_stack" : "time_series";
}

export function AnalysisDialog({
  open,
  onClose,
  datasets,
  models,
  pipelines,
  onStarted,
}: {
  open: boolean;
  onClose: () => void;
  datasets: Dataset[];
  models: RegisteredModel[];
  pipelines: PipelineTemplate[];
  onStarted: (payload: {
    dataset: string;
    model: string;
    pipelineId: string;
    pipelineName: string;
    config?: Record<string, unknown>;
  }) => Promise<void>;
}) {
  const defaultPipeline =
    pipelines.find((item) => item.id === "PIPE-CLASSICAL-PORE") ??
    pipelines.find(
      (item) =>
        item.provider === "classical" &&
        item.status === "active" &&
        !item.steps.some((step) => step.id === "reconstruct-3d"),
    ) ??
    pipelines[0];
  const defaultModel = models.find((item) => item.provider === defaultPipeline?.provider) ?? models[0];
  const [dataset, setDataset] = useState(datasets[0]?.sample ?? "");
  const [pipelineId, setPipelineId] = useState(defaultPipeline?.id ?? "");
  const [model, setModel] = useState(defaultModel?.name ?? "Classical Pore Analyzer");
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>(
    defaultPipeline ? analysisModeForPipeline(defaultPipeline) : "time_series",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");


  const selectedPipeline = pipelines.find((item) => item.id === pipelineId);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="新建分析运行"
      description="配置、数据版本、执行提供者和产物指纹会写入实验记录。"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!dataset || !pipelineId || submitting) return;
          setSubmitting(true);
          setError("");
          void onStarted({
            dataset,
            model,
            pipelineId,
            pipelineName: selectedPipeline?.name ?? "Analysis pipeline",
            config: { analysis_mode: analysisMode },
          })
            .then(onClose)
            .catch((cause: unknown) => {
              setError(cause instanceof Error ? cause.message : "运行创建失败");
            })
            .finally(() => setSubmitting(false));
        }}
      >
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className={labelClass}>
            数据集
            <select value={dataset} onChange={(event) => setDataset(event.target.value)} className={inputClass}>
              {datasets.map((item) => (
                <option key={item.id} value={item.sample}>
                  {item.sample} · {item.frames.toLocaleString()} 帧
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            模型
            <select value={model} onChange={(event) => setModel(event.target.value)} className={inputClass}>
              {models.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name} · {item.provider}
                </option>
              ))}
            </select>
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            分析流水线
            <select
              value={pipelineId}
              onChange={(event) => {
                const nextId = event.target.value;
                setPipelineId(nextId);
                const nextPipeline = pipelines.find((item) => item.id === nextId);
                if (nextPipeline) setAnalysisMode(analysisModeForPipeline(nextPipeline));
                const nextModel = models.find((item) => item.provider === nextPipeline?.provider);
                if (nextModel) setModel(nextModel.name);
              }}
              className={inputClass}
            >
              {pipelines.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.provider}
                </option>
              ))}
            </select>
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            分析模式
            <select
              value={analysisMode}
              onChange={(event) => {
                const nextMode = event.target.value as AnalysisMode;
                setAnalysisMode(nextMode);
                const nextPipeline = pipelines.find((item) =>
                  nextMode === "z_stack"
                    ? item.steps.some((step) => step.id === "reconstruct-3d")
                    : item.provider === "classical" && !item.steps.some((step) => step.id === "reconstruct-3d"),
                );
                if (!nextPipeline) return;
                setPipelineId(nextPipeline.id);
                const nextModel = models.find((item) => item.provider === nextPipeline.provider);
                if (nextModel) setModel(nextModel.name);
              }}
              className={inputClass}
            >
              <option value="time_series">时间序列 · 轨迹与事件</option>
              <option value="z_stack">Z-stack · 3D 孔隙网络</option>
            </select>
          </label>
          <div className="rounded-md border border-[#e0e2dc] bg-[#f4f5f1] p-3 sm:col-span-2">
            <div className="grid grid-cols-3 divide-x divide-[#dcdfd8] text-center">
              <SummaryCell label="执行提供者" value={selectedPipeline?.provider ?? "classical"} />
              <SummaryCell label="质量门禁" value={`${selectedPipeline?.checks.length ?? 0} 项`} />
              <SummaryCell label="输出" value="掩膜 + 指标" />
            </div>
          </div>
          {error && <div className="sm:col-span-2"><ErrorBox message={error} /></div>}
        </div>
        <DialogFooter onClose={onClose}>
          <PrimaryButton type="submit" disabled={!dataset || !pipelineId || submitting}>
            {submitting ? <LoaderCircle size={14} className="animate-spin" /> : <FlaskConical size={14} />}
            {submitting ? "正在创建" : "启动运行"}
          </PrimaryButton>
        </DialogFooter>
      </form>
    </Modal>
  );
}

export function AnnotationDialog({
  open,
  onClose,
  datasets,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  datasets: Dataset[];
  onCreate: (payload: {
    datasetId: string;
    name: string;
    assignee: string;
    instructions: string;
  }) => Promise<void>;
}) {
  const [datasetId, setDatasetId] = useState(datasets[0]?.id ?? "");
  const [name, setName] = useState("孔隙边界复核");
  const [assignee, setAssignee] = useState("unassigned");
  const [instructions, setInstructions] = useState("标注孔隙、气泡与成像伪影，并复核轨迹连续性。");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");


  return (
    <Modal open={open} onClose={onClose} title="创建标注任务" description="标注规范会随任务持久化并进入审计链。">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitting(true);
          setError("");
          void onCreate({ datasetId, name, assignee, instructions })
            .then(onClose)
            .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "创建失败"))
            .finally(() => setSubmitting(false));
        }}
      >
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className={labelClass}>
            数据集
            <select value={datasetId} onChange={(event) => setDatasetId(event.target.value)} className={inputClass}>
              {datasets.map((item) => <option key={item.id} value={item.id}>{item.sample}</option>)}
            </select>
          </label>
          <label className={labelClass}>
            负责人
            <input value={assignee} onChange={(event) => setAssignee(event.target.value)} className={inputClass} />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            任务名称
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} required />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            标注规范
            <textarea
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              rows={4}
              className="w-full rounded-md border border-[#d7d9d2] bg-white p-3 text-xs text-[#1e2924] outline-none focus:border-[#0c8579]"
            />
          </label>
          {error && <div className="sm:col-span-2"><ErrorBox message={error} /></div>}
        </div>
        <DialogFooter onClose={onClose}>
          <PrimaryButton type="submit" disabled={!datasetId || !name || submitting}>
            {submitting ? <LoaderCircle size={14} className="animate-spin" /> : <Tags size={14} />}
            创建标注任务
          </PrimaryButton>
        </DialogFooter>
      </form>
    </Modal>
  );
}

export function ModelDialog({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    provider: string;
    version: string;
    repository: string;
    license: string;
    capability: string;
  }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [provider, setProvider] = useState("remote-sam2");
  const [version, setVersion] = useState("latest");
  const [repository, setRepository] = useState("");
  const [license, setLicense] = useState("unknown");
  const [capability, setCapability] = useState("segmentation and tracking");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  return (
    <Modal open={open} onClose={onClose} title="注册模型适配器" description="记录上游仓库、许可证、版本和能力声明。">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitting(true);
          setError("");
          void onCreate({ name, provider, version, repository, license, capability })
            .then(onClose)
            .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "注册失败"))
            .finally(() => setSubmitting(false));
        }}
      >
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="模型名称" value={name} onChange={setName} />
          <label className={labelClass}>
            执行提供者
            <select value={provider} onChange={(event) => setProvider(event.target.value)} className={inputClass}>
              <option value="classical">classical</option>
              <option value="remote-sam2">remote-sam2</option>
              <option value="local-sam2">local-sam2</option>
              <option value="lightgbm">lightgbm</option>
              <option value="optuna">optuna</option>
            </select>
          </label>
          <Field label="版本" value={version} onChange={setVersion} />
          <Field label="许可证" value={license} onChange={setLicense} />
          <div className="sm:col-span-2"><Field label="GitHub 仓库" value={repository} onChange={setRepository} /></div>
          <div className="sm:col-span-2"><Field label="能力声明" value={capability} onChange={setCapability} /></div>
          {error && <div className="sm:col-span-2"><ErrorBox message={error} /></div>}
        </div>
        <DialogFooter onClose={onClose}>
          <PrimaryButton type="submit" disabled={!name || submitting}>
            {submitting ? <LoaderCircle size={14} className="animate-spin" /> : <Boxes size={14} />}
            注册模型
          </PrimaryButton>
        </DialogFooter>
      </form>
    </Modal>
  );
}

export function TrainingDialog({
  open,
  onClose,
  experiments,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  experiments: ExperimentRecord[];
  onCreate: (payload: {
    name: string;
    features: string[];
    targets: string[];
    config: Record<string, unknown>;
  }) => Promise<void>;
}) {
  const processFields = useMemo(
    () => [...new Set(experiments.flatMap((item) => Object.keys(item.process)))].sort(),
    [experiments],
  );
  const structureFields = useMemo(
    () => [...new Set(experiments.flatMap((item) => Object.keys(item.structure)))].sort(),
    [experiments],
  );
  const targetFields = useMemo(
    () => [...new Set(experiments.flatMap((item) => Object.keys(item.properties)))].sort(),
    [experiments],
  );
  const [name, setName] = useState("结构-性能 LightGBM");
  const [features, setFeatures] = useState(["material", ...processFields, ...structureFields]);
  const [targets, setTargets] = useState(targetFields);
  const [nSplits, setNSplits] = useState(4);
  const [repeats, setRepeats] = useState(2);
  const [nEstimators, setNEstimators] = useState(120);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const syntheticCount = experiments.filter((item) => item.synthetic).length;

  const toggle = (value: string, selected: string[], setSelected: (next: string[]) => void) => {
    setSelected(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="训练结构-性能模型"
      description="重复 K-fold 交叉验证、分位数预测和残差区间会在同一次任务中完成。"
      width="max-w-3xl"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!features.length || !targets.length || submitting) return;
          setSubmitting(true);
          setError("");
          void onCreate({
            name,
            features,
            targets,
            config: {
              minimum_records: 12,
              n_splits: nSplits,
              repeats,
              n_estimators: nEstimators,
              learning_rate: 0.04,
              num_leaves: 7,
              random_seed: 20261214,
            },
          })
            .then(onClose)
            .catch((cause: unknown) => {
              setError(cause instanceof Error ? cause.message : "训练任务创建失败");
            })
            .finally(() => setSubmitting(false));
        }}
      >
        <div className="space-y-5 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              任务名称
              <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} required />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className={labelClass}>
                折数
                <input type="number" min={2} max={10} value={nSplits} onChange={(event) => setNSplits(Number(event.target.value))} className={inputClass} />
              </label>
              <label className={labelClass}>
                重复
                <input type="number" min={1} max={10} value={repeats} onChange={(event) => setRepeats(Number(event.target.value))} className={inputClass} />
              </label>
              <label className={labelClass}>
                树数
                <input type="number" min={40} max={2000} value={nEstimators} onChange={(event) => setNEstimators(Number(event.target.value))} className={inputClass} />
              </label>
            </div>
          </div>

          <div className="rounded-md border border-[#dde0d8] bg-[#f4f6f1] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#304039]">训练数据合约</p>
                <p className="mt-1 text-[10px] text-[#7e857e]">数据 SHA-256、配置和 LightGBM 版本会写入模型包。</p>
              </div>
              <span className="rounded border border-[#cfddd6] bg-white px-2 py-1 font-mono text-[9px] text-[#0b776e]">
                {experiments.length} records / {syntheticCount} synthetic
              </span>
            </div>
          </div>

          <FieldGroup title="特征" detail="材料、工艺和结构变量">
            {["material", ...processFields, ...structureFields].map((field) => (
              <ToggleChip
                key={field}
                label={field}
                checked={features.includes(field)}
                onChange={() => toggle(field, features, setFeatures)}
              />
            ))}
          </FieldGroup>

          <FieldGroup title="目标" detail="需要预测的性能指标">
            {targetFields.map((field) => (
              <ToggleChip
                key={field}
                label={field}
                checked={targets.includes(field)}
                onChange={() => toggle(field, targets, setTargets)}
              />
            ))}
          </FieldGroup>

          {error && <ErrorBox message={error} />}
        </div>
        <DialogFooter onClose={onClose}>
          <PrimaryButton type="submit" disabled={!features.length || !targets.length || submitting}>
            {submitting ? <LoaderCircle size={14} className="animate-spin" /> : <FlaskConical size={14} />}
            {submitting ? "正在提交" : "开始训练"}
          </PrimaryButton>
        </DialogFooter>
      </form>
    </Modal>
  );
}

function FieldGroup({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline gap-2">
        <p className="text-xs font-semibold text-[#37423c]">{title}</p>
        <p className="text-[10px] text-[#8a9089]">{detail}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function ToggleChip({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        "inline-flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-[10px] font-medium transition",
        checked
          ? "border-[#9bc9bd] bg-[#eaf5f1] text-[#0a7066]"
          : "border-[#d8dbd3] bg-white text-[#6f756f]",
      )}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3 w-3 accent-[#0c8579]" />
      {label}
    </label>
  );
}

export function PipelineDialog({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    version: string;
    description: string;
    provider: string;
  }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [description, setDescription] = useState("");
  const [provider, setProvider] = useState("classical");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  return (
    <Modal open={open} onClose={onClose} title="创建流水线版本" description="以数据契约连接接入、执行、量化和质量门禁。">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitting(true);
          setError("");
          void onCreate({ name, version, description, provider })
            .then(onClose)
            .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "创建失败"))
            .finally(() => setSubmitting(false));
        }}
      >
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="流水线名称" value={name} onChange={setName} /></div>
          <Field label="版本" value={version} onChange={setVersion} />
          <label className={labelClass}>
            执行提供者
            <select value={provider} onChange={(event) => setProvider(event.target.value)} className={inputClass}>
              <option value="classical">classical</option>
              <option value="remote-sam2">remote-sam2</option>
              <option value="local-sam2">local-sam2</option>
            </select>
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            说明
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="w-full rounded-md border border-[#d7d9d2] bg-white p-3 text-xs outline-none focus:border-[#0c8579]"
            />
          </label>
          {error && <div className="sm:col-span-2"><ErrorBox message={error} /></div>}
        </div>
        <DialogFooter onClose={onClose}>
          <PrimaryButton type="submit" disabled={!name || submitting}>
            {submitting ? <LoaderCircle size={14} className="animate-spin" /> : <Layers3 size={14} />}
            创建流水线
          </PrimaryButton>
        </DialogFooter>
      </form>
    </Modal>
  );
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: WorkspaceSection) => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return normalized
      ? workspaceSections.filter((item) => item.label.toLowerCase().includes(normalized))
      : workspaceSections;
  }, [query]);

  return (
    <Modal open={open} onClose={onClose} title="导航与命令" description="快速切换工作区模块。" width="max-w-xl">
      <div className="p-3">
        <div className="flex h-11 items-center gap-2 rounded-md border border-[#d4d7cf] bg-white px-3">
          <Search size={16} className="text-[#7a8079]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索模块..."
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="rounded border px-1.5 py-0.5 font-mono text-[9px] text-[#858a83]">ESC</kbd>
        </div>
        <div className="mt-2 max-h-80 overflow-y-auto py-1">
          {results.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left hover:bg-[#edf1eb]"
              >
                <span className="grid h-8 w-8 place-items-center rounded-md bg-[#f2f3ef]">
                  <Icon size={15} />
                </span>
                <span className="flex-1 text-xs font-medium">{item.label}</span>
                <ArrowRight size={14} className="text-[#a0a49e]" />
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}

function DialogFooter({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-[#e3e4df] bg-[#f5f5f1] px-5 py-3">
      <button type="button" onClick={onClose} className="h-9 rounded-md px-3 text-xs text-[#646a64] hover:bg-[#e8e9e4]">
        取消
      </button>
      {children}
    </div>
  );
}

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] uppercase tracking-[0.12em] text-[#8b9089]">{label}</p>
      <p className="mt-1 text-xs font-medium text-[#38423d]">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} required />
    </label>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-[#ead3ce] bg-[#fbf1ef] p-3 text-[10px] leading-5 text-[#9b5146]">
      <TriangleAlert size={13} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
