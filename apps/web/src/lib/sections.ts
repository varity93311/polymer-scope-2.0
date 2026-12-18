import {
  Boxes,
  ChartNoAxesCombined,
  Database,
  FlaskConical,
  Gauge,
  ScanSearch,
  Sparkles,
} from "lucide-react";
import type { WorkspaceSection } from "@/lib/types";

export const workspaceSections = [
  { id: "overview" as WorkspaceSection, label: "总览", icon: Gauge },
  { id: "studio" as WorkspaceSection, label: "图像工作台", icon: ScanSearch },
  { id: "datasets" as WorkspaceSection, label: "数据集", icon: Database },
  { id: "runs" as WorkspaceSection, label: "实验与运行", icon: FlaskConical },
  { id: "models" as WorkspaceSection, label: "模型注册", icon: Boxes },
  { id: "pipelines" as WorkspaceSection, label: "流水线", icon: ChartNoAxesCombined },
  { id: "decisions" as WorkspaceSection, label: "决策中心", icon: Sparkles },
];

export const sectionTitles: Record<WorkspaceSection, string> = {
  overview: "总览",
  studio: "图像工作台",
  datasets: "数据集",
  runs: "实验与运行",
  models: "模型注册",
  pipelines: "流水线",
  decisions: "决策中心",
};
