import * as React from "react";
import { createRoot } from "react-dom/client";
import { CodeBlockHighlightContext } from "@idenflu/idf-ui-react";
import { usePreferences } from "./controls";
import { DocumentShell, notFoundRouteId, useDocumentRoute } from "./shell";
import { DocumentNotFound, LayoutNotFound } from "./not-found";
import { isWorkspaceLayout } from "./layout-variants";
import { ExampleWrapProvider } from "./components/ExampleFrame";
import { OverviewPage } from "./pages/getting-started/overview/page";

// Keep the existing shell mounted until the new page can handle heading focus,
// section links and history restoration. Cache only successful imports.
type DocumentView = React.ComponentType<{ route: string; section?: string }>;
const modules = {
  "foundations/tokens": async () => (await import("./pages/foundations/tokens/page")).DesignTokensDemos,
  playground: async () => (await import("./pages/getting-started/playground/page")).PlaygroundPage,
  templates: async () => (await import("./pages/templates/overview/page")).TemplatesPage,
  "theme-editor": async () => (await import("./pages/getting-started/theme-editor/page")).ThemeEditorPage,
  examples: async () => (await import("./document-content")).default,
};
type Bundle = keyof typeof modules;
function bundleFor(route: string): Bundle | null {
  if (route === "overview" || route === notFoundRouteId) return null;
  return route in modules ? (route as Bundle) : "examples";
}

function Loading({ failed }: { failed: boolean }) {
  return failed
    ? <p role="alert">문서를 불러오지 못했습니다. <button type="button" onClick={() => location.reload()}>새로고침</button></p>
    : <p role="status">문서를 불러오는 중입니다.</p>;
}

function DocumentationApp() {
  const current = useDocumentRoute();
  const [pages, setPages] = React.useState<Partial<Record<Bundle, DocumentView>>>({});
  const [failed, setFailed] = React.useState<Bundle | null>(null);
  const requested = bundleFor(current.route);
  const [visible, setVisible] = React.useState(current);
  React.useEffect(() => {
    if (!requested || pages[requested]) {
      setVisible(current);
      return;
    }
    let active = true;
    modules[requested]().then(Page => {
      if (active) setPages(values => ({ ...values, [requested]: Page }));
    }).catch(() => { if (active) setFailed(requested); });
    return () => { active = false; };
  }, [current, requested, pages]);
  const shown = !requested || pages[requested] ? current : visible;
  const key = bundleFor(shown.route);
  const Page = key ? pages[key] : shown.route === notFoundRouteId ? DocumentNotFound : OverviewPage;
  if (requested && failed === requested) return <Loading failed />;
  if (!Page) return <Loading failed={false} />;
  return (
    <DocumentShell current={shown}>
      <ExampleWrapProvider key={shown.route}>
        <Page route={shown.route} section={shown.section} />
      </ExampleWrapProvider>
    </DocumentShell>
  );
}

function SiteCodeStyle({ children }: { children: React.ReactNode }) {
  const { codeHighlight } = usePreferences();
  return <CodeBlockHighlightContext.Provider value={codeHighlight}>{children}</CodeBlockHighlightContext.Provider>;
}

const root = createRoot(document.getElementById("root")!);
const parameters = new URLSearchParams(location.search);
const layout = parameters.get("layout");
const template = parameters.get("template");
function render(view: React.ReactNode) {
  root.render(<SiteCodeStyle>{view}</SiteCodeStyle>);
}
if (template !== null) {
  render(<Loading failed={false} />);
  import("./templates/runtime").then(({ loadTemplate }) => loadTemplate(template)).then(render)
    .catch(() => render(<Loading failed />));
} else if (isWorkspaceLayout(layout)) {
  render(<Loading failed={false} />);
  import("./layout-samples").then(({ WorkspaceLayoutSample }) => render(<WorkspaceLayoutSample layout={layout} />))
    .catch(() => render(<Loading failed />));
} else {
  render(layout === null ? <DocumentationApp /> : <LayoutNotFound layout={layout} />);
}
