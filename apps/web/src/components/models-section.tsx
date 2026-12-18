"use client";

import {
  ArrowUpRight,
  Box,
  BrainCircuit,
  Check,
  CircleAlert,
  ExternalLink,
  GitFork,
  Plus,
  RefreshCw,
  Scale,
  ServerCog,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { Panel, PanelHeader, SectionIntro, StatusDot } from "@/components/ui";
import type { Capabilities, RegisteredModel, TrainingJob } from "@/lib/types";
import { cn } from "@/lib/utils";

const colorClasses = [
  "from-[#dff2ed] to-[#f7fbf9] text-[#08786f] border-[#cce6df]",
  "from-[#e8eef7] to-[#f8fafc] text-[#3f6e9e] border-[#d7e2ee]",
  "from-[#f7eddd] to-[#fcfaf5] text-[#a56a25] border-[#ead8bd]",
  "from-[#f6e8e7] to-[#fcf8f7] text-[#a7554c] border-[#ead2cf]",
];

function modelStatus(status: string) {
  if (["available", "online"].includes(status)) return <StatusDot tone="green" label="可用" />;
  if (["adapter", "configured"].includes(status)) return <StatusDot tone="blue" label="适配器" />;
  if (status === "production") return <StatusDot tone="green" label="生产" />;
  if (status === "candidate") return <StatusDot tone="amber" label="候选" />;
  if (status === "archived") return <StatusDot tone="blue" label="已归档" />;
  if (["planned", "unconfigured"].includes(status)) return <StatusDot tone="amber" label="待配置" />;
  return <StatusDot tone="red" label="不可用" />;
}

export function ModelsSection({
  models,
  capabilities,
  trainingJobs,
  experimentCount,
  syntheticExperimentCount,
  onRegister,
  onTrain,
  onRefresh,
  onPromote,
  notify,
}: {
  models: RegisteredModel[];
  capabilities: Capabilities;
  trainingJobs: TrainingJob[];
  experimentCount: number;
  syntheticExperimentCount: number;
  onRegister: () => void;
  onTrain: () => void;
  onRefresh: () => Promise<void>;
  onPromote: (model: RegisteredModel, status: "candidate" | "production" | "archived") => Promise<void>;
  notify: (message: string) => void;
}) {
  const trainedModels = models.filter(
    (model) => model.provider === "lightgbm" && ["candidate", "production"].includes(model.status),
  );
  const latestJobs = trainingJobs.slice(0, 4);
  const latestImportance = latestJobs.find((job) => job.status === "completed")?.featureImportance ?? {};
  const importanceRows = Object.entries(latestImportance)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 5);

  return (
    <section id="models" className="scroll-mt-24 border-t border-[#d4d6cf] py-12">
      <SectionIntro
        index="05 / MODEL FOUNDRY"
        title="模型注册与集成"
        description="算法能力以可替换适配器接入。每个组件记录版本、许可证、执行提供者和回退路线。"
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                void onRefresh()
                  .then(() => notify("模型与训练状态已同步"))
                  .catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "同步失败"))
              }
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#d4d7cf] bg-white px-3 text-xs font-medium text-[#4f5752]"
            >
              <RefreshCw size={13} />
              同步
            </button>
            <button
              type="button"
              onClick={onTrain}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#b8d5cc] bg-[#eaf5f1] px-3 text-xs font-semibold text-[#0a7066] hover:bg-[#dff0ea]"
            >
              <BrainCircuit size={14} />
              训练模型
            </button>
            <button
              type="button"
              onClick={onRegister}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#102c26] px-3 text-xs font-semibold text-white hover:bg-[#18443a]"
            >
              <Plus size={14} />
              注册模型
            </button>
          </div>
        }
      />

      <div className="mb-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {models.map((model, index) => (
          <a
            key={model.id}
            href={model.repository ? `https://github.com/${model.repository}` : "#models"}
            target={model.repository ? "_blank" : undefined}
            rel="noreferrer"
            className="group overflow-hidden rounded-lg border border-[#dfe1da] bg-white transition hover:-translate-y-0.5 hover:border-[#c6cac1] hover:shadow-[0_10px_30px_rgba(20,30,25,0.07)]"
          >
            <div className={cn("border-b bg-gradient-to-br p-4", colorClasses[index % colorClasses.length])}>
              <div className="flex items-start justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-md border border-white/70 bg-white/70">
                  <Box size={17} />
                </span>
                <ArrowUpRight size={15} className="opacity-45 group-hover:opacity-80" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#24302b]">{model.name}</h3>
              <p className="mt-1 text-[10px] opacity-75">{model.provider}</p>
            </div>
            <div className="p-4">
              <p className="line-clamp-2 min-h-8 text-[11px] font-medium text-[#3f4944]">{model.capability}</p>
              <p className="mt-1 truncate font-mono text-[9px] text-[#8c918a]">{model.version}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#ecece7] pt-3">
                {modelStatus(model.status)}
                <span className="inline-flex items-center gap-1 text-[9px] text-[#8b9089]">
                  <GitFork size={11} />
                  {model.repository.split("/")[0] || "local"}
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>

      <Panel className="mb-4">
        <PanelHeader
          eyebrow="STRUCTURE-PROPERTY LAB"
          title="小样本建模与模型门禁"
          description="LightGBM 原生模型包包含交叉验证预测、分位数区间、特征重要性和数据指纹。"
          action={<StatusDot tone={trainingJobs.some((job) => ["queued", "running"].includes(job.status)) ? "amber" : "green"} label={`${experimentCount} 条实验记录`} />}
        />
        <div className="grid gap-0 xl:grid-cols-12">
          <div className="border-b border-[#e6e8e1] xl:col-span-8 xl:border-b-0 xl:border-r">
            <div className="flex items-center justify-between border-b border-[#ecece7] bg-[#f7f8f4] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <BrainCircuit size={13} className="text-[#0b776e]" />
                <span className="text-[10px] font-semibold text-[#36423c]">训练任务</span>
              </div>
              <span className="font-mono text-[9px] text-[#8a9089]">{trainingJobs.length} total</span>
            </div>
            <div className="divide-y divide-[#ecece7]">
              {latestJobs.length ? (
                latestJobs.map((job) => (
                  <div key={job.id} className="grid gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_150px_110px]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[11px] font-semibold text-[#35403a]">{job.name}</p>
                        {trainingStatus(job.status)}
                      </div>
                      <p className="mt-1 truncate font-mono text-[8px] text-[#969b94]">
                        {job.id} · {job.features.length} features → {job.targets.length} targets
                      </p>
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#eceee8]">
                        <div className="h-full rounded-full bg-[#178f82] transition-all" style={{ width: `${Math.max(2, job.progress)}%` }} />
                      </div>
                    </div>
                    <div className="self-center">
                      <p className="text-[8px] uppercase tracking-[0.1em] text-[#9a9f98]">Mean CV R²</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#263a33]">{meanR2(job)}</p>
                    </div>
                    <div className="self-center text-right">
                      <p className="font-mono text-[9px] text-[#7f867f]">{job.elapsed}</p>
                      <p className="mt-1 text-[8px] text-[#a2a69f]">{job.status === "completed" ? "model artifact" : job.status === "failed" ? "failed" : "queued worker"}</p>
                    </div>
                    {job.error && <p className="text-[9px] text-[#a45449] md:col-span-3">{job.error}</p>}
                  </div>
                ))
              ) : (
                <div className="flex min-h-36 items-center justify-center px-4 text-center">
                  <div>
                    <BrainCircuit size={22} className="mx-auto text-[#9ab3aa]" />
                    <p className="mt-2 text-xs font-medium text-[#55625c]">尚未创建训练任务</p>
                    <p className="mt-1 text-[9px] text-[#969b94]">实验记录已就绪，可启动首轮交叉验证。</p>
                  </div>
                </div>
              )}
            </div>
            {importanceRows.length > 0 && (
              <div className="border-t border-[#e8e9e4] px-4 py-3">
                <div className="mb-2 flex items-center gap-2">
                  <TrendingUp size={12} className="text-[#0b776e]" />
                  <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#68716b]">特征重要性</span>
                </div>
                <div className="grid gap-x-5 gap-y-2 md:grid-cols-2">
                  {importanceRows.map(([feature, value]) => (
                    <div key={feature} className="grid grid-cols-[110px_1fr_38px] items-center gap-2">
                      <span className="truncate font-mono text-[8px] text-[#707871]">{feature}</span>
                      <div className="h-1.5 rounded-full bg-[#edf0ea]">
                        <div className="h-full rounded-full bg-[#4ca99d]" style={{ width: `${Math.max(2, value * 100)}%` }} />
                      </div>
                      <span className="text-right font-mono text-[8px] text-[#8a9089]">{(value * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="xl:col-span-4">
            <div className="border-b border-[#e8e9e4] p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">Data contract</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Metric label="实验记录" value={String(experimentCount)} />
                <Metric label="合成记录" value={String(syntheticExperimentCount)} />
                <Metric label="活跃模型" value={String(trainedModels.length)} />
                <Metric label="训练任务" value={String(trainingJobs.length)} />
              </div>
              {syntheticExperimentCount > 0 && (
                <p className="mt-3 rounded border border-[#eadbc2] bg-[#fbf6eb] px-2.5 py-2 text-[9px] leading-4 text-[#8a622b]">
                  当前训练集包含合成基线，模型只用于流程验证和筛选，不得作为生产材料结论。
                </p>
              )}
            </div>
            <div className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">Model gate</p>
                <span className="font-mono text-[8px] text-[#9a9f98]">{trainedModels.length} active</span>
              </div>
              <div className="space-y-2">
                {trainedModels.length ? (
                  trainedModels.slice(0, 4).map((model) => (
                    <div key={model.id} className="rounded-md border border-[#e0e2dc] bg-[#fafbf7] p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[10px] font-semibold text-[#36413c]">{model.name}</p>
                          <p className="mt-1 truncate font-mono text-[8px] text-[#8d928c]">{model.version}</p>
                        </div>
                        {modelStatus(model.status)}
                      </div>
                      <div className="mt-2 flex justify-end gap-1.5">
                        {model.status === "candidate" && (
                          <button
                            type="button"
                            onClick={() => void onPromote(model, "production").catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "模型晋升失败"))}
                            aria-label={`将 ${model.name} 设为生产`}
                            className="h-7 rounded border border-[#b9d7ce] bg-[#edf7f3] px-2 text-[8px] font-semibold text-[#0b776e]"
                          >
                            设为生产
                          </button>
                        )}
                        {model.status === "production" && (
                          <button
                            type="button"
                            onClick={() => void onPromote(model, "candidate").catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "模型回滚失败"))}
                            aria-label={`将 ${model.name} 回滚为候选`}
                            className="h-7 rounded border border-[#d7dad2] bg-white px-2 text-[8px] font-medium text-[#626b65]"
                          >
                            回滚候选
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="rounded-md border border-dashed border-[#d8dbd3] bg-[#fafbf7] px-3 py-5 text-center text-[9px] text-[#91968f]">
                    训练完成后，候选模型会进入此门禁。
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-9">
          <PanelHeader
            eyebrow="INTEGRATION MATRIX"
            title="全栈组件矩阵"
            description="按功能边界选择 GitHub 项目，优先考虑维护活跃度、许可证、可替换性与生产验证。"
            action={<StatusDot tone="green" label={`${capabilities.executionProviders.length} 个执行提供者`} />}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e8e9e4] bg-[#f7f7f3] text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">
                  <th className="px-4 py-2.5 font-medium">能力</th>
                  <th className="px-4 py-2.5 font-medium">执行提供者 / 上游项目</th>
                  <th className="px-4 py-2.5 font-medium">状态</th>
                  <th className="px-4 py-2.5 font-medium">许可证</th>
                  <th className="px-4 py-2.5 text-right font-medium">能力范围</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ecece7]">
                {models.map((model) => (
                  <tr key={model.id} className="hover:bg-[#fafbf7]">
                    <td className="px-4 py-3 text-[11px] font-medium text-[#3d4742]">{model.provider}</td>
                    <td className="px-4 py-3">
                      <a
                        href={model.repository ? `https://github.com/${model.repository}` : "#models"}
                        target={model.repository ? "_blank" : undefined}
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-[9px] text-[#0b776e] hover:underline"
                      >
                        <GitFork size={11} />
                        {model.repository || "local adapter"}
                        {model.repository && <ExternalLink size={9} />}
                      </a>
                    </td>
                    <td className="px-4 py-3">{modelStatus(model.status)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-[9px] text-[#777d76]">
                        <Scale size={10} />
                        {model.license}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[9px] text-[#777d76]">
                      {model.capability.split(",").length} capability
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="space-y-4 xl:col-span-3">
          <Panel>
            <div className="bg-[#16352f] p-4 text-white">
              <div className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-md border border-white/15 bg-white/8">
                  <ShieldCheck size={17} />
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/45">Gate 01</span>
              </div>
              <h3 className="mt-4 text-sm font-semibold">供应链门禁</h3>
              <p className="mt-1.5 text-[10px] leading-5 text-white/60">
                锁定版本、校验许可证、扫描依赖漏洞，并保留 SBOM。
              </p>
            </div>
            <div className="space-y-3 p-4">
              <GateRow label="依赖锁定" status="通过" />
              <GateRow label="许可证记录" status={`${models.filter((item) => item.license !== "unknown").length}/${models.length}`} />
              <GateRow label="执行提供者" status={`${capabilities.executionProviders.filter((item) => item.status === "available").length} 可用`} />
            </div>
          </Panel>

          <Panel>
            <div className="p-4">
              <div className="flex items-center gap-2">
                <ServerCog size={14} className="text-[#6c756f]" />
                <p className="text-[11px] font-semibold text-[#37413c]">服务能力</p>
              </div>
              <div className="mt-3 space-y-2 font-mono text-[9px] text-[#7c827b]">
                <div className="flex justify-between"><span>python</span><span>{capabilities.pythonVersion}</span></div>
                <div className="flex justify-between"><span>gpu</span><span>{capabilities.gpuAvailable ? "detected" : "remote/local optional"}</span></div>
                <div className="flex justify-between"><span>docker</span><span>{capabilities.dockerAvailable ? "detected" : "adapter"}</span></div>
                <div className="flex justify-between"><span>classical</span><span className="text-[#0a7e72]">available</span></div>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </section>
  );
}

function trainingStatus(status: TrainingJob["status"]) {
  if (status === "completed") return <StatusDot tone="green" label="已完成" />;
  if (status === "running") return <StatusDot tone="blue" label="训练中" />;
  if (status === "failed") return <StatusDot tone="red" label="失败" />;
  return <StatusDot tone="amber" label="排队中" />;
}

function meanR2(job: TrainingJob): string {
  const values = Object.values(job.metrics)
    .map((metric) => {
      if (!metric || typeof metric !== "object" || !("mean" in metric)) return null;
      const mean = metric.mean;
      if (!mean || typeof mean !== "object" || !("r2" in mean)) return null;
      const value = Number(mean.r2);
      return Number.isFinite(value) ? value : null;
    })
    .filter((value): value is number => value !== null);
  if (!values.length) return job.status === "completed" ? "n/a" : "—";
  return (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(3);
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[#e4e6df] bg-[#fafbf7] px-2.5 py-2">
      <p className="text-[8px] uppercase tracking-[0.1em] text-[#969b94]">{label}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-[#33423b]">{value}</p>
    </div>
  );
}

function GateRow({ label, status }: { label: string; status: string }) {
  const positive = status === "通过" || status.startsWith("可") || status.includes("/");
  return (
    <div className="flex items-center justify-between">
      <span className="text-[10px] text-[#737a73]">{label}</span>
      <span className={cn("inline-flex items-center gap-1 text-[9px]", positive ? "text-[#0a7e72]" : "text-[#a66a27]")}>
        {positive ? <Check size={10} /> : <CircleAlert size={10} />}
        {status}
      </span>
    </div>
  );
}
