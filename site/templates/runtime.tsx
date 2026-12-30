import * as React from "react";
import { ButtonLink } from "@idenflu/idf-ui-react";
import type { SurfaceStyle } from "../surface";
import { followTheme } from "../theme-editor/live-theme";
import { parseThemeSettings, themeAttributes, type ThemeSettings } from "../theme-editor/settings";
import { templates, type Template, type TemplateId } from "./catalog";
import { connectFrame } from "./frame";
import { EnhancedLayout } from "./shared/AppFrame";
import { useTemplateRadius } from "./use-template-radius";
import { ScreenLink } from "./shared/hooks";
import { requestedSurface, requestedTheme, templateAddress, templateThemeCss, withSurface } from "./theme";

const apps: Record<TemplateId, () => Promise<{ App: React.ComponentType }>> = {
  dashboard: () => import("./dashboard/App"),
  members: () => import("./members/App"),
  orders: () => import("./orders/App"),
  permissions: () => import("./permissions/App"),
  contracts: () => import("./contracts/App"),
  approvals: () => import("./approvals/App"),
  jobs: () => import("./jobs/App"),
  "excel-import": () => import("./excel-import/App"),
  notifications: () => import("./notifications/App"),
  "advanced-search": () => import("./advanced-search/App"),
  calendar: () => import("./calendar/App"),
  support: () => import("./support/App"),
  reservations: () => import("./reservations/App"),
  surveys: () => import("./surveys/App"),
  quotes: () => import("./quotes/App"),
  inspections: () => import("./inspections/App"),
  attendance: () => import("./attendance/App"),
  settlement: () => import("./settlement/App"),
  budget: () => import("./budget/App"),
  cms: () => import("./cms/App"),
  sales: () => import("./sales/App"),
  audit: () => import("./audit/App"),
  projects: () => import("./projects/App"),
  assets: () => import("./assets/App"),
  settings: () => import("./settings/App"),
};

/** The CSS each screen has in a download. Like the screen itself, only the opened one is loaded. */
const styles: Record<TemplateId, () => Promise<{ default: { css: string } }>> = {
  dashboard: () => import("../dist/template-styles-dashboard.json"),
  members: () => import("../dist/template-styles-members.json"),
  orders: () => import("../dist/template-styles-orders.json"),
  permissions: () => import("../dist/template-styles-permissions.json"),
  contracts: () => import("../dist/template-styles-contracts.json"),
  approvals: () => import("../dist/template-styles-approvals.json"),
  jobs: () => import("../dist/template-styles-jobs.json"),
  "excel-import": () => import("../dist/template-styles-excel-import.json"),
  notifications: () => import("../dist/template-styles-notifications.json"),
  "advanced-search": () => import("../dist/template-styles-advanced-search.json"),
  calendar: () => import("../dist/template-styles-calendar.json"),
  support: () => import("../dist/template-styles-support.json"),
  reservations: () => import("../dist/template-styles-reservations.json"),
  surveys: () => import("../dist/template-styles-surveys.json"),
  quotes: () => import("../dist/template-styles-quotes.json"),
  inspections: () => import("../dist/template-styles-inspections.json"),
  attendance: () => import("../dist/template-styles-attendance.json"),
  settlement: () => import("../dist/template-styles-settlement.json"),
  budget: () => import("../dist/template-styles-budget.json"),
  cms: () => import("../dist/template-styles-cms.json"),
  sales: () => import("../dist/template-styles-sales.json"),
  audit: () => import("../dist/template-styles-audit.json"),
  projects: () => import("../dist/template-styles-projects.json"),
  assets: () => import("../dist/template-styles-assets.json"),
  settings: () => import("../dist/template-styles-settings.json"),
};

/**
 * A downloaded project has only the package styles and its own CSS. Turning off the documentation
 * CSS keeps the preview the same; without this, docs rules could hide a style the project lacks.
 */
function useTemplateStyles(css: string) {
  React.useLayoutEffect(() => {
    const docs = [...document.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
      'link[rel="stylesheet"][href*="docs-dist/docs"], style[data-vite-dev-id*="/site/"]',
    )];
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    for (const sheet of docs) sheet.media = "not all";
    return () => {
      style.remove();
      for (const sheet of docs) sheet.media = "";
    };
  }, [css]);
}

/**
 * 화면 조정 writes its values on the root element, above every stylesheet. A downloaded project has
 * none of them, so they are taken off here and the reader's saved values stay as they are.
 */
function usePackageValues() {
  React.useLayoutEffect(() => {
    const root = document.documentElement;
    const clean = () => {
      for (const name of [...root.style])
        // The package's Dialog keeps the scrollbar width here while it is open.
        if (name.startsWith("--ids-") && !name.startsWith("--ids-scroll-lock-")) root.style.removeProperty(name);
    };
    clean();
    const observer = new MutationObserver(clean);
    observer.observe(root, { attributes: true, attributeFilter: ["style"] });
    return () => observer.disconnect();
  }, []);
}

