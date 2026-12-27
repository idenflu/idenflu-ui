import * as React from "react";
import { Alert, Button, ButtonLink, CodeBlock, Link, Select } from "@idenflu/idf-ui-react";
import { DownloadIcon, ExternalLinkIcon } from "@idenflu/idf-ui-react/icons";
import { documentHref } from "../document-routes";
import { editorTab } from "../theme-editor/live-theme";
import type { ThemeSettings } from "../theme-editor/settings";
import { useThemeEditor } from "../theme-editor/store";
import type { Template } from "./catalog";
import { setTemplateTheme, useTemplateTheme } from "./choice";
import { TemplatePreview } from "./preview";
import { downloadProject, loadProject } from "./project";
import { projectName, templateAddress, type ProjectFiles } from "./theme";

const languages: Record<string, string> = { ts: "ts", tsx: "tsx", css: "css", json: "json", html: "html" };
const failure = "소스를 불러오지 못했습니다. 네트워크 연결을 확인한 뒤 다시 시도하세요.";

/** The settings the templates use, or null for the package default. */
function useChosenSettings(): ThemeSettings | null {
  const { settings } = useThemeEditor();
  return useTemplateTheme() === "edited" ? settings : null;
}

function Source({ id, title }: Pick<Template, "id" | "title">) {
  const settings = useChosenSettings();
  const [files, setFiles] = React.useState<ProjectFiles | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [path, setPath] = React.useState(`src/${id}/App.tsx`);
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    let active = true;
    setFailed(false);
    loadProject(id, settings).then((loaded) => { if (active) setFiles(loaded); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, settings, attempt]);
  if (failed) return <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={() => setAttempt((count) => count + 1)}>다시 시도</Button>}>{failure}</Alert>;
  if (!files) return <p role="status">소스를 불러오는 중입니다.</p>;
  // The theme files are gone once the default theme is chosen.
  const shown = path in files ? path : "src/main.tsx";
  return (
    <div className="template-source">
      <Select label={`${title} 파일`} hideLabel value={shown} onValueChange={setPath} options={Object.keys(files).map((name) => ({ value: name, label: name }))} />
      <CodeBlock code={files[shown]} language={languages[shown.split(".").pop() ?? ""] ?? "text"} filename={shown} copy maxHeight={560} aria-label={`${title} ${shown}`} />
    </div>
  );
}

/**
 * Runs, opens, shows and downloads one template. The Templates document and the pattern of the same
 * work share it. Nothing of the template is loaded until the reader asks for it.
 */
export function TemplateActions({ id, title, tasks }: Pick<Template, "id" | "title" | "tasks">) {
  const [shown, setShown] = React.useState<"preview" | "source" | null>(null);
  const theme = useTemplateTheme();
  const settings = useChosenSettings();
  const [status, setStatus] = React.useState<"idle" | "pending" | "failed">("idle");
  const [downloaded, setDownloaded] = React.useState("");
  const panel = React.useId();
  const toggle = (next: "preview" | "source") => setShown((current) => (current === next ? null : next));
  const download = async () => {
    setStatus("pending");
    setDownloaded("");
    try {
      await downloadProject(id, settings);
      setDownloaded(`${projectName(id, settings)}.zip`);
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };
  const downloadLabel = settings ? "테마 넣어 내려받기" : "소스 내려받기";
  return (
    <>
      <ul className="template-tasks">{tasks.map((task) => <li key={task}>{task}</li>)}</ul>
      <div className="template-actions">
        <Button aria-expanded={shown === "preview"} aria-controls={panel} aria-label={`${title} 미리보기${shown === "preview" ? " 닫기" : ""}`} onClick={() => toggle("preview")}>
          {shown === "preview" ? "미리보기 닫기" : "미리보기"}
        </Button>
        <ButtonLink variant="outline" color="secondary" href={templateAddress(id, settings, editorTab())} target="_blank" rel="noopener" aria-label={`${title} 새 탭에서 열기`}>
          새 탭에서 열기<ExternalLinkIcon />
        </ButtonLink>
        <Button variant="outline" color="secondary" loading={status === "pending"} aria-label={`${title} ${downloadLabel}`} onClick={() => void download()}>
          <DownloadIcon />{downloadLabel}
        </Button>
        <Button variant="ghost" color="secondary" aria-expanded={shown === "source"} aria-controls={panel} aria-label={`${title} 소스 ${shown === "source" ? "닫기" : "보기"}`} onClick={() => toggle("source")}>
          {shown === "source" ? "소스 닫기" : "소스 보기"}
        </Button>
      </div>
      <p role="status" className="template-status">{downloaded && <>{downloaded}을 내려받았습니다. 압축을 풀고 <Link href={documentHref("templates", "templates-run")}>실행 방법</Link>을 따라 여세요.</>}</p>
      {status === "failed" && <Alert severity="danger" role="alert">{failure}</Alert>}
      <div id={panel} className="template-panel" hidden={!shown}>
        {shown === "preview" && <TemplatePreview id={id} title={title} theme={theme} onThemeChange={setTemplateTheme} />}
        {shown === "source" && <Source id={id} title={title} />}
      </div>
    </>
  );
}
