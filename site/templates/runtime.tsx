import * as React from "react";
import { ButtonLink } from "@idenflu/idf-ui-react";
import { templates, type TemplateId } from "./catalog";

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

function TemplateView({ App, title, css }: { App: React.ComponentType; title: string; css: string }) {
  useTemplateStyles(css);
  React.useEffect(() => { document.title = `${title} — Idenflu UI 템플릿`; }, [title]);
  return <App />;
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

/** The standalone screen of ?template=<id>, loading only the chosen template. */
export async function loadTemplate(requested: string): Promise<React.ReactNode> {
  const template = templates.find((item) => item.id === requested);
  if (!template) return <TemplateNotFound requested={requested} />;
  const [{ App }, styles] = await Promise.all([apps[template.id](), import("../dist/template-styles.json")]);
  return <TemplateView App={App} title={template.title} css={styles.default[template.id]} />;
}
