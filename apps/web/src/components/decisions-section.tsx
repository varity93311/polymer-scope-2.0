"use client";

import {
  ArrowRight,
  BrainCircuit,
  Check,
  CircleDot,
  FlaskConical,
  Gauge,
  ShieldCheck,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { ConfidenceRing, Panel, PanelHeader, SectionIntro, StatusDot } from "@/components/ui";
import type { Decision, DecisionStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DecisionsSection({
  decisions,
  onUpdate,
  notify,
}: {
  decisions: Decision[];
  onUpdate: (decision: Decision, status: DecisionStatus) => Promise<void>;
  notify: (message: string) => void;
}) {
  const active = decisions.filter((item) => item.status === "proposed");
  const primary = active[0] ?? decisions[0];
  const pending = active.length;
  const averageConfidence = decisions.length
    ? decisions.reduce((sum, item) => sum + item.confidence, 0) / decisions.length
    : 0;

  return (
    <section id="decisions" className="scroll-mt-24 border-t border-[#d4d6cf] py-12">
      <SectionIntro
        index="07 / DECISION INTELLIGENCE"
        title="材料研发决策中心"
        description="把结构、工艺、性能与不确定性组织成可审查证据链。接受或拒绝都会持久化并写入审计。"
        action={<StatusDot tone={pending ? "blue" : "green"} label={`${pending} 条待决策`} />}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="待决策" value={String(pending).padStart(2, "0")} icon={Target} detail="均引用运行证据" />
        <Stat label="中位置信度" value={`${Math.round(averageConfidence * 100)}%`} icon={Gauge} detail="由当前证据计算" />
        <Stat label="已接受" value={String(decisions.filter((item) => item.status === "accepted").length).padStart(2, "0")} icon={FlaskConical} detail="进入实验计划" />
        <Stat label="证据节点" value={String(decisions.reduce((sum, item) => sum + item.evidence.length, 0))} icon={CircleDot} detail="运行 / 指标 / 约束" />
      </div>

      {primary ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <Panel className="xl:col-span-8">
            <div className="border-b border-[#e5e6e0] bg-[#15352e] p-5 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#7fd2c5]">
                    <Sparkles size={12} />
                    {primary.status === "proposed" ? "Recommended intervention" : primary.status}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold">{primary.title}</h3>
                  <p className="mt-2 max-w-2xl text-xs leading-6 text-white/64">{primary.description}</p>
                </div>
                <div className="rounded-full bg-white/8 p-1"><ConfidenceRing value={primary.confidence} /></div>
              </div>
              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                {primary.evidence.slice(0, 3).map((item) => (
                  <div key={item} className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-2.5 py-2 text-[10px] text-white/65">
                    <Check size={10} className="text-[#68ccbd]" />
                    <span className="truncate">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-4 p-4 md:grid-cols-[1fr_220px]">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">建议实验参数</p>
                <div className="mt-2 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-[#e0e2dc] bg-[#e0e2dc]">
                  {Object.entries(primary.experiment).slice(0, 3).map(([key, value]) => (
                    <div key={key} className="min-w-0 bg-[#fafbf7] p-3">
                      <p className="truncate text-[9px] text-[#8a8f88]">{key}</p>
                      <p className="mt-1 truncate text-xs font-semibold text-[#344139]">{String(value)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-md border border-[#d9e1d6] bg-[#f3f8f2] p-3 text-[10px] leading-5 text-[#557050]">
                  <ShieldCheck size={13} className="mt-0.5 shrink-0" />
                  <span>决策只有在人工接受后才应进入实验执行；系统不会自动把建议当成已验证结论。</span>
                </div>
              </div>
              <div className="flex flex-col justify-between rounded-md border border-[#e0e2dc] bg-[#fafbf7] p-3">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">预期影响</p>
                  <p className="mt-2 text-sm font-semibold text-[#234039]">{primary.impact}</p>
                  <p className="mt-2 text-[10px] leading-5 text-[#777d76]">
                    来源运行：{primary.sourceRunIds.join(", ") || "基线建议"}
                  </p>
                </div>
                <div className="mt-4 grid gap-2">
                  <DecisionButton
                    action="accept"
                    disabled={primary.status !== "proposed"}
                    onClick={() => {
                      void onUpdate(primary, "accepted")
                        .then(() => notify("建议已接受并写入实验计划"))
                        .catch(() => notify("决策更新失败"));
                    }}
                  />
                  <DecisionButton
                    action="reject"
                    disabled={primary.status !== "proposed"}
                    onClick={() => {
                      void onUpdate(primary, "rejected")
                        .then(() => notify("建议已拒绝并保留审计原因"))
                        .catch(() => notify("决策更新失败"));
                    }}
                  />
                </div>
              </div>
            </div>
          </Panel>

          <div className="space-y-4 xl:col-span-4">
            <Panel>
              <PanelHeader eyebrow="DECISION QUEUE" title="证据队列" description={`${pending} 条等待人工审查`} />
              <div className="divide-y divide-[#ecece7]">
                {decisions.slice(0, 4).map((decision) => (
                  <div key={decision.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-semibold text-[#303b35]">{decision.title}</p>
                      <span className={cn(
                        "rounded px-1.5 py-0.5 text-[8px] uppercase",
                        decision.status === "accepted" && "bg-[#e1eee8] text-[#28725f]",
                        decision.status === "proposed" && "bg-[#f5eadb] text-[#a46924]",
                        decision.status === "rejected" && "bg-[#f4e5e3] text-[#a45448]",
                      )}>
                        {decision.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[9px] text-[#8b9089]">{decision.id} · {Math.round(decision.confidence * 100)}%</p>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel>
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <BrainCircuit size={14} className="text-[#0b796f]" />
                  <p className="text-[11px] font-semibold text-[#37413c]">推理约束</p>
                </div>
                <div className="mt-3 space-y-2.5">
                  {[["历史参数包络", "待接入"], ["材料物理边界", "需专家规则"], ["设备能力", "执行时校验"], ["样本量下限", "持续监测"]].map(([label, status]) => (
                    <div key={label} className="flex items-center justify-between text-[10px]">
                      <span className="text-[#737a73]">{label}</span>
                      <span className="text-[#a66a27]">{status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          </div>
        </div>
      ) : (
        <Panel><div className="p-10 text-center text-xs text-[#858a83]">暂无决策记录</div></Panel>
      )}

      {decisions[1] && (
        <Panel className="mt-4">
          <PanelHeader
            eyebrow="NEXT EVIDENCE GAP"
            title={decisions[1].title}
            description={decisions[1].description}
            action={<ConfidenceRing value={decisions[1].confidence} />}
          />
          <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-2">
              {decisions[1].evidence.map((item) => <span key={item} className="rounded border bg-[#f7f8f4] px-2 py-1 text-[9px] text-[#6f766f]">{item}</span>)}
            </div>
            {decisions[1].status === "proposed" && (
              <button
                type="button"
                onClick={() => {
                  void onUpdate(decisions[1], "accepted")
                    .then(() => notify("补充实验已加入计划"))
                    .catch(() => notify("决策更新失败"));
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#cfd3ca] bg-white px-3 text-[10px] font-medium text-[#435049]"
              >
                <ArrowRight size={11} />
                加入实验计划
              </button>
            )}
          </div>
        </Panel>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  detail,
}: {
  label: string;
  value: string;
  icon: typeof Target;
  detail: string;
}) {
  return (
    <div className="rounded-lg border border-[#dfe1da] bg-white p-4">
      <div className="flex items-center justify-between"><p className="text-[11px] text-[#777c75]">{label}</p><Icon size={14} className="text-[#69746d]" /></div>
      <p className="mt-2 text-lg font-semibold text-[#1b2621]">{value}</p>
      <p className="mt-1 text-[10px] text-[#8a8f88]">{detail}</p>
    </div>
  );
}

function DecisionButton({
  action,
  disabled,
  onClick,
}: {
  action: "accept" | "reject";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-[10px] font-semibold disabled:cursor-not-allowed disabled:opacity-45",
        action === "accept" ? "bg-[#102c26] text-white" : "border border-[#d7dad2] bg-white text-[#5b635e]",
      )}
    >
      {action === "accept" ? <Check size={12} /> : <X size={12} />}
      {action === "accept" ? "接受并生成实验" : "拒绝建议"}
    </button>
  );
}
