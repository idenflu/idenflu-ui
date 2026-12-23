import { isProjectListPage, pageInfo, type WorkspacePage, type WorkspaceTab } from './layout-workspace-data';
import type { WorkspaceLayout } from './layout-variants';

// The hash names only the active screen; the open tab set is per-browser-tab state kept in sessionStorage.
const pageSlugs:Record<WorkspacePage,string>={
  home:'dashboard',
  projects:'projects',
  'active-projects':'projects/active',
  reviews:'projects/reviews',
  completed:'projects/completed',
  'master-detail':'projects/browse',
  members:'members',
  'role-management':'roles',
  conveyors:'equipment/conveyors',
  'conveyor-registration':'equipment/conveyors/new',
  inspections:'equipment/inspections',
  settings:'settings',
  notifications:'settings/notifications',
  'vertical-settings':'settings/tabs',
};
// Each layout keeps its own screens; the sidebar sample keeps the key it has always used.
const storageKey=(layout:WorkspaceLayout)=>layout==='sidebar'?'nova-workspace-tabs':`nova-workspace-tabs:${layout}`;
const visibilityKey=(layout:WorkspaceLayout)=>`${storageKey(layout)}:visible`;

export const defaultWorkspaceTabs:WorkspaceTab[]=[{key:'home',page:'home'},{key:'projects',page:'projects'}];
export const defaultWorkspaceTabKey='projects';
export type WorkspaceRoute={kind:'default'}|{kind:'tab';tab:WorkspaceTab}|{kind:'unknown';path:string};

export function workspaceTabHash(tab:WorkspaceTab):string{
  if(tab.page==='not-found')return `#/${tab.path??''}`;
  return `#/${tab.page==='project-detail'?`projects/${encodeURIComponent(tab.projectId??'')}`:pageSlugs[tab.page]}`;
}

// A route that names nothing becomes a not-found tab that keeps the requested address visible for correction.
export function notFoundWorkspaceTab(path:string,projectId?:string):WorkspaceTab{
  return {key:`missing:${path}`,page:'not-found',path,...(projectId?{projectId}:{})};
}

