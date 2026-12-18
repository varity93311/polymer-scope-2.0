"use client";

import {
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Command,
  FlaskConical,
  GitFork,
  Menu,
  PanelLeftClose,
  ScanLine,
  Search,
  Settings,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DatasetsSection } from "@/components/datasets-section";
import { DecisionsSection } from "@/components/decisions-section";
import { ModelsSection } from "@/components/models-section";
import { OverviewSection } from "@/components/overview-section";
import { PipelinesSection } from "@/components/pipelines-section";
import { RunsSection } from "@/components/runs-section";
import { StudioSection } from "@/components/studio-section";
import {
  AnalysisDialog,
  AnnotationDialog,
  CommandPalette,
  ImportDialog,
  ModelDialog,
  PipelineDialog,
  TrainingDialog,
} from "@/components/workspace-dialogs";
import {
  analysisRuns as demoRuns,
  annotationTasks as demoAnnotationTasks,
  capabilities as demoCapabilities,
  dashboard as demoDashboard,
  datasets as demoDatasets,
  decisions as demoDecisions,
  experimentRecords as demoExperiments,
  pipelines as demoPipelines,
  registeredModels as demoModels,
  trainingJobs as demoTrainingJobs,
} from "@/lib/demo-data";
import {
  cancelRun,
  checkApiHealth,
  createAnnotationTask,
  createModel,
  createPipeline,
  createRun,
  createTrainingJob,
  executeRun,
  executeTrainingJob,
  fetchAnnotationTasks,
  fetchCapabilities,
  fetchDashboard,
  fetchDatasets,
  fetchDecisions,
  fetchExperiments,
  fetchModels,
  fetchPipelines,
  fetchRuns,
  fetchTrainingJobs,
  retryRun,
  updateAnnotationTask,
  updateDecision,
  updateModelPromotion,
  uploadDataset,
} from "@/lib/api-client";
import { sectionTitles, workspaceSections } from "@/lib/sections";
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
  WorkspaceSection,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export function WorkspaceShell() {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [runs, setRuns] = useState<AnalysisRun[]>(demoRuns);
  const [datasets, setDatasets] = useState<Dataset[]>(demoDatasets);
  const [models, setModels] = useState<RegisteredModel[]>(demoModels);
  const [experiments, setExperiments] = useState<ExperimentRecord[]>(demoExperiments);
  const [trainingJobs, setTrainingJobs] = useState<TrainingJob[]>(demoTrainingJobs);
  const [pipelines, setPipelines] = useState<PipelineTemplate[]>(demoPipelines);
  const [annotationTasks, setAnnotationTasks] = useState<AnnotationTask[]>(demoAnnotationTasks);
  const [decisions, setDecisions] = useState<Decision[]>(demoDecisions);
  const [dashboard, setDashboard] = useState<Dashboard>(demoDashboard);
  const [capabilities, setCapabilities] = useState<Capabilities>(demoCapabilities);
  const [annotationOpen, setAnnotationOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [trainingOpen, setTrainingOpen] = useState(false);
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");
  const hasActiveTraining = trainingJobs.some(
    (job) => job.status === "queued" || job.status === "running",
  );

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? "" : current));
    }, 2800);
  };

  const navigate = (section: WorkspaceSection) => {
    setActiveSection(section);
    setMobileNavOpen(false);
    document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useEffect(() => {
    const sections = workspaceSections
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => Boolean(element));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveSection(visible.target.id as WorkspaceSection);
      },
      { rootMargin: "-16% 0px -68% 0px", threshold: [0, 0.1, 0.2] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        await checkApiHealth();
        const [
          remoteRuns,
          remoteDatasets,
          remoteModels,
          remoteExperiments,
          remoteTrainingJobs,
          remotePipelines,
          remoteTasks,
          remoteDecisions,
          remoteDashboard,
          remoteCapabilities,
        ] = await Promise.all([
          fetchRuns(),
          fetchDatasets(),
          fetchModels(),
          fetchExperiments(),
          fetchTrainingJobs(),
          fetchPipelines(),
          fetchAnnotationTasks(),
          fetchDecisions(),
          fetchDashboard(),
          fetchCapabilities(),
        ]);
        if (cancelled) return;
        setRuns(remoteRuns);
        setDatasets(remoteDatasets);
        setModels(remoteModels);
        setExperiments(remoteExperiments);
        setTrainingJobs(remoteTrainingJobs);
        setPipelines(remotePipelines);
        setAnnotationTasks(remoteTasks);
        setDecisions(remoteDecisions);
        setDashboard(remoteDashboard);
        setCapabilities(remoteCapabilities);
        setApiStatus("online");
      } catch {
        if (!cancelled) setApiStatus("offline");
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!runs.some((run) => run.status === "queued" || run.status === "running")) return;
    const timer = window.setInterval(() => {
      void Promise.all([fetchRuns(), fetchDashboard(), fetchDecisions()])
        .then(([nextRuns, nextDashboard, nextDecisions]) => {
          setRuns(nextRuns);
          setDashboard(nextDashboard);
          setDecisions(nextDecisions);
          setApiStatus("online");
        })
        .catch(() => setApiStatus("offline"));
    }, 4_000);
    return () => window.clearInterval(timer);
  }, [runs]);

  useEffect(() => {
    if (!hasActiveTraining) return;
    const timer = window.setInterval(() => {
      void Promise.all([fetchTrainingJobs(), fetchModels(), fetchDashboard()])
        .then(([nextJobs, nextModels, nextDashboard]) => {
          setTrainingJobs(nextJobs);
          setModels(nextModels);
          setDashboard(nextDashboard);
          setApiStatus("online");
        })
        .catch(() => setApiStatus("offline"));
    }, 3_000);
    return () => window.clearInterval(timer);
  }, [hasActiveTraining]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
        setImportOpen(false);
        setAnalysisOpen(false);
        setAnnotationOpen(false);
        setModelOpen(false);
        setTrainingOpen(false);
        setPipelineOpen(false);
        setNotificationsOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const refreshCore = async () => {
    const [nextRuns, nextDashboard, nextDecisions] = await Promise.all([
      fetchRuns(),
      fetchDashboard(),
      fetchDecisions(),
    ]);
    setRuns(nextRuns);
    setDashboard(nextDashboard);
    setDecisions(nextDecisions);
    setApiStatus("online");
  };

  const refreshModeling = async () => {
    const [nextModels, nextExperiments, nextJobs, nextDashboard] = await Promise.all([
      fetchModels(),
      fetchExperiments(),
      fetchTrainingJobs(),
      fetchDashboard(),
    ]);
    setModels(nextModels);
    setExperiments(nextExperiments);
    setTrainingJobs(nextJobs);
    setDashboard(nextDashboard);
    setApiStatus("online");
  };

  const startTraining = async (payload: {
    name: string;
    features: string[];
    targets: string[];
    config: Record<string, unknown>;
  }) => {
    const job = await createTrainingJob(payload);
    setTrainingJobs((current) => [job, ...current]);
    await executeTrainingJob(job.id);
    setTrainingJobs(await fetchTrainingJobs());
    setApiStatus("online");
    notify(`训练任务已启动 · ${job.id}`);
  };

  const promoteModel = async (
    model: RegisteredModel,
    nextStatus: "candidate" | "production" | "archived",
  ) => {
    const updated = await updateModelPromotion(
      model.id,
      nextStatus,
      "Workspace promotion gate",
    );
    setModels(await fetchModels());
    setDashboard(await fetchDashboard());
    setApiStatus("online");
    notify(`模型已更新 · ${updated.name} / ${updated.status}`);
  };

  const startRun = async (payload: {
    dataset: string;
    model: string;
    pipelineId: string;
    pipelineName: string;
    prompt?: string;
    config?: Record<string, unknown>;
  }) => {
    const remoteRun = await createRun({
      name: payload.pipelineName,
      dataset: payload.dataset,
      model: payload.model,
      pipelineId: payload.pipelineId,
      config: {
        ...(payload.config ?? {}),
        ...(payload.prompt ? { prompt: payload.prompt } : {}),
      },
    });
    setRuns((current) => [remoteRun, ...current]);
    setApiStatus("online");
    try {
      await executeRun(remoteRun.id);
      notify(`${payload.pipelineName} 已启动 · ${remoteRun.id}`);
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : "执行启动失败");
    }
    await refreshCore();
    return remoteRun;
  };

  const handleExecute = async (run: AnalysisRun) => {
    await executeRun(run.id);
    await refreshCore();
  };
  const handleRetry = async (run: AnalysisRun) => {
    await retryRun(run.id);
    await refreshCore();
  };
  const handleCancel = async (run: AnalysisRun) => {
    await cancelRun(run.id);
    await refreshCore();
  };

  const handleAnnotationUpdate = async (task: AnnotationTask) => {
    const progress = task.status === "review" ? 90 : task.status === "completed" ? 100 : 55;
    const updated = await updateAnnotationTask(task.id, { status: task.status, progress });
    setAnnotationTasks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleDecisionUpdate = async (decision: Decision, status: Decision["status"]) => {
    const updated = await updateDecision(decision.id, status, "Web workspace action");
    setDecisions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    await refreshCore();
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-[#11211e] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/8 px-4">
        <button
          type="button"
          onClick={() => navigate("overview")}
          className="flex items-center gap-2.5 text-left"
          aria-label="返回总览"
        >
          <span className="relative grid h-8 w-8 place-items-center rounded-md border border-[#57bcae]/35 bg-[#1a3b34] text-[#73d2c5]">
            <ScanLine size={17} />
            <i className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#dc9b49]" />
          </span>
          <span>
            <span className="block text-[12px] font-semibold tracking-[0.05em]">POLYMER</span>
            <span className="block text-[9px] font-medium tracking-[0.23em] text-white/42">SCOPE AI</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="grid h-8 w-8 place-items-center rounded text-white/55 hover:bg-white/8 lg:hidden"
          aria-label="关闭导航"
        >
          <X size={16} />
        </button>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-md border border-white/8 bg-white/4 px-2.5 py-2.5 text-left transition hover:bg-white/7"
        >
          <span className="grid h-7 w-7 place-items-center rounded bg-[#285447] text-[10px] font-semibold text-[#a8e0d4]">
            <FlaskConical size={14} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] font-medium text-white/86">材料研发工作区</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[8px] uppercase tracking-[0.12em] text-white/36">
              <i className="h-1 w-1 rounded-full bg-[#57b6a8]" />
              traceable workspace
            </span>
          </span>
          <ChevronDown size={12} className="text-white/35" />
        </button>
      </div>

      <nav className="mt-5 flex-1 space-y-0.5 px-2.5" aria-label="工作区导航">
        <p className="mb-2 px-2 text-[8px] font-semibold uppercase tracking-[0.18em] text-white/28">
          Research flow
        </p>
        {workspaceSections.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={cn(
                "group relative flex h-9 w-full items-center gap-3 rounded-md px-2.5 text-left transition",
                active
                  ? "bg-[#1d3b34] text-white"
                  : "text-white/52 hover:bg-white/5 hover:text-white/80",
              )}
              aria-current={active ? "page" : undefined}
            >
              {active && <i className="absolute -left-2.5 h-4 w-0.5 rounded-full bg-[#63cabb]" />}
              <Icon size={15} strokeWidth={active ? 2 : 1.7} />
              <span className="text-[11px] font-medium">{item.label}</span>
              {item.id === "runs" && (
                <span className="ml-auto rounded bg-[#2c5148] px-1.5 py-0.5 font-mono text-[8px] text-[#a8ded3]">
                  {String(runs.length).padStart(2, "0")}
                </span>
              )}
              {item.id === "decisions" && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#dc9b49]" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/8 p-3">
        <div className="rounded-md border border-white/8 bg-white/3 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-medium uppercase tracking-[0.12em] text-white/36">
              Compute
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[8px]",
                apiStatus === "online" ? "text-[#7fd2c5]" : "text-[#e6a85e]",
              )}
            >
              <i
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  apiStatus === "online" ? "bg-[#57b6a8]" : "bg-[#cf8b3f]",
                )}
              />
              {apiStatus === "online" ? "api online" : apiStatus === "checking" ? "checking" : "offline"}
            </span>
          </div>
          <p className="mt-2 text-[10px] font-medium text-white/68">
            {apiStatus === "online" ? "算法与审计服务已连接" : "离线只读缓存"}
          </p>
          <p className="mt-1 text-[8px] leading-4 text-white/34">执行提供者可替换：CPU、远程 GPU 或本地 CUDA</p>
        </div>
        <div className="mt-2 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => notify("设置面板将在平台设置模块中提供")}
            className="inline-flex items-center gap-2 text-[10px] text-white/42 hover:text-white/75"
          >
            <Settings size={13} />
            设置
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="hidden h-7 w-7 place-items-center rounded text-white/34 hover:bg-white/6 hover:text-white/70 lg:grid"
            aria-label="收起侧栏"
          >
            <PanelLeftClose size={13} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f2f2ed] text-[#17201d]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] lg:block">{sidebar}</aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={() => setMobileNavOpen(false)}
            aria-label="关闭导航遮罩"
          />
          <aside className="relative h-full w-[260px] shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-[236px]">
        <header className="sticky top-0 z-20 flex h-16 items-center border-b border-[#d7d9d2] bg-[#f8f8f4]/92 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="grid h-8 w-8 place-items-center rounded-md border border-[#d6d9d1] bg-white text-[#56605a] lg:hidden"
              aria-label="打开导航"
            >
              <Menu size={16} />
            </button>
            <div className="hidden items-center gap-2 text-[11px] text-[#8a8f88] sm:flex">
              <span>材料研发工作区</span>
              <span className="text-[#bfc2bb]">/</span>
              <span className="font-medium text-[#38433d]">{sectionTitles[activeSection]}</span>
            </div>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-9 w-full max-w-[340px] items-center gap-2 rounded-md border border-[#d5d8d0] bg-white px-3 text-left text-[11px] text-[#969a94] transition hover:border-[#bcc1b8] sm:ml-4"
            >
              <Search size={14} />
              <span className="flex-1 truncate">搜索项目、数据集或运行 ID</span>
              <kbd className="hidden items-center gap-0.5 rounded border border-[#e0e2dc] bg-[#f5f6f2] px-1.5 py-0.5 font-mono text-[8px] text-[#8a8f88] sm:flex">
                <Command size={8} />K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "hidden h-8 items-center gap-1.5 rounded-md px-2 text-[9px] font-medium sm:flex",
                apiStatus === "online" ? "text-[#0b7a70]" : "text-[#a66a27]",
              )}
            >
              <i
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  apiStatus === "online" ? "bg-[#0c8f7e]" : "bg-[#c9832f]",
                )}
              />
              API {apiStatus === "online" ? "已连接" : apiStatus === "checking" ? "检查中" : "离线"}
            </span>
            <a
              href="https://github.com/facebookresearch/sam2"
              target="_blank"
              rel="noreferrer"
              className="hidden h-8 items-center gap-1.5 rounded-md px-2 text-[10px] font-medium text-[#697069] hover:bg-white sm:flex"
              aria-label="打开 SAM2 GitHub 仓库"
            >
              <GitFork size={14} />
              SAM2
            </a>
            <button
              type="button"
              onClick={() => notify("帮助中心入口已预留")}
              className="hidden h-8 w-8 place-items-center rounded-md text-[#697069] hover:bg-white sm:grid"
              aria-label="帮助"
            >
              <CircleHelp size={15} />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((open) => !open)}
                className="relative grid h-8 w-8 place-items-center rounded-md text-[#697069] hover:bg-white"
                aria-label="通知"
              >
                <Bell size={15} />
                <i className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full border border-[#f8f8f4] bg-[#c77b31]" />
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-10 w-72 overflow-hidden rounded-lg border border-[#d9dbd4] bg-white shadow-[0_16px_45px_rgba(20,30,25,0.14)]">
                  <div className="flex items-center justify-between border-b border-[#ecece7] px-3 py-2.5">
                    <span className="text-[11px] font-semibold text-[#303b35]">通知</span>
                    <span className="text-[9px] text-[#8c918a]">3 条未读</span>
                  </div>
                  <div className="divide-y divide-[#ecece7]">
                    {[
                      ["运行进度", "RUN-0248 已完成 76%"],
                      ["数据质量", "DS-PEEK-042 校验通过"],
                      ["模型注册", "SAM 2.1 权重版本已锁定"],
                    ].map(([title, text]) => (
                      <div key={title} className="flex gap-2.5 px-3 py-2.5">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded bg-[#edf4f0] text-[#0b796f]">
                          <Check size={11} />
                        </span>
                        <div>
                          <p className="text-[10px] font-medium text-[#3d4742]">{title}</p>
                          <p className="mt-0.5 text-[9px] text-[#848982]">{text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <span className="mx-1 h-5 w-px bg-[#d9dcd4]" />
            <button
              type="button"
              onClick={() => notify("账户菜单已打开")}
              className="flex items-center gap-2 rounded-md p-1 hover:bg-white"
              aria-label="工作区菜单"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#1c473d] text-[9px] font-semibold text-[#b9e3da]">
                <FlaskConical size={13} />
              </span>
              <ChevronDown size={11} className="hidden text-[#777d76] sm:block" />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1540px] px-4 py-6 sm:px-6 lg:px-8">
          <OverviewSection
            runs={runs}
            dashboard={dashboard}
            datasets={datasets}
            decisions={decisions}
            capabilities={capabilities}
            onImport={() => setImportOpen(true)}
            onNewAnalysis={() => setAnalysisOpen(true)}
            onNavigate={navigate}
            notify={notify}
          />
          <StudioSection
            datasets={datasets}
            models={models}
            pipelines={pipelines}
            onExecute={async (payload) => { await startRun(payload); }}
            notify={notify}
          />
          <DatasetsSection
            datasets={datasets}
            annotationTasks={annotationTasks}
            onImport={() => setImportOpen(true)}
            onNewAnalysis={() => setAnalysisOpen(true)}
            onCreateAnnotation={() => setAnnotationOpen(true)}
            onUpdateAnnotation={handleAnnotationUpdate}
            notify={notify}
          />
          <RunsSection
            runs={runs}
            onNewAnalysis={() => setAnalysisOpen(true)}
            onExecute={handleExecute}
            onRetry={handleRetry}
            onCancel={handleCancel}
            notify={notify}
          />
          <ModelsSection
            models={models}
            capabilities={capabilities}
            trainingJobs={trainingJobs}
            experimentCount={experiments.length}
            syntheticExperimentCount={experiments.filter((item) => item.synthetic).length}
            onRegister={() => setModelOpen(true)}
            onTrain={() => setTrainingOpen(true)}
            onRefresh={refreshModeling}
            onPromote={promoteModel}
            notify={notify}
          />
          <PipelinesSection
            pipelines={pipelines}
            onCreate={() => setPipelineOpen(true)}
            onRun={async (pipeline) => {
              const dataset = datasets[0];
              const model = models.find((item) => item.provider === pipeline.provider) ?? models[0];
              if (!dataset || !model) throw new Error("需要至少一个数据集和模型适配器");
              await startRun({
                dataset: dataset.sample,
                model: model.name,
                pipelineId: pipeline.id,
                pipelineName: pipeline.name,
              });
            }}
            notify={notify}
          />
          <DecisionsSection decisions={decisions} onUpdate={handleDecisionUpdate} notify={notify} />

          <footer className="flex flex-col justify-between gap-2 border-t border-[#d5d8d0] py-5 text-[9px] text-[#8b9089] sm:flex-row sm:items-center">
            <span>PolymerScope AI · 材料微观结构智能研发平台</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <FlaskConical size={10} />
                {apiStatus === "online" ? "API 实时数据" : "离线缓存"}
              </span>
              <span>v0.2.0</span>
              <span className="inline-flex items-center gap-1">
                <i className="h-1.5 w-1.5 rounded-full bg-[#0c8f7e]" />
                审计已开启
              </span>
            </div>
          </footer>
        </main>
      </div>

      {importOpen && (
        <ImportDialog
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onImported={async (files) => {
            const dataset = await uploadDataset(files);
            setDatasets(await fetchDatasets());
            setDashboard(await fetchDashboard());
            setApiStatus("online");
            notify(`已导入 ${files.length} 个文件 · ${dataset.id}`);
          }}
        />
      )}
      {analysisOpen && (
        <AnalysisDialog
          open={analysisOpen}
          onClose={() => setAnalysisOpen(false)}
          datasets={datasets}
          models={models}
          pipelines={pipelines}
          onStarted={async (payload) => { await startRun(payload); }}
        />
      )}
      {annotationOpen && (
        <AnnotationDialog
          open={annotationOpen}
          onClose={() => setAnnotationOpen(false)}
          datasets={datasets}
          onCreate={async (payload) => {
            const task = await createAnnotationTask(payload);
            setAnnotationTasks((current) => [task, ...current]);
            notify(`标注任务已创建 · ${task.id}`);
          }}
        />
      )}
      {modelOpen && (
        <ModelDialog
          open={modelOpen}
          onClose={() => setModelOpen(false)}
          onCreate={async (payload) => {
            const model = await createModel(payload);
            setModels((current) => [model, ...current]);
            notify(`模型已注册 · ${model.name}`);
          }}
        />
      )}
      {trainingOpen && (
        <TrainingDialog
          open={trainingOpen}
          onClose={() => setTrainingOpen(false)}
          experiments={experiments}
          onCreate={startTraining}
        />
      )}
      {pipelineOpen && (
        <PipelineDialog
          open={pipelineOpen}
          onClose={() => setPipelineOpen(false)}
          onCreate={async (payload) => {
            const pipeline = await createPipeline(payload);
            setPipelines((current) => [pipeline, ...current]);
            notify(`流水线已创建 · ${pipeline.name}`);
          }}
        />
      )}
      {commandOpen && (
        <CommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          onNavigate={navigate}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-md bg-[#132923] px-3.5 py-2.5 text-[11px] font-medium text-white shadow-[0_16px_45px_rgba(10,25,20,0.28)]">
          <Check size={13} className="text-[#72cfbf]" />
          {toast}
        </div>
      )}
    </div>
  );
}
