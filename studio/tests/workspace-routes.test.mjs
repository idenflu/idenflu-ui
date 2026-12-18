import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { requirePackage } from '../scripts/runtime.mjs';
const { build } = requirePackage('esbuild');

// The routes read sample data that also defines menu JSX; only the data and routing logic run here.
const stubUI = {name:'stub-ui', setup(context) {
  context.onResolve({filter:/^(react|react\/jsx-runtime|@idenflu\/idf-ui-react)$/}, args => ({path:args.path, namespace:'stub-ui'}));
  context.onLoad({filter:/.*/, namespace:'stub-ui'}, () => ({contents:'export const createElement=()=>null,Fragment=null,jsx=()=>null,jsxs=()=>null,Icon=()=>null;', loader:'js'}));
}};
const studio = fileURLToPath(new URL('..', import.meta.url));
const bundled = await build({
  stdin:{contents:"export * from './layout-workspace-routes'; export { initialProjects } from './layout-workspace-data';", resolveDir:studio, loader:'ts'},
  bundle:true, write:false, format:'esm', platform:'node', target:'es2020', plugins:[stubUI], logLevel:'silent',
});
const routes = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const {initialProjects, parseWorkspaceHash, resolveWorkspaceRoute, restoreWorkspaceTabs, storeWorkspaceTabs, workspaceTabHash} = routes;

const storage = new Map();
globalThis.sessionStorage = {getItem:key => storage.get(key) ?? null, setItem:(key, value) => storage.set(key, String(value))};
beforeEach(() => storage.clear());

const keys = state => state.tabs.map(tab => tab.key);
const validProject = initialProjects[2].id;
// A project created in the sample before reloading; the sample data does not contain it.
const createdProject = `PRJ-${String(initialProjects.length + 100)}`;
const createdTab = {key:`project:${createdProject}`, page:'project-detail', projectId:createdProject};
const validTab = {key:`project:${validProject}`, page:'project-detail', projectId:validProject};
const home = {key:'home', page:'home'}, projects = {key:'projects', page:'projects'};

test('reloading on the project list drops the created project tab and keeps valid tabs and the address', () => {
  assert.equal(initialProjects.some(project => project.id === createdProject), false);
  storeWorkspaceTabs([home, projects, createdTab, validTab], 'projects');
  const restored = restoreWorkspaceTabs('#/projects', initialProjects);
  assert.deepEqual(keys(restored), ['home', 'projects', validTab.key]);
  assert.equal(restored.active, 'projects');
  assert.equal(workspaceTabHash(restored.tabs.find(tab => tab.key === restored.active)), '#/projects');
});

test('a stored active detail tab that no longer exists falls back to the project list on the plain URL', () => {
  storeWorkspaceTabs([home, projects, createdTab], createdTab.key);
  const restored = restoreWorkspaceTabs('', initialProjects);
  assert.deepEqual(keys(restored), ['home', 'projects']);
  assert.equal(restored.active, 'projects');
  storeWorkspaceTabs([home, validTab], validTab.key);
  const valid = restoreWorkspaceTabs('', initialProjects);
  assert.deepEqual(keys(valid), ['home', validTab.key, 'projects'], 'the dashboard stays pinned and the list is reopened');
  assert.equal(valid.active, validTab.key);
});

test('direct entry, reload and history navigation to a missing project open a recoverable not-found tab', () => {
  storeWorkspaceTabs([home, projects, createdTab], createdTab.key);
  const direct = restoreWorkspaceTabs(`#/projects/${createdProject}`, initialProjects);
  const missing = direct.tabs.find(tab => tab.key === direct.active);
  assert.equal(missing.page, 'not-found');
  assert.equal(missing.projectId, createdProject);
  assert.equal(workspaceTabHash(missing), `#/projects/${createdProject}`, 'the active tab keeps the requested address');
  assert.equal(direct.tabs.some(tab => tab.page === 'project-detail'), false, 'no empty detail tab remains');
  // Back or forward to the same address while the tabs are open resolves the same way.
  const back = resolveWorkspaceRoute(parseWorkspaceHash(`#/projects/${createdProject}`), [home, projects], initialProjects);
  assert.equal(back.active, missing.key);
  const forward = resolveWorkspaceRoute(parseWorkspaceHash(`#/projects/${validProject}`), back.tabs, initialProjects);
  assert.equal(forward.active, validTab.key);
  assert.deepEqual(keys(forward), ['home', 'projects', missing.key, validTab.key]);
});

test('missing storage and malformed entries restore the default tabs', () => {
  assert.deepEqual(restoreWorkspaceTabs('', initialProjects), {tabs:[home, projects], active:'projects'});
  storage.set('nova-workspace-tabs', JSON.stringify({tabs:[{key:'project:x', page:'project-detail'}, projects], active:'project:x'}));
  assert.deepEqual(restoreWorkspaceTabs('', initialProjects), {tabs:[home, projects], active:'projects'});
});
