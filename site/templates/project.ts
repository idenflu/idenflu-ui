import type { TemplateId } from "./catalog";
import { createZip } from "./zip";

export type ProjectFiles = Readonly<Record<string, string>>;

// One file per template: opening the page downloads none of them.
const loaders: Record<TemplateId, () => Promise<{ default: ProjectFiles }>> = {
  dashboard: () => import("../dist/template-dashboard.json"),
  members: () => import("../dist/template-members.json"),
  orders: () => import("../dist/template-orders.json"),
  permissions: () => import("../dist/template-permissions.json"),
  contracts: () => import("../dist/template-contracts.json"),
};

export const loadProject = async (id: TemplateId) => (await loaders[id]()).default;

export async function downloadProject(id: TemplateId) {
  const folder = `idenflu-template-${id}`;
  const url = URL.createObjectURL(new Blob([createZip(folder, await loadProject(id))], { type: "application/zip" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${folder}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}