export function parseWorkspaceHash(hash:string):WorkspaceRoute{
  const path=hash.replace(/^#\/?/,'').replace(/\/+$/,'');
  if(!path)return {kind:'default'};
  const page=(Object.keys(pageSlugs) as WorkspacePage[]).find(key=>pageSlugs[key]===path);
  if(page)return {kind:'tab',tab:{key:page,page}};
  const project=/^projects\/([^/]+)$/.exec(path);
  if(project){
    let id=project[1];
    try{id=decodeURIComponent(id);}catch{/* Keep the raw segment; the caller reports it as missing. */}
    return {kind:'tab',tab:{key:`project:${id}`,page:'project-detail',projectId:id}};
  }
  return {kind:'unknown',path};
}

const isWorkspaceTab=(value:unknown):value is WorkspaceTab=>{
  if(!value||typeof value!=='object')return false;
  const tab=value as Partial<WorkspaceTab>;
  if(typeof tab.key!=='string')return false;
  if(tab.page==='project-detail')return typeof tab.projectId==='string'&&(tab.origin===undefined||isProjectListPage(tab.origin));
  if(tab.page==='not-found')return typeof tab.path==='string';
  return typeof tab.page==='string'&&tab.page in pageInfo;
};

export function readStoredWorkspaceTabs(layout:WorkspaceLayout='sidebar'):{tabs:WorkspaceTab[];active:string}|null{
  try{
    const raw=sessionStorage.getItem(storageKey(layout));
    if(!raw)return null;
    const parsed=JSON.parse(raw) as {tabs?:unknown;active?:unknown};
    if(!Array.isArray(parsed.tabs)||typeof parsed.active!=='string')return null;
    const tabs=parsed.tabs.filter(isWorkspaceTab);
    if(!tabs.some(tab=>tab.page==='home'))tabs.unshift({key:'home',page:'home'});
    return {tabs,active:parsed.active};
  }catch{return null;}
}

type ProjectRef={id:string};
const projectsTab:WorkspaceTab={key:'projects',page:'projects'};
const withTab=(tabs:WorkspaceTab[],tab:WorkspaceTab)=>tabs.some(item=>item.key===tab.key)?tabs:[...tabs,tab];

// Resolves a route against the open tabs: unknown screens and missing projects open a not-found tab at the requested address.
export function resolveWorkspaceRoute(route:WorkspaceRoute,tabs:WorkspaceTab[],projects:readonly ProjectRef[]):{tabs:WorkspaceTab[];active:string}{
  if(route.kind==='default')return {tabs:withTab(tabs,projectsTab),active:defaultWorkspaceTabKey};
  const tab=route.kind==='unknown'
    ?notFoundWorkspaceTab(route.path)
    :route.tab.page==='project-detail'&&!projects.some(project=>project.id===route.tab.projectId)
      ?notFoundWorkspaceTab(`projects/${route.tab.projectId}`,route.tab.projectId)
      :route.tab;
  return {tabs:withTab(tabs,tab),active:tab.key};
}

// Sample data restarts on reload while the tab set survives; a detail tab for a project
// created before the reload would otherwise reopen with no content.
export function withoutMissingProjectTabs(tabs:readonly WorkspaceTab[],projects:readonly ProjectRef[]):WorkspaceTab[]{
  return tabs.filter(tab=>tab.page!=='project-detail'||projects.some(project=>project.id===tab.projectId));
}

/** Restores the stored tabs for freshly loaded projects; the hash, when present, picks the active screen. */
export function restoreWorkspaceTabs(hash:string,projects:readonly ProjectRef[],layout:WorkspaceLayout='sidebar'):{tabs:WorkspaceTab[];active:string}{
  const stored=readStoredWorkspaceTabs(layout)??{tabs:defaultWorkspaceTabs,active:defaultWorkspaceTabKey};
  const tabs=withoutMissingProjectTabs(stored.tabs,projects);
  if(hash)return resolveWorkspaceRoute(parseWorkspaceHash(hash),tabs,projects);
  return {tabs:withTab(tabs,projectsTab),active:tabs.some(tab=>tab.key===stored.active)?stored.active:defaultWorkspaceTabKey};
}

export function storeWorkspaceTabs(tabs:readonly WorkspaceTab[],active:string,layout:WorkspaceLayout='sidebar'){
  try{sessionStorage.setItem(storageKey(layout),JSON.stringify({tabs,active}));}catch{/* Private mode or blocked storage keeps the in-memory tabs only. */}
}

/** The sidebar sample always shows work tabs; the other layouts start without them until the reader turns them on. */
export function readWorkTabsVisible(layout:WorkspaceLayout):boolean{
  if(layout==='sidebar')return true;
  try{return sessionStorage.getItem(visibilityKey(layout))==='true';}catch{return false;}
}

export function storeWorkTabsVisible(layout:WorkspaceLayout,visible:boolean){
  try{sessionStorage.setItem(visibilityKey(layout),String(visible));}catch{/* The choice then lasts until the next load. */}
}

/**
 * The screens to keep while work tabs are hidden. Menu pages stay mounted so their search conditions and
 * unsaved input survive a visit elsewhere; a detail or not-found screen holds nothing to restore.
 */
export function screensWithoutTabs(tabs:readonly WorkspaceTab[],active:string):WorkspaceTab[]{
  return tabs.filter(tab=>tab.key===active||(tab.page!=='project-detail'&&tab.page!=='not-found'));
}

/** History state for a screen. The address names only the project, so the list it was opened from travels here. */
export const workspaceRouteState=(tab:WorkspaceTab)=>tab.origin?{origin:tab.origin}:null;

export function withRouteOrigin(route:WorkspaceRoute,state:unknown):WorkspaceRoute{
  const origin=state&&typeof state==='object'?(state as {origin?:unknown}).origin:undefined;
  return route.kind==='tab'&&route.tab.page==='project-detail'&&isProjectListPage(origin)
    ?{kind:'tab',tab:{...route.tab,origin}}
    :route;
}
