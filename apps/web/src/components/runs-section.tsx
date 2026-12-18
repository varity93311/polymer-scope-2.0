"use client";

import {
  Activity,
  ArrowRight,
  Box,
  CheckCircle2,
  CircleDashed,
  Copy,
  FileCode2,
  FileDown,
  FlaskConical,
  GitBranch,
  HardDriveDownload,
  LoaderCircle,
  MoreHorizontal,
  Play,
  Plus,
  Square,
  TimerReset,
  RotateCcw,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PoreNetworkView, parsePoreNetwork } from "@/components/pore-network-view";
import { Panel, PanelHeader, ProgressBar, SectionIntro, StatusDot } from "@/components/ui";
import { fetchRunDetail } from "@/lib/api-client";
import type { AnalysisRun, RunDetail, RunStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const statusMeta: Record<
  RunStatus,
  { label: string; tone: "green" | "amber" | "slate" | "red"; progressTone: "teal" | "amber" | "slate" }
> = {
  running: { label: "运行中", tone: "green", progressTone: "teal" },
  queued: { label: "排队中", tone: "amber", progressTone: "amber" },
  completed: { label: "已完成", tone: "slate", progressTone: "slate" },
  failed: { label: "失败", tone: "red", progressTone: "amber" },
  cancelled: { label: "已取消", tone: "slate", progressTone: "slate" },
};

export function RunsSection({
  runs,
  onNewAnalysis,
  onExecute,
  onRetry,
  onCancel,
  notify,
}: {
  runs: AnalysisRun[];
  onNewAnalysis: () => void;
  onExecute: (run: AnalysisRun) => Promise<void>;
  onRetry: (run: AnalysisRun) => Promise<void>;
  onCancel: (run: AnalysisRun) => Promise<void>;
  notify: (message: string) => void;
}) {
  const [selectedId, setSelectedId] = useState(runs[0]?.id ?? "");
  const selected = runs.find((run) => run.id === selectedId) ?? runs[0];
  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const selectedRunId = selected?.id;
  const selectedRunStatus = selected?.status;
  const selectedRunProgress = selected?.progress;

  useEffect(() => {
    if (!selectedRunId) return;
    let cancelled = false;
    void fetchRunDetail(selectedRunId)
      .then((value) => {
        if (!cancelled) {
          setDetail(value);
          setDetailError("");
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) setDetailError(cause instanceof Error ? cause.message : "运行详情加载失败");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRunId, selectedRunStatus, selectedRunProgress]);

  const selectedDetail = detail?.id === selectedRunId ? detail : null;
  const metrics = selectedDetail?.artifacts.find((item) => item.type === "metrics")?.content;
  const networkContent = selectedDetail?.artifacts.find((item) => item.type === "network")?.content;
  const poreNetwork = useMemo(() => parsePoreNetwork(networkContent), [networkContent]);
  const networkMetrics = useMemo(() => {
    const value = metrics?.network;
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  }, [metrics]);
  const isVolumeAnalysis = metrics?.object_count_3d != null || poreNetwork !== null;

  return (
    <section id="runs" className="scroll-mt-24 border-t border-[#d4d6cf] py-12">
      <SectionIntro
        index="04 / EXPERIMENTS"
        title="实验与运行"
        description="每次推理都记录数据版本、模型、参数、硬件环境和产物指纹，失败任务可原位重放。"
        action={
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#102c26] px-3 text-xs font-semibold text-white hover:bg-[#18443a]"
          >
            <Plus size={14} />
            新建运行
          </button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "运行中", value: String(runs.filter((run) => run.status === "running").length).padStart(2, "0"), icon: Activity, detail: "状态由执行提供者实时更新" },
          { label: "等待队列", value: String(runs.filter((run) => run.status === "queued").length).padStart(2, "0"), icon: CircleDashed, detail: "可手动执行或重试" },
          { label: "已完成", value: String(runs.filter((run) => run.status === "completed").length).padStart(2, "0"), icon: CheckCircle2, detail: "含 artifact 指纹与审计" },
          { label: "失败 / 取消", value: String(runs.filter((run) => ["failed", "cancelled"].includes(run.status)).length).padStart(2, "0"), icon: TimerReset, detail: "支持原位重试" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-lg border border-[#dfe1da] bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-[#777c75]">{item.label}</p>
                <Icon size={14} className="text-[#69746d]" />
              </div>
              <p className="mt-2 text-lg font-semibold text-[#1b2621]">{item.value}</p>
              <p className="mt-1 text-[10px] text-[#8a8f88]">{item.detail}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-8">
          <PanelHeader
            eyebrow="RUN LEDGER"
            title="运行记录"
            description="最近 24 小时的实验任务"
            action={<StatusDot tone="green" label="实时更新" />}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e8e9e4] bg-[#f7f7f3] text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">
                  <th className="px-4 py-2.5 font-medium">运行</th>
                  <th className="px-4 py-2.5 font-medium">模型</th>
                  <th className="px-4 py-2.5 font-medium">状态</th>
                  <th className="px-4 py-2.5 font-medium">进度</th>
                  <th className="px-4 py-2.5 font-medium">耗时</th>
                  <th className="px-4 py-2.5 text-right font-medium">所有者</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ecece7]">
                {runs.map((run) => {
                  const meta = statusMeta[run.status];
                  return (
                    <tr
                      key={run.id}
                      onClick={() => setSelectedId(run.id)}
                      className={cn(
                        "cursor-pointer transition hover:bg-[#fafbf7]",
                        selected?.id === run.id && "bg-[#f3f7f2]",
                      )}
                    >
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold text-[#29342f]">{run.name}</p>
                        <p className="mt-1 font-mono text-[9px] text-[#8c918a]">
                          {run.id} · {run.dataset}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-[#59615c]">{run.model}</td>
                      <td className="px-4 py-3.5">
                        <StatusDot tone={meta.tone} label={meta.label} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <ProgressBar
                            value={run.progress}
                            tone={meta.progressTone}
                            className="w-20"
                          />
                          <span className="w-7 text-right font-mono text-[9px] text-[#747b74]">
                            {run.progress}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[10px] text-[#6e756f]">{run.elapsed}</td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-[#e9ece5] text-[9px] font-semibold text-[#53605a]">
                          {run.owner}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel className="xl:col-span-4">
          <PanelHeader
            eyebrow="RUN DETAIL"
            title={selected?.id ?? "未选择"}
            description={selected?.name}
            action={
              <button
                type="button"
                onClick={() => notify("运行详情菜单已打开")}
                className="grid h-8 w-8 place-items-center rounded text-[#737970] hover:bg-[#f1f2ed]"
                aria-label="运行菜单"
              >
                <MoreHorizontal size={16} />
              </button>
            }
          />
          {selected && (
            <div className="space-y-4 p-4">
              <div className="flex items-center justify-between">
                <StatusDot tone={statusMeta[selected.status].tone} label={statusMeta[selected.status].label} />
                <span className="font-mono text-[10px] text-[#7d827b]">{selected.progress}%</span>
              </div>
              <ProgressBar value={selected.progress} tone={statusMeta[selected.status].progressTone} />
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-[#e1e2dd] bg-[#e1e2dd]">
                {[
                  ["数据集", selected.dataset],
                  ["模型", selected.model],
                  ["执行提供者", String(selected.config.provider ?? "classical")],
                  ["配置项", String(Object.keys(selected.config).length)],
                ].map(([label, value]) => (
                  <div key={label} className="bg-white p-2.5">
                    <p className="text-[9px] text-[#8c918a]">{label}</p>
                    <p className="mt-1 truncate text-[10px] font-medium text-[#3c4741]">{value}</p>
                  </div>
                ))}
              </div>
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#858a83]">
                  数据沿袭
                </p>
                <div className="space-y-0">
                  {[
                    { icon: HardDriveDownload, label: "数据来源", value: selected.dataset },
                    { icon: GitBranch, label: "流水线", value: String(selected.config.pipeline_id ?? "default") },
                    { icon: Box, label: "模型适配器", value: selected.model },
                    { icon: FileCode2, label: "审计状态", value: selected.status },
                  ].map((item, index, list) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="flex gap-2.5">
                        <div className="flex flex-col items-center">
                          <span className="grid h-6 w-6 place-items-center rounded-full border border-[#dce0d8] bg-white text-[#59645e]">
                            <Icon size={11} />
                          </span>
                          {index < list.length - 1 && <span className="h-4 w-px bg-[#d9dcd4]" />}
                        </div>
                        <div className="flex flex-1 items-start justify-between gap-2 pb-2">
                          <span className="text-[10px] text-[#626a64]">{item.label}</span>
                          <span className="max-w-28 truncate font-mono text-[9px] text-[#8b9089]">
                            {item.value}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#858a83]">
                    产物与指标
                  </p>
                  <span className="font-mono text-[9px] text-[#8b9089]">
                    {selectedDetail ? `${selectedDetail.artifacts.length} artifacts` : "loading"}
                  </span>
                </div>
                {detailError ? (
                  <p className="rounded-md border border-[#ead3ce] bg-[#fbf1ef] p-2.5 text-[10px] text-[#9b5146]">
                    {detailError}
                  </p>
                ) : !selectedDetail ? (
                  <div className="flex items-center gap-2 rounded-md border border-[#e1e2dd] bg-[#fafbf7] p-2.5 text-[10px] text-[#858a83]">
                    <LoaderCircle size={12} className="animate-spin" />
                    正在读取 artifact 指纹
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-[#e1e2dd] bg-[#e1e2dd]">
                      {[
                        [
                          isVolumeAnalysis ? "3D 对象" : "实例",
                          String(metrics?.object_count_3d ?? metrics?.object_count ?? "-"),
                        ],
                        [
                          isVolumeAnalysis ? "切片" : "帧数",
                          String(metrics?.slice_count ?? metrics?.frame_count_analyzed ?? "-"),
                        ],
                        [
                          "孔隙率",
                          metrics?.porosity == null
                            ? "-"
                            : `${(Number(metrics.porosity) * 100).toFixed(2)}%`,
                        ],
                      ].map(([label, value]) => (
                        <div key={label} className="bg-white p-2.5">
                          <p className="text-[9px] text-[#8c918a]">{label}</p>
                          <p className="mt-1 font-mono text-[10px] font-semibold text-[#344039]">{value}</p>
                        </div>
                      ))}
                    </div>
                    {isVolumeAnalysis && (
                      <div className="space-y-2">
                        {poreNetwork && <PoreNetworkView network={poreNetwork} />}
                        <div className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-[#e1e2dd] bg-[#e1e2dd]">
                          {[
                            ["节点", String(networkMetrics?.node_count ?? "-")],
                            ["连接", String(networkMetrics?.edge_count ?? "-")],
                            ["连通域", String(networkMetrics?.component_count ?? "-")],
                            [
                              "平均球度",
                              metrics?.sphericity &&
                              typeof metrics.sphericity === "object" &&
                              "mean" in metrics.sphericity
                                ? Number(metrics.sphericity.mean).toFixed(3)
                                : "-",
                            ],
                          ].map(([label, value]) => (
                            <div key={label} className="bg-white p-2">
                              <p className="text-[8px] text-[#8c918a]">{label}</p>
                              <p className="mt-1 font-mono text-[9px] font-semibold text-[#344039]">
                                {value}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-1.5">
                      {selectedDetail.artifacts.map((artifact) => (
                        <a
                          key={artifact.id}
                          href={`/backend/api/v1/runs/${selectedDetail.id}/artifacts/${artifact.id}/download`}
                          className="flex min-w-0 items-center gap-1.5 rounded border border-[#e1e2dd] bg-[#fafbf7] px-2 py-1.5 text-[9px] text-[#5f6862] hover:border-[#bfc5bb] hover:bg-white"
                        >
                          <FileDown size={10} className="shrink-0 text-[#0b796f]" />
                          <span className="truncate">{artifact.type}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const action = selected.status === "running"
                      ? onCancel
                      : selected.status === "queued"
                        ? onExecute
                        : onRetry;
                    void action(selected)
                      .then(() => notify("运行状态已更新"))
                      .catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "运行操作失败"));
                  }}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md border border-[#d7dad2] bg-white text-[10px] font-medium text-[#4f5953] hover:bg-[#f7f8f4]"
                >
                  {selected.status === "running" ? <Square size={10} /> : selected.status === "queued" ? <Play size={11} /> : <RotateCcw size={11} />}
                  {selected.status === "running" ? "取消运行" : selected.status === "queued" ? "执行" : "重试"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const config = JSON.stringify(
                      {
                        run: selected.id,
                        dataset: selected.dataset,
                        model: selected.model,
                        config: selected.config,
                      },
                      null,
                      2,
                    );
                    navigator.clipboard
                      .writeText(config)
                      .then(() => notify("运行配置已复制到剪贴板"))
                      .catch(() => notify("浏览器未授予剪贴板权限"));
                  }}
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#d7dad2] bg-white px-2.5 text-[10px] font-medium text-[#4f5953] hover:bg-[#f7f8f4]"
                >
                  <Copy size={11} />
                  配置
                </button>
              </div>
            </div>
          )}
        </Panel>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#e1e2dd] bg-[#f6f7f2] px-4 py-3 text-[10px] text-[#7a7f78]">
        <FlaskConical size={13} />
        <span>运行状态、配置、产物指纹和审计事件由 API 实时同步。</span>
        <button
          type="button"
          onClick={() => notify("实验追踪适配器已打开")}
          className="ml-auto inline-flex items-center gap-1 font-medium text-[#0b796f]"
        >
          MLflow 视图
          <ArrowRight size={11} />
        </button>
      </div>
    </section>
  );
}
