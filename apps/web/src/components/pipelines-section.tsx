"use client";

import {
  ArrowRight,
  Boxes,
  Check,
  CirclePause,
  Database,
  GitBranch,
  Layers3,
  Play,
  Plus,
  ScanLine,
  Workflow,
} from "lucide-react";
import { useState } from "react";
import { Panel, PanelHeader, SectionIntro, StatusDot } from "@/components/ui";
import type { PipelineTemplate } from "@/lib/types";
import { cn } from "@/lib/utils";

const stepIcons = [Database, ScanLine, Layers3, Boxes, GitBranch, Workflow];

function statusFor(pipeline: PipelineTemplate) {
  if (pipeline.status === "active") return <StatusDot tone="green" label="可运行" />;
  if (pipeline.status === "adapter") return <StatusDot tone="blue" label="适配器" />;
  return <StatusDot tone="slate" label={pipeline.status} />;
}

export function PipelinesSection({
  pipelines,
  onCreate,
  onRun,
  notify,
}: {
  pipelines: PipelineTemplate[];
  onCreate: () => void;
  onRun: (pipeline: PipelineTemplate) => Promise<void>;
  notify: (message: string) => void;
}) {
  const [selectedId, setSelectedId] = useState(pipelines[0]?.id ?? "");
  const selected = pipelines.find((item) => item.id === selectedId) ?? pipelines[0];

  if (!selected) {
    return (
      <section id="pipelines" className="scroll-mt-24 border-t border-[#d4d6cf] py-12">
        <SectionIntro index="06 / ORCHESTRATION" title="统一分析流水线" description="创建第一条可执行流水线。" />
        <Panel><div className="p-8 text-center text-xs text-[#858a83]">尚未注册流水线</div></Panel>
      </section>
    );
  }

  return (
    <section id="pipelines" className="scroll-mt-24 border-t border-[#d4d6cf] py-12">
      <SectionIntro
        index="06 / ORCHESTRATION"
        title="统一分析流水线"
        description="以数据契约连接最佳独立组件；每一步可单独替换、评估和回滚，不被单一框架锁死。"
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCreate}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#d4d7cf] bg-white px-3 text-xs font-medium text-[#4f5752]"
            >
              <Plus size={14} />
              新建流水线
            </button>
            <button
              type="button"
              onClick={() => {
                void onRun(selected)
                  .then(() => notify(`${selected.name} 已进入运行队列`))
                  .catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "运行失败"));
              }}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#102c26] px-3 text-xs font-semibold text-white hover:bg-[#18443a]"
            >
              <Play size={13} fill="currentColor" />
              运行完整链路
            </button>
          </div>
        }
      />

      <div className="mb-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {pipelines.map((pipeline) => (
          <button
            key={pipeline.id}
            type="button"
            onClick={() => setSelectedId(pipeline.id)}
            className={cn(
              "rounded-md border bg-white px-3 py-2.5 text-left transition",
              pipeline.id === selected.id ? "border-[#0f8b80] ring-1 ring-[#0f8b80]/10" : "border-[#dfe1da] hover:border-[#bfc5bb]",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[11px] font-semibold text-[#34413a]">{pipeline.name}</span>
              {statusFor(pipeline)}
            </div>
            <p className="mt-1 truncate font-mono text-[9px] text-[#8b9089]">
              {pipeline.provider} · v{pipeline.version} · {pipeline.steps.length} stages
            </p>
          </button>
        ))}
      </div>

      <Panel className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e5df] px-4 py-3">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#3a4540]">
            <Workflow size={15} className="text-[#0c7b70]" />
            {selected.name}
          </div>
          <div className="flex items-center gap-4">
            <StatusDot tone="green" label="定义有效" />
            <span className="font-mono text-[9px] text-[#8b9089]">
              {selected.steps.length} stages · {selected.checks.length} checks
            </span>
          </div>
        </div>
        <div className="overflow-x-auto p-4">
          <div className="flex min-w-[760px] items-stretch">
            {selected.steps.map((step, index) => {
              const Icon = stepIcons[index % stepIcons.length];
              return (
                <div key={step.id ?? index} className="flex flex-1 items-center">
                  <div className="min-h-32 w-full rounded-md border border-[#dfe1da] bg-[#fbfbf8] p-3">
                    <div className="flex items-start justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-md bg-[#eff1ec] text-[#647069]">
                        <Icon size={15} />
                      </span>
                      <span className="font-mono text-[9px] text-[#9a9e98]">0{index + 1}</span>
                    </div>
                    <p className="mt-3 truncate text-xs font-semibold text-[#28332e]">{step.name ?? step.id}</p>
                    <p className="mt-1 truncate text-[9px] text-[#7f847d]">{step.provider ?? "PolymerScope"}</p>
                  </div>
                  {index < selected.steps.length - 1 && (
                    <div className="flex w-8 shrink-0 justify-center"><ArrowRight size={13} className="text-[#a3a79f]" /></div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="grid gap-px border-t border-[#e5e6e0] bg-[#e5e6e0] lg:grid-cols-3">
          <InfoCell label="执行提供者" value={selected.provider} detail="可替换适配器" />
          <InfoCell label="版本" value={`v${selected.version}`} detail={selected.id} />
          <InfoCell label="审计策略" value="Artifact checksum" detail="配置和输入快照" />
        </div>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-8">
          <PanelHeader eyebrow="PIPELINE CONTRACT" title={selected.description} action={statusFor(selected)} />
          <div className="grid gap-4 p-4 md:grid-cols-2">
            <Contract label="输入契约" value="Dataset snapshot + run config" />
            <Contract label="输出契约" value="Mask, metrics, tracks, provenance" />
            <div className="md:col-span-2">
              <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">质量门禁</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {selected.checks.map((check, index) => (
                  <div key={check} className="flex items-center gap-2 rounded-md border border-[#e2e3de] bg-white px-2.5 py-2 text-[10px] text-[#59615c]">
                    <span className={cn("grid h-4 w-4 place-items-center rounded-full", index < 2 ? "bg-[#dff1eb] text-[#0a7e72]" : "bg-[#eef0ea] text-[#959a93]")}>
                      {index < 2 ? <Check size={9} /> : <CirclePause size={9} />}
                    </span>
                    {check}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Panel>
        <Panel className="xl:col-span-4">
          <PanelHeader eyebrow="ENGINE" title="上游组件与版本" />
          <div className="space-y-3 p-4">
            {selected.steps.map((step) => (
              <div key={step.id} className="flex items-center justify-between rounded-md border border-[#dfe1da] bg-[#fafbf7] px-3 py-2.5">
                <span className="text-[10px] text-[#606963]">{step.name ?? step.id}</span>
                <span className="font-mono text-[9px] text-[#8b9089]">{step.provider ?? "internal"}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </section>
  );
}

function InfoCell({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="bg-[#f8f8f4] px-4 py-3">
      <p className="text-[9px] uppercase tracking-[0.12em] text-[#8b9089]">{label}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-semibold text-[#3e4943]">{value}</span>
        <span className="truncate text-[9px] text-[#8a8f88]">{detail}</span>
      </div>
    </div>
  );
}

function Contract({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[#e0e2dc] bg-[#f8f8f4] p-3">
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">{label}</p>
      <p className="mt-2 font-mono text-[11px] text-[#3f4a44]">{value}</p>
    </div>
  );
}
