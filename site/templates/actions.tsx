import * as React from "react";
import { Alert, Button, ButtonLink, CodeBlock, Link, Select } from "@idenflu/idf-ui-react";
import { DownloadIcon, ExternalLinkIcon } from "@idenflu/idf-ui-react/icons";
import { documentHref } from "../document-routes";
import type { SurfaceStyle } from "../surface";
import { editorTab } from "../theme-editor/live-theme";
import type { ThemeSettings } from "../theme-editor/settings";
import { useThemeEditor } from "../theme-editor/store";
import type { Template } from "./catalog";
import { setTemplateTheme, useTemplateTheme } from "./choice";
import { componentDocuments, fileRole, templateGuides } from "./guide";
import { TemplatePreview } from "./preview";
import { downloadProject, loadProject } from "./project";
import { projectName, templateAddress, themeSurface, type ProjectFiles } from "./theme";
import { useTemplateRadius } from "./use-template-radius";

const languages: Record<string, string> = { ts: "ts", tsx: "tsx", css: "css", json: "json", html: "html" };
const failure = "소스를 불러오지 못했습니다. 네트워크 연결을 확인한 뒤 다시 시도하세요.";

/** The settings the templates use, or null for the package default. */
function useChosenSettings(): ThemeSettings | null {
  const { settings } = useThemeEditor();
  return useTemplateTheme() === "edited" ? settings : null;
}

/** 열어 둔 소스와 그 소스를 연 버튼입니다. 돌아갈 때 같은 버튼으로 포커스를 옮깁니다. */
type OpenSource = { opener: HTMLElement };

function Source({ id, title, surface, layout, path, onPathChange, focusRequest, onClose, returnsToPreview }: Pick<Template, "id" | "title"> & {
  surface: SurfaceStyle | null;
  layout?: { radius: number };
  path: string;
  onPathChange: (path: string) => void;
  /** 파일 링크로 열 때마다 커집니다. 0이면 포커스를 옮기지 않습니다. */
  focusRequest: number;
  onClose: () => void;
  returnsToPreview: boolean;
}) {
  const settings = useChosenSettings();
  const [files, setFiles] = React.useState<ProjectFiles | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const select = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    let active = true;
    setFailed(false);
    loadProject(id, settings, surface, layout).then((loaded) => { if (active) setFiles(loaded); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, settings, surface, layout, attempt]);
  const ready = files !== null;
  React.useEffect(() => {
    if (!focusRequest || !ready) return;
    select.current?.focus({ preventScroll: true });
    select.current?.scrollIntoView({ block: "center" });
  }, [focusRequest, ready]);
  if (failed) return <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={() => setAttempt((count) => count + 1)}>다시 시도</Button>}>{failure}</Alert>;
  if (!files) return <p role="status">소스를 불러오는 중입니다.</p>;
  // The theme files are gone once the default theme is chosen.
  const shown = path in files ? path : "src/main.tsx";
  return (
    <div className="template-source">
      <div className="template-source-bar">
        <Select ref={select} label={`${title} 파일`} hideLabel value={shown} onValueChange={onPathChange} options={Object.keys(files).map((name) => ({ value: name, label: name }))} />
        {returnsToPreview && (
          <Button variant="outline" color="secondary" aria-label={`${title} 미리보기로 돌아가기`} onClick={onClose}>미리보기로 돌아가기</Button>
        )}
      </div>
      <CodeBlock code={files[shown]} language={languages[shown.split(".").pop() ?? ""] ?? "text"} filename={shown} copy maxHeight={560} aria-label={`${title} ${shown}`} />
    </div>
  );
}

