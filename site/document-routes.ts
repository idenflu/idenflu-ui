export type DocumentAddress = {path:string; section?:string; playgroundProps?:string};

// Keep the editor's encoded settings through route normalization and lazy page loading.
// Only the targeted editor can validate option names and values against its controls.
const isPlayground = (section?:string) => !!section && /-playground(?:-title)?$/.test(section);

/** The hash owns the document route; its query keeps a shareable section target. */
export function parseDocumentHash(hash:string):DocumentAddress {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?', 2);
  const params = new URLSearchParams(query);
  const section = params.get('section') || undefined;
  const playgroundProps = isPlayground(section) && params.get('props');
  return {
    path:path.replace(/\/+$/, '') || 'overview',
    ...(section ? {section} : {}),
    ...(playgroundProps ? {playgroundProps} : {}),
  };
}

export function documentHref(path:string, section?:string, playgroundProps?:string) {
  if (!section) return `#/${path}`;
  const params = new URLSearchParams({section});
  if (isPlayground(section) && playgroundProps) params.set('props',playgroundProps);
  return `#/${path}?${params}`;
}

/**
 * Numbered section IDs stay stable for shared links. When an explicit ID already uses
 * a generated name, such as an example kept at its old address, that element keeps
 * the name and the colliding heading gets a suffix instead of renumbering every later
 * section.
 */
export function uniqueSectionId(candidate:string, heading:unknown, root:{getElementById(id:string):unknown}) {
  let id = candidate;
  for (let suffix = 2; root.getElementById(id) && root.getElementById(id) !== heading; suffix += 1) {
    id = `${candidate}-${suffix}`;
  }
  return id;
}

export type DocumentSection = {id:string; title:string};
export function groupDocumentSections(sections:DocumentSection[]) {
  // Usage guidance stays between the first example and the others, as in the document.
  const groups = [
    {title:'사용법', sections:[] as DocumentSection[]},
    {title:'React API', sections:[] as DocumentSection[]},
    {title:'동작과 스타일', sections:[] as DocumentSection[]},
    {title:'코드', sections:[] as DocumentSection[]},
  ];
  for (const section of sections) {
    const title = section.title;
    const index = /React 사용 예시/.test(title) ? 3
      : /속성|타입|이벤트|API/.test(title) || section.id === 'data-grid-toolbar-title' ? 1
      : /키보드|스타일|동작[· ]|접근성|재사용 후보/.test(title) ? 2 : 0;
    groups[index].sections.push(section);
  }
  return groups.filter(group => group.sections.length);
}

