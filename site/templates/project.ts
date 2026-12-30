import type { SurfaceStyle } from "../surface";
import type { ThemeSettings } from "../theme-editor/settings";
import type { TemplateId } from "./catalog";
import { enhancedProject, projectName, surfaceProject, themedProject, withSurface, type ProjectFiles } from "./theme";
import { createZip } from "./zip";

// One file per template: opening the page downloads none of them.
const loaders: Record<TemplateId, () => Promise<{ default: ProjectFiles }>> = {
  dashboard: () => import("../dist/template-dashboard.json"),
  members: () => import("../dist/template-members.json"),
  orders: () => import("../dist/template-orders.json"),
  permissions: () => import("../dist/template-permissions.json"),
  contracts: () => import("../dist/template-contracts.json"),
  approvals: () => import("../dist/template-approvals.json"),
  jobs: () => import("../dist/template-jobs.json"),
  "excel-import": () => import("../dist/template-excel-import.json"),
  notifications: () => import("../dist/template-notifications.json"),
  "advanced-search": () => import("../dist/template-advanced-search.json"),
  calendar: () => import("../dist/template-calendar.json"),
  support: () => import("../dist/template-support.json"),
  reservations: () => import("../dist/template-reservations.json"),
  surveys: () => import("../dist/template-surveys.json"),
  quotes: () => import("../dist/template-quotes.json"),
  inspections: () => import("../dist/template-inspections.json"),
  attendance: () => import("../dist/template-attendance.json"),
  settlement: () => import("../dist/template-settlement.json"),
  budget: () => import("../dist/template-budget.json"),
  cms: () => import("../dist/template-cms.json"),
  sales: () => import("../dist/template-sales.json"),
  audit: () => import("../dist/template-audit.json"),
  projects: () => import("../dist/template-projects.json"),
  assets: () => import("../dist/template-assets.json"),
  settings: () => import("../dist/template-settings.json"),
};

/** The files of a template as they are, or with the edited theme and the chosen surface style in them. */
export async function loadProject(id: TemplateId, settings: ThemeSettings | null = null, surface: SurfaceStyle | null = null, layout?: { radius: number }) {
  const files = (await loaders[id]()).default;
  const theme = withSurface(settings, surface);
  const project = theme ? themedProject(files, theme) : surface ? surfaceProject(files, surface) : files;
  return layout ? enhancedProject(project, theme ? null : layout.radius) : project;
}

export async function downloadProject(id: TemplateId, settings: ThemeSettings | null = null, surface: SurfaceStyle | null = null, layout?: { radius: number }) {
  const folder = projectName(id, settings, surface, !!layout);
  const url = URL.createObjectURL(new Blob([createZip(folder, await loadProject(id, settings, surface, layout))], { type: "application/zip" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${folder}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}
