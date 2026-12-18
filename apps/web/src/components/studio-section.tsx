"use client";

import {
  BoxSelect,
  ChevronDown,
  CircleAlert,
  Crosshair,
  Expand,
  Layers2,
  Maximize2,
  MousePointer2,
  PanelRight,
  Play,
  Redo2,
  Ruler,
  ScanLine,
  Sparkles,
  Undo2,
  WandSparkles,
  ZoomIn,
} from "lucide-react";
import { useState } from "react";
import { MicrographCanvas } from "@/components/micrograph-canvas";
import { Panel, PanelHeader, SectionIntro, StatusDot, Toggle } from "@/components/ui";
import { cn } from "@/lib/utils";

type StudioTool = "prompt" | "box" | "track" | "measure";

const tools = [
  { id: "prompt" as StudioTool, label: "点提示", icon: Crosshair, shortcut: "V" },
  { id: "box" as StudioTool, label: "框选", icon: BoxSelect, shortcut: "B" },
  { id: "track" as StudioTool, label: "轨迹", icon: ScanLine, shortcut: "T" },
  { id: "measure" as StudioTool, label: "测量", icon: Ruler, shortcut: "M" },
];

import type { Dataset, PipelineTemplate, RegisteredModel } from "@/lib/types";
export function StudioSection({
  datasets,
  models,
  pipelines,
  onExecute,
  notify,
}: {
  datasets: Dataset[];
  models: RegisteredModel[];
  pipelines: PipelineTemplate[];
  onExecute: (payload: { dataset: string; model: string; pipelineId: string; pipelineName: string; prompt: string }) => Promise<void>;
  notify: (message: string) => void;
}) {
  const [tool, setTool] = useState<StudioTool>("prompt");
  const [showMasks, setShowMasks] = useState(true);
  const [showTracks, setShowTracks] = useState(true);
  const [frame, setFrame] = useState(942);
  const [prompt, setPrompt] = useState("识别当前帧中的全部孔隙边界");
  const activeDataset = datasets[0];
  const activePipeline = pipelines.find((item) => item.provider === "classical") ?? pipelines[0];
  const activeModel = models.find((item) => item.provider === "classical") ?? models[0];

  return (
    <section id="studio" className="scroll-mt-24 border-t border-[#d4d6cf] py-12">
      <SectionIntro
        index="02 / IMAGE STUDIO"
        title="图像工作台"
        description="在同一画布中完成提示分割、轨迹校正、形态测量和结果审查，所有编辑写入版本记录。"
        action={<StatusDot tone={activePipeline ? "green" : "amber"} label={activePipeline ? "CPU 基线已连接" : "等待流水线"} />}
      />

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e1e2dd] bg-[#f8f8f4] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded bg-[#163a33] text-white">
                <ScanLine size={14} />
              </span>
              <div>
                <p className="text-[11px] font-semibold text-[#27322d]">{activeDataset?.sample ?? "未选择数据"}</p>
                <p className="font-mono text-[9px] text-[#8b9089]">2480 × 2048 · OME-TIFF</p>
              </div>
            </div>
            <span className="h-5 w-px bg-[#d8dad3]" />
            <button
              type="button"
              className="inline-flex items-center gap-1 text-[10px] font-medium text-[#69706a] hover:text-[#1d2823]"
            >
              {activeModel?.name ?? "Classical Pore Analyzer"}
              <ChevronDown size={11} />
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => notify("已撤销上一次掩膜编辑")}
              className="grid h-8 w-8 place-items-center rounded text-[#666d67] hover:bg-white"
              aria-label="撤销"
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              onClick={() => notify("没有可重做的操作")}
              className="grid h-8 w-8 place-items-center rounded text-[#666d67] hover:bg-white"
              aria-label="重做"
            >
              <Redo2 size={14} />
            </button>
            <span className="mx-1 h-5 w-px bg-[#d8dad3]" />
            <button
              type="button"
              onClick={() => notify("100% 视图已适配当前窗口")}
              className="grid h-8 w-8 place-items-center rounded text-[#666d67] hover:bg-white"
              aria-label="缩放"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              onClick={() => notify("已切换全屏视图")}
              className="grid h-8 w-8 place-items-center rounded text-[#666d67] hover:bg-white"
              aria-label="全屏"
            >
              <Maximize2 size={14} />
            </button>
          </div>
        </div>

        <div className="grid min-h-[570px] lg:grid-cols-[56px_minmax(0,1fr)_300px]">
          <div className="flex items-center gap-2 border-b border-[#e2e3de] bg-[#f5f5f1] p-2 lg:flex-col lg:border-b-0 lg:border-r">
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-md bg-[#173b33] text-white"
              aria-label="选择工具"
            >
              <MousePointer2 size={15} />
            </button>
            {tools.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTool(item.id)}
                  title={`${item.label} (${item.shortcut})`}
                  aria-label={item.label}
                  className={cn(
                    "relative grid h-9 w-9 place-items-center rounded-md transition",
                    tool === item.id
                      ? "bg-white text-[#0c776e] shadow-sm ring-1 ring-[#d9dcd4]"
                      : "text-[#697069] hover:bg-white/70 hover:text-[#29352f]",
                  )}
                >
                  <Icon size={15} />
                  {tool === item.id && (
                    <i className="absolute -right-2 top-1/2 hidden h-4 w-0.5 -translate-y-1/2 rounded-full bg-[#0f8b80] lg:block" />
                  )}
                </button>
              );
            })}
            <span className="hidden flex-1 lg:block" />
            <button
              type="button"
              onClick={() => notify("已打开图层管理器")}
              className="grid h-9 w-9 place-items-center rounded-md text-[#697069] hover:bg-white/70"
              aria-label="图层"
            >
              <Layers2 size={15} />
            </button>
          </div>

          <div className="min-w-0 bg-[#0e1715] p-3">
            <div className="relative">
              <MicrographCanvas
                className="h-[430px] rounded-md border border-white/8"
                frame={frame}
                showMasks={showMasks}
                showTracks={showTracks}
              />
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-32 -translate-x-1/2 -translate-y-1/2 border border-dashed border-[#eda64b]/70">
                <span className="absolute -top-5 left-0 rounded bg-[#925f23] px-1.5 py-0.5 font-mono text-[9px] text-white">
                  pore-1842
                </span>
                <i className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-[#f3b85f]" />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-3 rounded-md border border-white/8 bg-white/4 px-3 py-2">
              <button
                type="button"
                onClick={() => notify("时间序列回放已启动")}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#42b7a9] text-[#0b1d19]"
                aria-label="播放"
              >
                <Play size={11} fill="currentColor" />
              </button>
              <input
                type="range"
                min={0}
                max={2480}
                value={frame}
                onChange={(event) => setFrame(Number(event.target.value))}
                className="scientific-range min-w-0 flex-1"
                aria-label="时间序列"
              />
              <span className="w-24 shrink-0 text-right font-mono text-[10px] text-white/52">
                {String(frame).padStart(4, "0")} / 2480
              </span>
              <span className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-[9px] text-white/60">
                30 fps
              </span>
            </div>
          </div>

          <div className="border-t border-[#e2e3de] bg-[#fbfbf8] lg:border-l lg:border-t-0">
            <PanelHeader
              eyebrow="INSPECTOR"
              title="对象检查器"
              action={
                <button
                  type="button"
                  onClick={() => notify("检查器已固定在右侧")}
                  className="grid h-8 w-8 place-items-center rounded text-[#737970] hover:bg-[#f1f2ed]"
                  aria-label="固定检查器"
                >
                  <PanelRight size={14} />
                </button>
              }
              className="py-3"
            />
            <div className="space-y-4 p-4">
              <div className="rounded-md border border-[#d9ddd5] bg-white p-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2b3731]">
                    <WandSparkles size={13} className="text-[#0b796f]" />
                    提示分割
                  </span>
                  <StatusDot tone="green" label="就绪" />
                </div>
                <textarea
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-md border border-[#e0e2dc] bg-[#f7f8f4] p-2.5 text-[11px] leading-5 text-[#39443e] outline-none focus:border-[#118477]"
                  aria-label="分割提示词"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!activeDataset || !activePipeline || !activeModel) {
                      notify("请先准备数据集、模型和流水线");
                      return;
                    }
                    void onExecute({
                      dataset: activeDataset.sample,
                      model: activeModel.name,
                      pipelineId: activePipeline.id,
                      pipelineName: activePipeline.name,
                      prompt,
                    })
                      .then(() => notify("提示已写入运行配置并创建可追溯任务"))
                      .catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "任务创建失败"));
                  }}
                  className="mt-2 inline-flex h-8 w-full items-center justify-center gap-2 rounded-md bg-[#153a32] text-[10px] font-semibold text-white hover:bg-[#1a4a3f]"
                >
                  <Sparkles size={12} />
                  执行提示分割
                </button>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#858a83]">
                  图层
                </p>
                <div className="space-y-2 rounded-md border border-[#e1e2dd] bg-white p-3">
                  <Toggle checked={showMasks} onChange={setShowMasks} label="孔隙掩膜 · 运行后生成" />
                  <Toggle checked={showTracks} onChange={setShowTracks} label="运动轨迹 · 326" />
                  <div className="flex items-center justify-between text-[11px] text-[#616761]">
                    <span className="inline-flex items-center gap-2">
                      <i className="h-3 w-3 border border-[#b7bbb3] bg-[#f4f5f1]" />
                      原始图像
                    </span>
                    <span className="font-mono text-[9px] text-[#999d96]">BASE</span>
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#858a83]">
                  当前对象
                </p>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-[#e1e2dd] bg-[#e1e2dd]">
                  {[
                    ["等效直径", "34.8 µm"],
                    ["面积", "951 µm²"],
                    ["圆度", "0.87"],
                    ["运动速度", "2.4 µm/s"],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-white p-2.5">
                      <p className="text-[9px] text-[#8c918a]">{label}</p>
                      <p className="mt-1 font-mono text-[11px] font-semibold text-[#344039]">{value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-md border border-[#ead7bb] bg-[#fbf5ea] p-3 text-[10px] leading-4 text-[#8b642f]">
                <CircleAlert size={13} className="mt-0.5 shrink-0" />
                当前 Canvas 为交互预览。执行后会生成真实掩膜、指标、轨迹和 provenance artifact。
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dcded7] bg-[#f4f5f0] px-4 py-2.5 text-[10px] text-[#767c75]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Expand size={12} />
              画布 100%
            </span>
            <span>帧 {frame}</span>
            <span>提供者 {activePipeline?.provider ?? "classical"}</span>
          </div>
          <span className="font-mono text-[#92968f]">{tool.toUpperCase()} MODE</span>
        </div>
      </Panel>
    </section>
  );
}
