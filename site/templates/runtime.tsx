import * as React from "react";
import { ButtonLink } from "@idenflu/idf-ui-react";
import { followTheme } from "../theme-editor/live-theme";
import { createThemeOutput, parseThemeSettings, themeAttributes, type ThemeSettings } from "../theme-editor/settings";
import { templates, type Template, type TemplateId } from "./catalog";
import { connectFrame } from "./frame";
import { ScreenLink } from "./shared/hooks";
import { requestedTheme, templateAddress } from "./theme";

const apps: Record<TemplateId, () => Promise<{ App: React.ComponentType }>> = {
  dashboard: () => import("./dashboard/App"),
  members: () => import("./members/App"),
  orders: () => import("./orders/App"),
  permissions: () => import("./permissions/App"),
  contracts: () => import("./contracts/App"),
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
function useTheme(settings: ThemeSettings | null) {
  const sheet = React.useRef<HTMLStyleElement>(null);
  React.useLayoutEffect(() => {
    const style = document.createElement("style");
    document.head.append(style);
    sheet.current = style;
    return () => style.remove();
  }, []);
  React.useLayoutEffect(() => {
    if (!sheet.current || !settings) return;
    const style = sheet.current;
    const attributes = Object.entries(themeAttributes(settings));
    style.textContent = createThemeOutput(settings).css;
    for (const [name, value] of attributes) document.documentElement.setAttribute(name, value);
    return () => {
      style.textContent = "";
      for (const [name] of attributes) document.documentElement.removeAttribute(name);
    };
  }, [settings]);
}

type ViewProps = { App: React.ComponentType; id: TemplateId; title: string; css: string; theme: ThemeSettings | null; follow: string | null };
function TemplateView({ App, id, title, css, theme, follow }: ViewProps) {
  const [settings, setSettings] = React.useState(theme);
  const [frame] = React.useState(connectFrame);
  usePackageValues();
  useTheme(settings);
  useTemplateStyles(css);
  const name = settings?.name;
  React.useEffect(() => { document.title = `${title}${name ? ` · ${name} 테마` : ""} — Idenflu UI 템플릿`; }, [title, name]);
  React.useEffect(() => frame?.start((text) => {
    const result = text === null ? null : parseThemeSettings(text);
    if (!result || "settings" in result) setSettings(result && result.settings);
  }), [frame]);
  React.useEffect(() => follow === null ? undefined : followTheme(follow, (next) => {
    setSettings(next);
    // A reload opens the theme shown last, on the same screen.
    history.replaceState(history.state, "", templateAddress(id, next, follow) + location.hash);
  }), [id, follow]);
  return <ScreenLink value={frame?.link ?? null}><App /></ScreenLink>;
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
          <ButtonLink variant="outline" href="./index.html#/templates">Templates 문서</ButtonLink>
        </div>
      </section>
    </main>
  );
}

/** The standalone screen of ?template=<id>, loading only the chosen template. &theme= adds edited settings. */
export async function loadTemplate(requested: string): Promise<React.ReactNode> {
  const template = templates.find((item) => item.id === requested);
  if (!template) return <TemplateNotFound requested={requested} />;
  const { id, title } = template;
  const theme = requestedTheme(new URLSearchParams(location.search));
  if ("error" in theme) return <ThemeNotRead id={id} title={title} reason={theme.error} />;
  const [{ App }, styles] = await Promise.all([apps[id](), import("../dist/template-styles.json")]);
  return <TemplateView App={App} id={id} title={title} css={styles.default[id]} theme={theme.settings} follow={theme.follow} />;
}
