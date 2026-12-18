"use client";

import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Database,
  Download,
  FileStack,
  HardDrive,
  LoaderCircle,
  Plus,
  Tags,
  UserCheck,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Panel, SectionIntro, StatusDot } from "@/components/ui";
import type { AnnotationTask, Dataset } from "@/lib/types";
import { cn } from "@/lib/utils";

function exportDatasets(rows: Dataset[]) {
  const header = ["ID", "样本", "材料", "工艺条件", "帧数", "大小", "状态", "更新时间"];
  const body = rows.map((row) => [
    row.id,
    row.sample,
    row.material,
    row.condition,
    row.frames,
    row.size,
    row.status,
    row.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((line) => line.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "polymer-scope-datasets.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function DatasetsSection({
  datasets,
  annotationTasks,
  onImport,
  onNewAnalysis,
  onCreateAnnotation,
  onUpdateAnnotation,
  notify,
}: {
  datasets: Dataset[];
  annotationTasks: AnnotationTask[];
  onImport: () => void;
  onNewAnalysis: () => void;
  onCreateAnnotation: () => void;
  onUpdateAnnotation: (task: AnnotationTask) => Promise<void>;
  notify: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "ready" | "processing">("all");

  const rows = useMemo(() => {
    return datasets.filter((dataset) => {
      const matchesStatus = status === "all" || dataset.status === status;
      const haystack = `${dataset.id} ${dataset.sample} ${dataset.material} ${dataset.condition}`.toLowerCase();
      return matchesStatus && haystack.includes(query.trim().toLowerCase());
    });
  }, [datasets, query, status]);

  const totalFrames = datasets.reduce((sum, item) => sum + item.frames, 0);

  return (
    <section id="datasets" className="scroll-mt-24 border-t border-[#d4d6cf] py-12">
      <SectionIntro
        index="03 / DATA FOUNDATION"
        title="数据集资产"
        description="原始观测、标注、版本和质量检查统一管理；每个处理结果都能回到原始帧与采集条件。"
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                exportDatasets(rows);
                notify(`已导出 ${rows.length} 条数据集记录`);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#d4d7cf] bg-white px-3 text-xs font-medium text-[#4f5752] hover:border-[#bfc3ba]"
            >
              <Download size={14} />
              导出清单
            </button>
            <button
              type="button"
              onClick={onImport}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#102c26] px-3 text-xs font-semibold text-white hover:bg-[#18443a]"
            >
              <Plus size={14} />
              导入数据
            </button>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "数据集",
            value: String(datasets.length).padStart(2, "0"),
            icon: Database,
            detail: `${datasets.filter((item) => item.status === "ready").length} 个就绪 · ${datasets.filter((item) => item.status === "processing").length} 个处理中`,
          },
          { label: "图像帧", value: totalFrames.toLocaleString(), icon: FileStack, detail: "跨 3 种工艺条件" },
          { label: "标注任务", value: String(annotationTasks.length).padStart(2, "0"), icon: HardDrive, detail: "任务与标签规范持久化" },
          { label: "最近校验", value: "11:18", icon: CheckCircle2, detail: "全部完整性检查通过" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-lg border border-[#dfe1da] bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-[#777c75]">{item.label}</p>
                <Icon size={14} className="text-[#6b756f]" />
              </div>
              <p className="mt-2 text-lg font-semibold text-[#1b2621]">{item.value}</p>
              <p className="mt-1 text-[10px] text-[#8a8f88]">{item.detail}</p>
            </div>
          );
        })}
      </div>

      <Panel>
        <div className="flex flex-col justify-between gap-3 border-b border-[#e5e6e0] px-4 py-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#858a83]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索样本、材料或条件..."
              className="h-9 w-full rounded-md border border-[#d8dad3] bg-[#fafaf7] pl-9 pr-3 text-xs text-[#25312c] outline-none placeholder:text-[#a0a49e] focus:border-[#0b8377] focus:bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as typeof status)}
              className="h-9 rounded-md border border-[#d8dad3] bg-white px-2.5 text-[11px] text-[#59615c] outline-none focus:border-[#0b8377]"
              aria-label="筛选数据集状态"
            >
              <option value="all">全部状态</option>
              <option value="ready">已就绪</option>
              <option value="processing">处理中</option>
            </select>
            <span className="text-[10px] text-[#8b9089]">{rows.length} 项</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#e8e9e4] bg-[#f7f7f3] text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8b9089]">
                <th className="px-4 py-2.5 font-medium">样本 / 数据集</th>
                <th className="px-4 py-2.5 font-medium">材料</th>
                <th className="px-4 py-2.5 font-medium">工艺条件</th>
                <th className="px-4 py-2.5 font-medium">规模</th>
                <th className="px-4 py-2.5 font-medium">状态</th>
                <th className="px-4 py-2.5 font-medium">更新</th>
                <th className="px-4 py-2.5 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ecece7]">
              {rows.map((dataset) => (
                <tr key={dataset.id} className="group transition hover:bg-[#fafbf7]">
                  <td className="px-4 py-3.5">
                    <p className="text-xs font-semibold text-[#29342f]">{dataset.sample}</p>
                    <p className="mt-1 font-mono text-[9px] text-[#8c918a]">{dataset.id}</p>
                  </td>
                  <td className="px-4 py-3.5 text-[11px] text-[#59615c]">{dataset.material}</td>
                  <td className="px-4 py-3.5 font-mono text-[10px] text-[#666e68]">{dataset.condition}</td>
                  <td className="px-4 py-3.5">
                    <p className="text-[11px] text-[#59615c]">{dataset.frames.toLocaleString()} 帧</p>
                    <p className="mt-1 text-[9px] text-[#959991]">{dataset.size}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    {dataset.status === "ready" ? (
                      <StatusDot tone="green" label="已就绪" />
                    ) : (
                      <StatusDot tone="amber" label="处理中" />
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-[10px] text-[#7b817a]">
                      <CalendarClock size={12} />
                      {dataset.updatedAt}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={onNewAnalysis}
                      className={cn(
                        "inline-flex h-7 items-center gap-1 rounded px-2 text-[10px] font-medium text-[#0b796f]",
                        "opacity-0 transition group-hover:opacity-100 hover:bg-[#e8f4f0] focus:opacity-100",
                      )}
                    >
                      分析
                      <ArrowRight size={11} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <div className="grid min-h-48 place-items-center text-center">
              <div>
                <LoaderCircle size={20} className="mx-auto text-[#a0a49e]" />
                <p className="mt-2 text-xs text-[#7d827b]">没有匹配的数据集</p>
              </div>
            </div>
          )}
        </div>
      </Panel>
      <Panel className="mt-4">
        <div className="flex flex-col justify-between gap-3 border-b border-[#e5e6e0] px-4 py-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold text-[#2d3832]">人工标注与质量复核</p>
            <p className="mt-1 text-[10px] text-[#858a83]">标注规范、负责人和进度写入审计链。</p>
          </div>
          <button
            type="button"
            onClick={onCreateAnnotation}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#153a32] px-3 text-[10px] font-semibold text-white hover:bg-[#1a4a3f]"
          >
            <Tags size={12} />
            创建标注任务
          </button>
        </div>
        <div className="divide-y divide-[#ecece7]">
          {annotationTasks.map((task) => {
            const nextStatus = task.status === "open" ? "in_progress" : task.status === "in_progress" ? "review" : "completed";
            return (
              <div key={task.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#edf4f0] text-[#0b796f]">
                  <UserCheck size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-[#303b35]">{task.name}</p>
                  <p className="mt-1 truncate text-[9px] text-[#8b9089]">
                    {task.id} · {task.assignee} · {task.labelSchema.join(" / ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusDot
                    tone={task.status === "completed" ? "green" : task.status === "review" ? "blue" : "amber"}
                    label={`${task.status} · ${task.progress}%`}
                  />
                  {task.status !== "completed" && (
                    <button
                      type="button"
                      onClick={() => {
                        void onUpdateAnnotation({ ...task, status: nextStatus })
                          .then(() => notify(`${task.name} 已推进到 ${nextStatus}`))
                          .catch(() => notify("标注任务更新失败"));
                      }}
                      className="h-7 rounded border border-[#d7dad2] bg-white px-2 text-[9px] font-medium text-[#4f5953] hover:border-[#aeb6ab]"
                    >
                      推进
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {!annotationTasks.length && (
            <div className="px-4 py-10 text-center text-xs text-[#858a83]">暂无标注任务</div>
          )}
        </div>
      </Panel>
    </section>
  );
}