/** The exported CSS and attributes, placed as in a download: after the package, before the screen's own CSS. */
function useTheme(settings: ThemeSettings | null, surface: SurfaceStyle | null, enhanced: boolean) {
  const radius = useTemplateRadius();
  const sheet = React.useRef<HTMLStyleElement>(null);
  React.useLayoutEffect(() => {
    const style = document.createElement("style");
    document.head.append(style);
    sheet.current = style;
    return () => style.remove();
  }, []);
  React.useLayoutEffect(() => {
    if (!sheet.current) return;
    const style = sheet.current;
    const theme = withSurface(settings, surface);
    const attributes = Object.entries(theme ? themeAttributes(theme) : surface ? { "data-surface-style": surface } : {});
    if (theme) style.textContent = templateThemeCss(theme);
    else if (enhanced) style.textContent = `:root { --ids-control-radius: ${radius}px; }`;
    for (const [name, value] of attributes) document.documentElement.setAttribute(name, value);
    return () => {
      style.textContent = "";
      for (const [name] of attributes) document.documentElement.removeAttribute(name);
    };
  }, [settings, surface, enhanced, radius]);
}

type ViewProps = Pick<Template, "id" | "title"> & {
  App: React.ComponentType;
  css: string;
  theme: ThemeSettings | null;
  follow: string | null;
  requested: SurfaceStyle | null;
  initialEnhanced: boolean;
};
function TemplateView({ App, id, title, css, theme, follow, requested, initialEnhanced }: ViewProps) {
  const [settings, setSettings] = React.useState(theme);
  const [enhanced, setEnhanced] = React.useState(initialEnhanced);
  const [surface, setSurface] = React.useState(requested);
  const [frame] = React.useState(connectFrame);
  usePackageValues();
  useTheme(settings, surface, enhanced);
  useTemplateStyles(css);
  const name = settings?.name;
  React.useEffect(() => { document.title = `${title}${name ? ` · ${name} 테마` : ""} — Idenflu UI 템플릿`; }, [title, name]);
  React.useEffect(() => frame?.start((text, style, nextEnhanced) => {
    setEnhanced(nextEnhanced);
    const result = text === null ? null : parseThemeSettings(text);
    if (!result || "settings" in result) setSettings(result && result.settings);
    setSurface(style);
  }), [frame]);
  React.useEffect(() => follow === null ? undefined : followTheme(follow, (next) => {
    setSettings(next);
    // A reload opens the theme shown last, on the same screen.
    history.replaceState(history.state, "", templateAddress(id, next, follow, requested, enhanced) + location.hash);
  }), [id, follow, requested, enhanced]);
  return <ScreenLink value={frame?.link ?? null}><EnhancedLayout.Provider value={enhanced}><App /></EnhancedLayout.Provider></ScreenLink>;
}

function ThemeNotRead({ id, title, reason }: Pick<Template, "id" | "title"> & { reason: string }) {
  React.useEffect(() => { document.title = "테마를 적용하지 못했습니다 — Idenflu UI"; }, []);
  return (
    <main className="site-not-found-page" aria-labelledby="template-theme-error-title">
      <section className="site-not-found">
        <p className="doc-kicker">{title}</p>
        <h1 id="template-theme-error-title">테마를 적용하지 못했습니다</h1>
        <p>주소에 든 테마 설정을 읽을 수 없습니다. {reason}</p>
        <div className="site-not-found-links">
          <ButtonLink variant="outline" href={templateAddress(id, null)}>기본 테마로 열기</ButtonLink>
          <ButtonLink variant="outline" href="./index.html#/theme-editor">Theme editor</ButtonLink>
        </div>
      </section>
    </main>
  );
}

function TemplateNotFound({ requested }: { requested: string }) {
  React.useEffect(() => { document.title = "템플릿을 찾을 수 없습니다 — Idenflu UI"; }, []);
  return (
    <main className="site-not-found-page" aria-labelledby="template-not-found-title">
      <section className="site-not-found">
        <p className="doc-kicker">NOT FOUND</p>
        <h1 id="template-not-found-title">템플릿을 찾을 수 없습니다</h1>
        <p>요청한 값</p><code>?template={requested}</code>
        <ul className="site-not-found-options">
          {templates.map((item) => (
            <li key={item.id}><a href={`?template=${item.id}`}><strong>{item.id}</strong><span>{item.title} · {item.description}</span></a></li>
          ))}
        </ul>
        <div className="site-not-found-links">
          <ButtonLink variant="outline" href="./index.html#/templates">템플릿 개요</ButtonLink>
        </div>
      </section>
    </main>
  );
}

/**
 * The standalone screen of ?template=<id>, loading only the chosen template. &theme= adds edited
 * settings and &surface= the surface style of a template that has several.
 */
export async function loadTemplate(requested: string): Promise<React.ReactNode> {
  const template = templates.find((item) => item.id === requested);
  if (!template) return <TemplateNotFound requested={requested} />;
  const { id, title } = template;
  const params = new URLSearchParams(location.search);
  const theme = requestedTheme(params);
  if ("error" in theme) return <ThemeNotRead id={id} title={title} reason={theme.error} />;
  const [{ App }, style] = await Promise.all([apps[id](), styles[id]()]);
  return (
    <TemplateView App={App} id={id} title={title} css={style.default.css} theme={theme.settings} follow={theme.follow}
      initialEnhanced={!!template.layouts && params.get("layout") === "enhanced"}
      requested={template.surfaces ? requestedSurface(params) : null} />
  );
}
