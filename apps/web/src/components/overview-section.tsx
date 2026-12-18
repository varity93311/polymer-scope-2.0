"use client";

import {
  ArrowRight,
  CircleDotDashed,
  Cpu,
  Database,
  Fingerprint,
  ImageIcon,
  Layers3,
  ListFilter,
  Play,
  Plus,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { MicrographCanvas } from "@/components/micrograph-canvas";
import { PoreDistributionChart } from "@/components/pore-distribution-chart";
import {
  ConfidenceRing,
  Delta,
  Panel,
  PanelHeader,
  ProgressBar,
  SegmentedControl,
  StatusDot,
  Toggle,
} from "@/components/ui";
import type { AnalysisRun, Capabilities, Dashboard, Dataset, Decision, WorkspaceSection } from "@/lib/types";
import { cn } from "@/lib/utils";

const metricIcons = {
  frames: ImageIcon,
  pores: CircleDotDashed,
  models: Cpu,
  trace: Fingerprint,
};

export function OverviewSection({
  runs,
  dashboard,
  datasets,
  decisions,
  capabilities,
  onImport,
  onNewAnalysis,
  onNavigate,
  notify,
}: {
  runs: AnalysisRun[];
  dashboard: Dashboard;
  datasets: Dataset[];
  decisions: Decision[];
  capabilities: Capabilities;
  onImport: () => void;
  onNewAnalysis: () => void;
  onNavigate: (section: WorkspaceSection) => void;
  notify: (message: string) => void;
}) {
  const [showMasks, setShowMasks] = useState(true);
  const [showTracks, setShowTracks] = useState(true);
  const [frame, setFrame] = useState(942);
  const [range, setRange] = useState<"7d" | "30d" | "all">("30d");
  const activeDataset = datasets[0];
  const primaryDecision = decisions[0];
  const metricRows = [
    { label: "原始图像", value: dashboard.frames.toLocaleString(), unit: "帧", delta: "API 数据", trend: "up" as const, icon: "frames" },
    { label: "数据资产", value: String(dashboard.datasets).padStart(2, "0"), unit: "套", delta: "版本化", trend: "up" as const, icon: "pores" },
    { label: "活跃模型", value: String(dashboard.activeModels).padStart(2, "0"), unit: "个", delta: `${capabilities.executionProviders.length} providers`, trend: "up" as const, icon: "models" },
    { label: "数据可追溯率", value: dashboard.traceabilityRatio.toFixed(0), unit: "%", delta: `${dashboard.artifacts} artifacts`, trend: "flat" as const, icon: "trace" },
  ];

  return (
    <section id="overview" className="scroll-mt-24 pb-12">
      <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <StatusDot tone="green" label="本地工作区在线" />
            <span className="text-[#c8cbc4]">/</span>
            <span className="text-[11px] text-[#858a83]">2026.12.13 · 数据同步于 11:44</span>
          </div>
          <h1 className="text-[28px] font-semibold text-[#15201c]">微观结构观测台</h1>
          <p className="mt-1 text-sm text-[#70756e]">从原始图像到可执行实验决策的统一研究工作区。</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onImport}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#d3d6ce] bg-white px-3.5 text-xs font-semibold text-[#35403a] transition hover:border-[#b7bcb3] hover:bg-[#f9faf6]"
          >
            <Upload size={14} />
            导入数据
          </button>
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#102c26] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#18443a]"
          >
            <Plus size={14} />
            新建分析
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#dcded7] bg-[#dcded7] xl:grid-cols-4">
        {metricRows.map((metric) => {
          const Icon = metricIcons[metric.icon as keyof typeof metricIcons];
          return (
            <div key={metric.label} className="bg-white p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-[#777c75]">{metric.label}</p>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-[27px] font-semibold text-[#19231f]">
                      {metric.value}
                    </span>
                    <span className="text-[11px] text-[#8c918a]">{metric.unit}</span>
                  </div>
                </div>
                <span className="grid h-8 w-8 place-items-center rounded-md bg-[#f3f4ef] text-[#5b6861]">
                  <Icon size={15} strokeWidth={1.7} />
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Delta value={metric.delta} trend={metric.trend} />
                <div className="flex h-5 items-end gap-0.5" aria-hidden="true">
                  {[40, 55, 48, 66, 57, 72, 78, 74, 88].map((height, index) => (
                    <i
                      key={index}
                      className={cn("w-1 rounded-sm", index > 5 ? "bg-[#46a99c]" : "bg-[#d6e8e3]")}
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-8">
          <PanelHeader
            eyebrow="CURRENT SAMPLE"
            title={`${activeDataset?.sample ?? "未选择样本"} · 原位观测`}
            description={`${activeDataset?.condition ?? "等待导入条件"} · ${(activeDataset?.frames ?? 0).toLocaleString()} 帧时间序列`}
            action={
              <button
                type="button"
                onClick={() => onNavigate("studio")}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#dfe1db] bg-white px-2.5 text-[11px] font-medium text-[#4d5751] hover:border-[#c7cbc2]"
              >
                打开工作台
                <ArrowRight size={13} />
              </button>
            }
          />
          <div className="p-4">
            <MicrographCanvas
              className="h-[310px] rounded-md"
              showMasks={showMasks}
              showTracks={showTracks}
              frame={frame}
            />
            <div className="mt-3 flex flex-col gap-3 rounded-md border border-[#e3e4df] bg-[#f8f8f4] px-3 py-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <Toggle checked={showMasks} onChange={setShowMasks} label="掩膜" />
                <Toggle checked={showTracks} onChange={setShowTracks} label="轨迹" />
                <span className="hidden h-4 w-px bg-[#dfe1db] lg:block" />
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#6f756e]">
                  <Layers3 size={13} />
                  {(activeDataset?.frames ?? 0).toLocaleString()} 帧
                </span>
              </div>
              <div className="flex min-w-0 flex-1 items-center gap-3 lg:max-w-md">
                <button
                  type="button"
                  onClick={() => notify("已从当前帧继续回放")}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#153b33] text-white"
                  aria-label="播放时间序列"
                >
                  <Play size={13} fill="currentColor" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, activeDataset?.frames ?? 2480)}
                  value={frame}
                  onChange={(event) => setFrame(Number(event.target.value))}
                  aria-label="时间序列帧"
                  className="scientific-range min-w-0 flex-1"
                />
                <span className="w-20 shrink-0 font-mono text-[10px] text-[#737970]">
                  {String(frame).padStart(4, "0")} / {activeDataset?.frames ?? 2480}
                </span>
              </div>
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-4">
          <PanelHeader
            eyebrow="PROCESSING QUEUE"
            title="处理队列"
            description={`${runs.filter((run) => run.status === "running").length} 个任务运行中`}
            action={
              <button
                type="button"
                onClick={() => onNavigate("runs")}
                className="grid h-8 w-8 place-items-center rounded-md text-[#737970] hover:bg-[#f2f3ee]"
                aria-label="查看全部运行"
              >
                <ArrowRight size={15} />
              </button>
            }
          />
          <div className="divide-y divide-[#ecece7]">
            {runs.slice(0, 3).map((run) => (
              <div key={run.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#29342f]">{run.name}</p>
                    <p className="mt-1 truncate text-[10px] text-[#858a83]">
                      {run.dataset} · {run.model}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded px-1.5 py-1 text-[9px] font-semibold uppercase tracking-[0.08em]",
                      run.status === "running" && "bg-[#e1f2ed] text-[#08786f]",
                      run.status === "queued" && "bg-[#f5eadb] text-[#a46924]",
                      run.status === "completed" && "bg-[#edf0ea] text-[#627068]",
                    )}
                  >
                    {run.status === "running" ? "运行中" : run.status === "queued" ? "排队" : "完成"}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <ProgressBar
                    value={run.progress}
                    tone={run.status === "queued" ? "amber" : "teal"}
                    className="flex-1"
                  />
                  <span className="w-8 text-right font-mono text-[10px] text-[#697069]">{run.progress}%</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-[#8a8f88]">
                  <span>{run.id}</span>
                  <span>{run.elapsed}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-[#e8e9e4] bg-[#f7f7f3] p-3">
            <div className="flex items-center justify-between text-[10px] text-[#777d76]">
              <span className="inline-flex items-center gap-1.5">
                <Settings2 size={12} />
                自动路由
              </span>
              <StatusDot tone="green" label={`${capabilities.executionProviders.filter((item) => item.status === "available").length} 个提供者可用`} />
            </div>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-8">
          <PanelHeader
            eyebrow="STRUCTURE METRICS"
            title="孔隙等效直径分布"
            description="当前批次与历史参考基线对比"
            action={
              <SegmentedControl
                value={range}
                onChange={setRange}
                ariaLabel="时间范围"
                options={[
                  { value: "7d", label: "7 天" },
                  { value: "30d", label: "30 天" },
                  { value: "all", label: "全部" },
                ]}
              />
            }
          />
          <div className="px-3 pb-3 pt-2">
            <PoreDistributionChart />
            <div className="mx-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#ecece7] pt-3 text-[10px] text-[#7d827b]">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <i className="h-0.5 w-4 bg-[#0f8b80]" />
                  当前批次
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="h-px w-4 border-t border-dashed border-[#a9ada6]" />
                  参考基线
                </span>
              </div>
              <span>
                中位孔径 <strong className="font-semibold text-[#38413c]">11.8 µm</strong> · P95{" "}
                <strong className="font-semibold text-[#38413c]">28.4 µm</strong>
              </span>
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-4">
          <PanelHeader
            eyebrow="DECISION SIGNAL"
            title="决策脉冲"
            description="基于当前可用证据"
            action={
              <button
                type="button"
                onClick={() => onNavigate("decisions")}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0b796f]"
              >
                全部建议
                <ArrowRight size={12} />
              </button>
            }
          />
          <div className="space-y-4 p-4">
            <div className="flex items-start gap-3">
              <ConfidenceRing value={primaryDecision?.confidence ?? 0} />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#25312c]">{primaryDecision?.title ?? "暂无待决策"}</p>
                <p className="mt-1 text-[11px] leading-5 text-[#747a73]">{primaryDecision?.impact ?? "运行完成证据充分的分析后生成建议"}</p>
              </div>
            </div>
            <div className="rounded-md border border-[#e5e6e0] bg-[#f7f7f3] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#717770]">
                <Sparkles size={12} className="text-[#aa742f]" />
                下一步实验
              </div>
              <p className="text-[11px] leading-5 text-[#4f5852]">
                退火温度 382 ± 2°C，压力维持 18 MPa，采集 30 分钟短时序列。
              </p>
            </div>
          </div>
          <div className="border-t border-[#e8e9e4] px-4 py-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#898e87]">
              最近活动
            </p>
            <div className="space-y-2">
              {dashboard.recentAudit.slice(0, 3).map((activity) => (
                <div key={activity.id} className="flex gap-2 text-[10px] text-[#737972]">
                  <span className="w-14 shrink-0 truncate font-mono text-[#a0a49e]">{activity.action}</span>
                  <span className="truncate">{activity.entityId}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] text-[#8b9089]">
        <Database size={12} />
        <span>{dashboard.artifacts} 个产物指纹</span>
        <span>·</span>
        <ListFilter size={12} />
        <span>模型注册表已同步</span>
        <span>·</span>
        <SlidersHorizontal size={12} />
        <span>全部处理参数可复现</span>
      </div>
    </section>
  );
}