/** Where each main task is built: the public component documents and the files of the download. */
function WorkTable({ id, onOpen }: Pick<Template, "id"> & { onOpen: (path: string, opener: HTMLElement) => void }) {
  const heading = React.useId();
  return (
    <section className="template-works" aria-labelledby={heading}>
      <h3 id={heading}>작업별 컴포넌트와 구현 파일</h3>
      <p className="site-caption">
        컴포넌트는 패키지가 제공하는 기능이며 링크를 누르면 문서가 열립니다. 파일은 내려받은 프로젝트에서 고쳐 쓰는 예제 코드로, 누르면 위에 소스가 열립니다. 모의 API인 api.ts는 실제 요청으로 바꿉니다.
      </p>
      <ul>
        {templateGuides[id].works.map((work) => (
          <li key={work.name}>
            <strong>{work.name}</strong>
            <span className="template-work-links">
              {work.components.map((name) => <Link key={name} href={documentHref(componentDocuments[name])} aria-label={`${name} 문서`}>{name}</Link>)}
            </span>
            <span className="template-work-links">
              {work.files.map((name) => (
                <span key={name}>
                  <button type="button" className="template-file" aria-label={`${name} 소스 열기, ${work.name}`}
                    onClick={(event) => onOpen(`src/${id}/${name}`, event.currentTarget)}>{name}</button>
                  <small>{fileRole(name)}</small>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Runs, opens, shows and downloads one template in its document. The preview starts open; the source
 * is loaded only when the reader asks for it. Reading the source covers the preview without closing
 * it, so input that is not saved yet is still there afterwards. Only 미리보기 닫기 ends the preview.
 */
export function TemplateActions({ id, title, tasks, surfaces, layouts }: Pick<Template, "id" | "title" | "tasks" | "surfaces" | "layouts">) {
  const [running, setRunning] = React.useState(true);
  const [source, setSource] = React.useState<OpenSource | null>(null);
  const [path, setPath] = React.useState(`src/${id}/App.tsx`);
  const [focusRequest, setFocusRequest] = React.useState(0);
  const shown = source ? "source" : running ? "preview" : null;
  const theme = useTemplateTheme();
  const settings = useChosenSettings();
  const [chosenLayout, setEnhanced] = React.useState(false);
  const enhanced = !!layouts && chosenLayout;
  const radius = useTemplateRadius();
  const layout = React.useMemo(() => enhanced ? { radius } : undefined, [enhanced, radius]);
  const [picked, setPicked] = React.useState<SurfaceStyle | null>(null);
  // The style a theme already has changes nothing, so the address and the download stay as they are.
  const surface = picked === themeSurface(settings) ? null : picked;
  const [status, setStatus] = React.useState<"idle" | "pending" | "failed">("idle");
  const [downloaded, setDownloaded] = React.useState("");
  const panel = React.useId();
  const togglePreview = () => {
    setRunning(shown !== "preview");
    setSource(null);
  };
  const toggleSource = (event: React.MouseEvent<HTMLElement>) => {
    setFocusRequest(0);
    setSource(source ? null : { opener: event.currentTarget });
  };
  const openFile = (next: string, opener: HTMLElement) => {
    setPath(next);
    setSource({ opener });
    setFocusRequest((count) => count + 1);
  };
  const closeSource = () => {
    const opener = source?.opener;
    setSource(null);
    opener?.focus();
  };
  const download = async () => {
    setStatus("pending");
    setDownloaded("");
    try {
      await downloadProject(id, settings, surface, layout);
      setDownloaded(`${projectName(id, settings, surface, enhanced)}.zip`);
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };
  const downloadLabel = settings ? "테마 넣어 내려받기" : "소스 내려받기";
  return (
    <>
      <ul className="template-tasks">{tasks.map((task) => <li key={task}>{task}</li>)}</ul>
      {layouts && (
        <p>
          <strong>응용형</strong>을 고르면 {id === "dashboard" ? "매출과 주요 지표의 추이를 함께 봅니다." : id === "approvals"
            ? "넓은 화면에서 결재함과 신청 내용을 나란히 봅니다." : "대사 진행률과 잔여 차액을 보고 미해결 거래를 바로 찾을 수 있습니다."}{" "}
          기본 테마에서는 화면 조정의 모서리 값을, 편집한 테마에서는 그 테마의 값을 따릅니다. 고른 구성은 새 탭과 소스에도 적용됩니다.
        </p>
      )}
      {surfaces && (
        <p>
          미리보기의 표면 스타일을 바꿔 같은 화면을 세 가지 모습으로 비교하세요. <strong>테두리형</strong>은 선으로, <strong>평면형</strong>은 바탕색과 여백으로,{" "}
          <strong>그림자형</strong>은 카드와 그림자로 영역을 나눕니다. 고른 스타일은 새 탭과 소스, 내려받는 프로젝트에도 적용됩니다.
        </p>
      )}
      <div className="template-actions">
        <Button aria-expanded={shown === "preview"} aria-controls={panel} aria-label={`${title} 미리보기${shown === "preview" ? " 닫기" : ""}`} onClick={togglePreview}>
          {shown === "preview" ? "미리보기 닫기" : "미리보기"}
        </Button>
        <ButtonLink variant="outline" color="secondary" href={templateAddress(id, settings, editorTab(), surface, enhanced)} target="_blank" rel="noopener" aria-label={`${title} 새 탭에서 열기`}>
          새 탭에서 열기<ExternalLinkIcon />
        </ButtonLink>
        <Button variant="outline" color="secondary" loading={status === "pending"} aria-label={`${title} ${downloadLabel}`} onClick={() => void download()}>
          <DownloadIcon />{downloadLabel}
        </Button>
        <Button variant="ghost" color="secondary" aria-expanded={shown === "source"} aria-controls={panel} aria-label={`${title} 소스 ${shown === "source" ? "닫기" : "보기"}`} onClick={toggleSource}>
          {shown === "source" ? "소스 닫기" : "소스 보기"}
        </Button>
      </div>
      <p role="status" className="template-status">{downloaded && <>{downloaded}을 내려받았습니다. 압축을 풀고 <Link href={documentHref("templates", "templates-run")}>실행 방법</Link>을 따라 여세요.</>}</p>
      {status === "failed" && <Alert severity="danger" role="alert">{failure}</Alert>}
      <div id={panel} className="template-panel" hidden={!shown}>
        {running && (
          <div className="template-running" data-covered={source ? "" : undefined} inert={source !== null}>
            <TemplatePreview id={id} title={title} theme={theme} onThemeChange={setTemplateTheme}
              enhanced={enhanced} onLayoutChange={layouts && setEnhanced}
              surface={picked} onSurfaceChange={surfaces && setPicked} />
          </div>
        )}
        {source && <Source id={id} title={title} surface={surface} layout={layout} path={path} onPathChange={setPath} focusRequest={focusRequest} onClose={closeSource} returnsToPreview={running} />}
      </div>
      <WorkTable id={id} onOpen={openFile} />
    </>
  );
}
