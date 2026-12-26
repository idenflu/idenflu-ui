import * as React from "react";
import { Alert, Button, ButtonLink, CodeBlock, Link, Segmented, Select } from "@idenflu/idf-ui-react";
import { DownloadIcon, ExternalLinkIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { templates, type Template } from "../../../templates/catalog";
import { setTemplateTheme, useTemplateTheme, type TemplateTheme } from "../../../templates/choice";
import { TemplatePreview, themeOptions } from "../../../templates/preview";
import { downloadProject, loadProject } from "../../../templates/project";
import { projectName, templateAddress, type ProjectFiles } from "../../../templates/theme";
import { ThemeSummary } from "../../../theme-editor/labels";
import { sameSettings } from "../../../theme-editor/library";
import { editorTab } from "../../../theme-editor/live-theme";
import { createThemeOutput, defaultThemeSettings, type ThemeSettings } from "../../../theme-editor/settings";
import { useThemeEditor } from "../../../theme-editor/store";

const install = `npm login --scope=@idenflu --registry=https://npm.pkg.github.com --auth-type=legacy
npm install
npm run dev`;
const languages: Record<string, string> = { ts: "ts", tsx: "tsx", css: "css", json: "json", html: "html" };
const failure = "소스를 불러오지 못했습니다. 네트워크 연결을 확인한 뒤 다시 시도하세요.";

/** The settings every template below uses, or null for the package default. */
function useChosenSettings(): ThemeSettings | null {
  const { settings } = useThemeEditor();
  return useTemplateTheme() === "edited" ? settings : null;
}

function ThemeChoice() {
  const theme = useTemplateTheme();
  const { settings } = useThemeEditor();
  const unchanged = sameSettings({ ...settings, name: defaultThemeSettings.name }, defaultThemeSettings);
  const warnings = createThemeOutput(settings).warnings.length;
  return (
    <div className="template-theme">
      <div className="template-theme-controls">
        <Segmented label="적용할 테마" value={theme} onValueChange={(value) => setTemplateTheme(value as TemplateTheme)} options={themeOptions} />
        <ButtonLink variant="outline" color="secondary" href={documentHref("theme-editor")}>Theme editor에서 편집</ButtonLink>
      </div>
      {theme === "edited" && <ThemeSummary settings={settings} />}
      <p className="site-caption" role="status">
        {theme === "default" ? "패키지의 기본 색과 모서리, 간격으로 표시하고 내려받습니다."
          : unchanged ? "아직 바꾼 값이 없어 기본 테마와 같은 모습입니다. Theme editor에서 색이나 모서리, 밀도를 바꿔보세요."
          : `편집한 ${settings.name} 테마로 표시하고, 내려받는 프로젝트에도 넣습니다.`}
      </p>
      {theme === "edited" && warnings > 0 && (
        <Alert severity="warning">대비가 권장 기준보다 낮은 색 조합이 {warnings}개 있습니다. 내려받기 전에 Theme editor에서 확인하세요.</Alert>
      )}
    </div>
  );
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

function TemplateActions({ id, title, tasks }: Pick<Template, "id" | "title" | "tasks">) {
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

export function TemplatesPage() {
  return (
    <>
      <Section id="templates-theme" title="적용할 테마" numbered={false}
        description="고른 테마를 아래 다섯 화면의 미리보기, 새 탭과 내려받는 프로젝트에 함께 적용합니다.">
        <ThemeChoice />
      </Section>
      {templates.map(({ id, title, description, tasks }) => (
        <Section key={id} id={`template-${id}`} title={title} description={description} numbered={false}>
          <TemplateActions id={id} title={title} tasks={tasks} />
        </Section>
      ))}
      <Section id="templates-run" title="내려받은 프로젝트 실행" numbered={false}
        description="Node.js 22.12 이상이 필요합니다. 압축을 푼 폴더에서 아래 명령을 실행하세요. GitHub Packages에 이미 로그인한 컴퓨터에서는 첫 줄을 건너뜁니다.">
        <CodeBlock code={install} language="bash" copy aria-label="템플릿 실행 명령" />
        <p>
          로그인할 때 비밀번호 대신 <code>read:packages</code> 권한이 있는 토큰(classic)을 입력합니다. 토큰을 만드는 방법과 CI 설정은{" "}
          <Link href={documentHref("installation")}>Installation</Link>에서 확인하세요.
        </p>
      </Section>
      <Section id="templates-adapt" title="앱에 맞게 바꾸기" numbered={false} description="미리보기와 내려받은 화면 소스는 같은 파일입니다. 데이터는 브라우저 메모리에만 있어 새로고침하면 처음으로 돌아갑니다.">
        <ul className="template-tasks">
          <li><code>api.ts</code>의 <code>respond</code>를 실제 요청으로 바꿉니다. 화면은 반환값만 사용하므로 다른 파일은 그대로 둡니다.</li>
          <li><code>shared/AppFrame.tsx</code>에서 서비스 이름과 메뉴를 고칩니다. 실패와 빈 화면을 확인하는 ‘예제 상황’ 메뉴는 출시 전에 지웁니다.</li>
          <li>이미 있는 앱에는 템플릿 폴더와 <code>shared</code> 폴더만 복사하고, <code>main.tsx</code>처럼 두 CSS 파일을 불러옵니다.</li>
          <li>테마를 넣어 내려받은 프로젝트는 <code>src/theme/theme.css</code>를 불러옵니다. 같은 폴더의 <code>theme.json</code>을 Theme editor의 ‘설정 불러오기’로 열면 이어서 고칠 수 있습니다.</li>
          <li>권한 확인과 입력 검증은 서버에서도 다시 처리합니다.</li>
        </ul>
      </Section>
    </>
  );
}
