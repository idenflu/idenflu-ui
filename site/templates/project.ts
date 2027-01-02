import { templateFiles } from "../dist/template-files";
import type { SurfaceStyle } from "../surface";
import type { ThemeSettings } from "../theme-editor/settings";
import type { TemplateId } from "./catalog";
import { enhancedProject, projectName, surfaceProject, themedProject, withSurface, type ProjectFiles } from "./theme";
import { createZip } from "./zip";

// One file per template: opening the page downloads none of them.
const loaders: Record<TemplateId, () => Promise<{ default: ProjectFiles }>> = templateFiles;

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