export type MovedAddress = {route:string; section:string};
// Business flows once had a pattern and a section of the Templates document each. One template document replaced both.
// These are former addresses, not the list of templates: a new template has none and is not added here.
const flowTemplates = ["approvals", "jobs", "excel-import", "notifications", "advanced-search", "calendar", "support", "reservations", "surveys", "quotes", "inspections", "attendance"];
const documentedTemplates = ["dashboard", "members", "orders", "permissions", "contracts", ...flowTemplates];
/** Sections that moved to another document, keyed by the address they were shared at. */
export const movedSections:Partial<Record<string, MovedAddress>> = {
  // The Migration document repeated part of the changelog, so its examples lead to the components.
  "migration/badge-compat": { route: "components/badge", section: "badge-anchor" },
  "migration/chip-migration": { route: "components/chips", section: "chip-status" },
  "migration/grid-migration": { route: "components/grid", section: "grid-container-columns" },
  "migration/avatar-shape-migration": { route: "components/avatar", section: "avatar-square" },
  "components/badge/badge-compat": { route: "components/badge", section: "badge-anchor" },
  "components/badge/badge-anchor-compat": { route: "components/badge", section: "badge-anchor" },
  "components/chips/chip-migration": { route: "components/chips", section: "chip-status" },
  "components/grid/grid-migration": { route: "components/grid", section: "grid-container-columns" },
  // The pattern's search example; its other sections are all in the situations example.
  "patterns/empty-state/doc-patterns-empty-state-section-2": { route: "components/empty-state", section: "empty-state-announce" },
  // Usage guidance moved up to follow the first example.
  "components/data-grid/doc-components-data-grid-section-10": { route: "components/data-grid", section: "data-grid-usage" },
  "components/drawer/doc-components-drawer-section-4": { route: "components/drawer", section: "drawer-usage" },
  "patterns/overview/patterns-overview-states": { route: "patterns/overview", section: "patterns-overview-list" },
  "components/badge/workflow-status-badges": { route: "components/chips", section: "workflow-status-chips" },
  "components/chips/doc-components-chips-section-8": { route: "components/chips", section: "chip-sizes" },
  "components/badge/badge-sizes": { route: "components/chips", section: "chip-sizes" },
  "components/badge/badge-size-inheritance": { route: "components/chips", section: "chip-size-inheritance" },
  "components/badge/doc-components-badge-section-6": { route: "components/chips", section: "chip-status" },
  "components/badge/doc-components-badge-section-7": { route: "components/chips", section: "chip-variants" },
  "components/badge/doc-components-badge-section-12": { route: "components/chips", section: "chip-category" },
  // Form documents joined into four. Their second numbered section was the copy code.
  "patterns/form/basic/doc-patterns-form-basic-section-1": { route: "patterns/form/basic", section: "form-basic" },
  "patterns/form/basic/doc-patterns-form-basic-section-2": { route: "patterns/form/basic", section: "form-basic-code" },
  "patterns/form/project/doc-patterns-form-project-section-1": { route: "patterns/form/project", section: "form-project" },
  "patterns/form/project/doc-patterns-form-project-section-2": { route: "patterns/form/project", section: "form-project-code" },
  "patterns/form/profile/doc-patterns-form-profile-section-2": { route: "patterns/form/basic", section: "form-profile-code" },
  "patterns/form/preferences/doc-patterns-form-preferences-section-2": { route: "patterns/form/basic", section: "form-preferences-code" },
  "patterns/form/states/doc-patterns-form-states-section-2": { route: "patterns/form/basic", section: "form-states-code" },
  "patterns/form/password/doc-patterns-form-password-section-2": { route: "patterns/form/project", section: "form-password-code" },
  "patterns/form/booking/doc-patterns-form-booking-section-2": { route: "patterns/form/project", section: "form-booking-code" },
  "patterns/form/inquiry/doc-patterns-form-inquiry-section-2": { route: "patterns/files", section: "form-inquiry-code" },
  "patterns/form/booking/booking-components": { route: "patterns/form/project", section: "form-project-usage" },
  "patterns/form/states/form-save-pending": { route: "patterns/save-form", section: "form-save-pending" },
  ...Object.fromEntries(documentedTemplates.map(id => [`templates/template-${id}`, { route: `templates/${id}`, section: `${id}-example` }])),
};
/** Documents that are gone, with the section that covers the whole document now. */
export const movedDocuments:Partial<Record<string, MovedAddress>> = {
  "patterns/empty-state": { route: "components/empty-state", section: "empty-state-situations" },
  migration: { route: "installation", section: "installation-migration" },
  "patterns/form/profile": { route: "patterns/form/basic", section: "form-profile" },
  "patterns/form/preferences": { route: "patterns/form/basic", section: "form-preferences" },
  "patterns/form/states": { route: "patterns/form/basic", section: "form-states" },
  "patterns/form/password": { route: "patterns/form/project", section: "form-password" },
  "patterns/form/booking": { route: "patterns/form/project", section: "form-booking" },
  "patterns/form/inquiry": { route: "patterns/files", section: "form-inquiry" },
};
/** Documents that only changed their address. Their sections kept their IDs. */
export const renamedDocuments:Partial<Record<string, string>> =
  Object.fromEntries(flowTemplates.map(id => [`patterns/${id}`, `templates/${id}`]));

/**
 * Where a former address leads: a moved section first, then the section that replaced the
 * whole document. A renamed document keeps the requested section, or opens at its top without one.
 * path is the address as requested and canonicalPath its resolved alias.
 */
export function movedAddress(path:string, canonicalPath:string, section?:string):{route:string; section?:string} | undefined {
  const address = section?.replace(/-title$/, '') ?? '';
  const renamed = renamedDocuments[canonicalPath];
  if (renamed) return address ? {route:renamed, section:address} : {route:renamed};
  return movedSections[`${path}/${address}`]
    ?? movedSections[`${canonicalPath}/${address}`]
    ?? movedDocuments[path]
    ?? movedDocuments[canonicalPath];
}
