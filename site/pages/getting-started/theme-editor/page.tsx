import * as React from "react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ButtonLink,
  CodeBlock,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FileUpload,
  IconButton,
  Link,
  Segmented,
  Slider,
  Tabs,
  TextArea,
  TextField,
} from "@idenflu/idf-ui-react";
import { DownloadIcon, XIcon } from "@idenflu/idf-ui-react/icons";
import type { ScreenDensity } from "@idenflu/idf-ui-react/theme";
import { documentHref } from "../../../document-routes";
import { ComparisonTable, comparedSettings, comparedTheme, CompareSelect } from "../../../theme-editor/comparison";
import { ContrastPanel, failing, stateSummary } from "../../../theme-editor/contrast-panel";
import { densityNames, densityText, download, modeNames, modes } from "../../../theme-editor/labels";
import { sameSettings } from "../../../theme-editor/library";
import { OpenThemeDialog, SaveThemeDialog } from "../../../theme-editor/library-dialogs";
import { ThemePreview } from "../../../theme-editor/preview";
import { ThemeScopeStyles } from "../../../theme-editor/scope";
import {
  createThemeOutput,
  defaultThemeSettings,
  isThemeName,
  parseColor,
  parseThemeSettings,
  radiusRange,
  themeBuildScript,
  themeCssFile,
  themeJsonFile,
  themeUsage,
  type ThemeMode,
  type ThemeSettings,
} from "../../../theme-editor/settings";
import { adjustBrandColor, checkThemeStates } from "../../../theme-editor/states";
import { setPlaygroundTheme, setThemeSettings, useThemeEditor } from "../../../theme-editor/store";
import { useThemeLibrary } from "../../../theme-editor/use-library";

const densityOptions = Object.entries(densityNames).map(([value, label]) => ({ value, label }));
/** Half of the 16px checkbox: from here its corners meet. */
const roundCheckbox = 8;
type View = "both" | ThemeMode;
const views: readonly { value: View; label: string }[] = [
  { value: "both", label: "나란히" },
  { value: "light", label: "라이트" },
  { value: "dark", label: "다크" },
];

/** The picker and the text field edit one color. Text that is not a color yet changes nothing. */
function ColorField({ label, value, onChange, action }: {
  label: string;
  value: string;
  onChange: (color: string) => void;
  action?: React.ReactNode;
}) {
  const [draft, setDraft] = React.useState(value);
  const [focused, setFocused] = React.useState(false);
  // The picker or a suggested color replaces the text; typing #abc keeps the short form.
  React.useEffect(() => setDraft((text) => (parseColor(text) === value ? text : value)), [value]);
  // An unfinished color is not a mistake until the field is left.
  const typing = focused && /^#?[\da-f]{0,6}$/i.test(draft.trim());
  const error = parseColor(draft) || typing ? undefined : `#RGB나 #RRGGBB로 입력해주세요. 지금은 ${value} 색을 사용합니다.`;
  return (
    <div className="theme-editor-color">
      <span aria-hidden="true">{label}</span>
      <input
        type="color"
        aria-label={`${label} 고르기`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <TextField
        label={label}
        hideLabel
        value={draft}
        error={error}
        spellCheck={false}
        autoComplete="off"
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          if (parseColor(draft)) setDraft(value);
        }}
        onChange={(event) => {
          setDraft(event.target.value);
          const color = parseColor(event.target.value);
          if (color) onChange(color);
        }}
      />
      {action}
    </div>
  );
}

function NameField({ value }: { value: string }) {
  const [draft, setDraft] = React.useState(value);
  return (
    <TextField
      label="테마 이름"
      value={draft}
      maxLength={40}
      spellCheck={false}
      autoComplete="off"
      helperText="data-brand 값과 파일 이름으로 사용합니다."
      error={isThemeName(draft) ? undefined : `영문자로 시작하고 영문자, 숫자, 하이픈만 사용해주세요. 지금은 ${value}(으)로 내보냅니다.`}
      onChange={(event) => {
        setDraft(event.target.value);
        if (isThemeName(event.target.value)) setThemeSettings({ name: event.target.value });
      }}
    />
  );
}

/** Reads settings as data only. parseThemeSettings refuses every key and value it does not know. */
function ImportDialog({ onImport }: { onImport: (settings: ThemeSettings) => void }) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState<string>();
  const field = React.useRef<HTMLTextAreaElement>(null);
  const change = (next: string) => {
    setText(next);
    setError(undefined);
  };
  return (
    <>
      <Button variant="outline" color="secondary" onClick={() => { change(""); setOpen(true); }}>설정 불러오기</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <header>
          <DialogTitle>테마 설정 불러오기</DialogTitle>
          <IconButton label="설정 불러오기 닫기" onClick={() => setOpen(false)}><XIcon /></IconButton>
        </header>
        <DialogContent>
          <form
            id="theme-import"
            className="theme-editor-import"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              const result = parseThemeSettings(text);
              if ("error" in result) {
                setError(result.error);
                field.current?.focus();
                return;
              }
              onImport(result.settings);
              setOpen(false);
            }}
          >
            <FileUpload
              label="JSON 파일"
              accept=".json,application/json"
              helperText="파일을 고르면 내용을 아래에 표시합니다."
              onFilesChange={async ([file]) => {
                if (!file) return;
                try {
                  change(await file.text());
                } catch {
                  setError("파일을 읽지 못했습니다. 다시 선택하거나 내용을 붙여넣어 주세요.");
                }
              }}
            />
            <TextArea
              ref={field}
              label="테마 설정 JSON"
              rows={8}
              spellCheck={false}
              value={text}
              error={error}
              helperText="이 편집기에서 내보낸 설정 JSON을 붙여넣으세요."
              onChange={(event) => change(event.target.value)}
            />
          </form>
        </DialogContent>
        <DialogActions>
          <Button variant="outline" color="secondary" onClick={() => setOpen(false)}>취소</Button>
          <Button type="submit" form="theme-import">적용</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function ExportFile({ name, text, type, language, label }: { name: string; text: string; type: string; language: "css" | "json"; label: string }) {
  return (
    <div className="theme-editor-file">
      <div className="theme-editor-file-actions">
        <code>{name}</code>
        <Button variant="outline" color="secondary" size="sm" onClick={() => download(name, text, type)}>
          <DownloadIcon />{label} 내려받기
        </Button>
      </div>
      <CodeBlock code={text} language={language} copy maxHeight={360} aria-label={`테마 ${label}`} />
    </div>
  );
}

function ExportTabs({ settings }: { settings: ThemeSettings }) {
  return (
    <Tabs
      label="내보낼 형식"
      items={[
        {
          value: "css", label: "CSS",
          content: <ExportFile name={`${settings.name}.css`} text={themeCssFile(settings)} type="text/css" language="css" label="CSS" />,
        },
        {
          value: "json", label: "설정 JSON",
          content: <ExportFile name={`${settings.name}.json`} text={themeJsonFile(settings)} type="application/json" language="json" label="JSON" />,
        },
        {
          value: "usage", label: "적용 방법",
          content: (
            <div className="theme-editor-file">
              <p>내려받은 CSS를 앱에 두고 최상위 요소에 속성을 지정합니다.</p>
              <CodeBlock code={themeUsage(settings)} language="tsx" copy aria-label="테마 적용 코드" />
              <p>
                테마 전환과 <code>color-scheme</code>은 <Link href={documentHref("installation", "installation-theme-title")}>Installation의 테마 설정</Link>을 따릅니다.
              </p>
              <p>여러 앱에서 설정을 공유할 때는 JSON을 저장소에 두고 빌드에서 CSS를 만듭니다. 색을 바꿔도 설정 파일만 고치면 됩니다.</p>
              <CodeBlock code={themeBuildScript(settings)} language="javascript" copy aria-label="테마 CSS 생성 코드" />
            </div>
          ),
        },
      ]}
    />
  );
}

type Notice = { text: string; file: string; previous?: ThemeSettings };

export function ThemeEditorPage() {
  const { settings } = useThemeEditor();
  const { warnings } = createThemeOutput(settings);
  const checks = React.useMemo(() => checkThemeStates(settings), [settings]);
  const { library, settle } = useThemeLibrary();
  const [view, setView] = React.useState<View>("both");
  const [comparedValue, setComparedValue] = React.useState("");
  // The saved theme last opened or saved, offered as the name of the next save.
  const [savedTitle, setSavedTitle] = React.useState("");
  // Text that never became a value goes away with a reset or an import.
  const [generation, setGeneration] = React.useState(0);
  const [notice, setNotice] = React.useState<Notice>({ text: "", file: "" });
  const exportHeading = React.useRef<HTMLHeadingElement>(null);
  const contrastHeading = React.useRef<HTMLHeadingElement>(null);
  const status = React.useRef<HTMLParagraphElement>(null);
  const id = React.useId();
  const saved = library.status === "ready" ? library.themes : [];
  const compared = comparedTheme(comparedValue, saved);
  const other = compared && comparedSettings(compared.settings, settings);
  /** Replaces the whole edit and keeps the one before, so a preset or a reset never loses work. */
  const replace = (next: ThemeSettings, done: string, undoable = true) => {
    setThemeSettings(next);
    setGeneration((value) => value + 1);
    setNotice({ text: done, file: themeJsonFile(next), previous: undoable && !sameSettings(next, settings) ? settings : undefined });
  };
  const goTo = (heading: React.RefObject<HTMLHeadingElement | null>) => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  };
  // A notice is about the settings it left behind; the next edit ends it.
  const current = notice.file === themeJsonFile(settings) ? notice : undefined;
  const low = (mode: ThemeMode) => warnings.some((warning) => warning.mode === mode) || failing(checks, mode).length > 0;
  const adjusted = (mode: ThemeMode, color = settings[mode]) => adjustBrandColor({ ...settings, [mode]: color }, mode);
  const readable = (mode: ThemeMode) => low(mode) && (
    <Button
      variant="outline"
      color="secondary"
      size="sm"
      onClick={(event) => {
        setThemeSettings({ [mode]: adjusted(mode) });
        // The button goes away once the color passes, so its field takes the focus.
        event.currentTarget.closest(".theme-editor-color")?.querySelector<HTMLInputElement>('input:not([type="color"])')?.focus();
      }}
    >
      권장 대비로 조정
    </Button>
  );
  return (
    // A tool, not a text: its headings do not need a contents list beside the preview.
    <div className="theme-editor" data-document-example="">
      <ThemeScopeStyles settings={settings} compared={other ?? undefined} />
      <div className="theme-editor-side">
        <section className="theme-editor-controls" aria-labelledby={`${id}-settings`}>
          <h2 id={`${id}-settings`}>테마 설정</h2>
          <React.Fragment key={generation}>
            <NameField value={settings.name} />
            <ColorField
              label="라이트 브랜드 색"
              value={settings.light}
              onChange={(light) => setThemeSettings({ light })}
              action={readable("light")}
            />
            <ColorField
              label="다크 브랜드 색"
              value={settings.dark}
              onChange={(dark) => setThemeSettings({ dark })}
              action={
                <>
                  {readable("dark")}
                  <Button variant="outline" color="secondary" size="sm" onClick={() => setThemeSettings({ dark: adjusted("dark", settings.light) })}>
                    라이트 색에서 만들기
                  </Button>
                </>
              }
            />
          </React.Fragment>
          <div className="theme-editor-checks">
            <h3>기본 색 조합</h3>
            <div role="status" aria-label="대비 확인">
              {warnings.length ? (
                <Alert severity="warning">
                  <AlertTitle>대비가 낮은 색이 있습니다</AlertTitle>
                  <AlertDescription>
                    {warnings.map(({ mode, text }) => (
                      <span key={mode + text} className="theme-editor-warning">{modeNames[mode]}: {text}</span>
                    ))}
                  </AlertDescription>
                </Alert>
              ) : (
                <p className="site-caption">두 테마에서 검사한 색 조합은 권장 대비를 충족합니다.</p>
              )}
            </div>
            <h3>컴포넌트 상태</h3>
            <div role="status" aria-label="상태별 대비 요약">
              <ul>{modes.map((mode) => <li key={mode}>{stateSummary(checks, mode)}</li>)}</ul>
            </div>
            <Button variant="outline" color="secondary" size="sm" onClick={() => goTo(contrastHeading)}>상태별 결과 보기</Button>
          </div>
          <div className="theme-editor-option">
            <p aria-hidden="true"><span>모서리</span><span>{settings.radius}px</span></p>
            <Slider
              label="모서리"
              hideLabel
              min={radiusRange.min}
              max={radiusRange.max}
              step={1}
              value={settings.radius}
              aria-valuetext={`${settings.radius}px`}
              onValueChange={(radius) => setThemeSettings({ radius })}
            />
            {settings.radius >= roundCheckbox && (
              <div className="site-caption">{roundCheckbox}px부터 작은 체크박스가 원으로 보여 라디오와 구분하기 어렵습니다.</div>
            )}
          </div>
          <div className="theme-editor-option">
            <p aria-hidden="true"><span>화면 밀도</span><span>{densityText(settings.density)}</span></p>
            <Segmented
              label="화면 밀도"
              options={densityOptions}
              value={settings.density}
              onValueChange={(density) => setThemeSettings({ density: density as ScreenDensity })}
            />
          </div>
          <div className="theme-editor-actions">
            <SaveThemeDialog
              settings={settings}
              title={savedTitle || settings.name}
              settle={settle}
              onSaved={(title) => {
                setSavedTitle(title);
                setNotice({ text: `‘${title}’ 이름으로 이 브라우저에 저장했습니다.`, file: themeJsonFile(settings) });
              }}
            />
            <OpenThemeDialog
              library={library}
              settle={settle}
              onOpenTheme={(next, title, isSaved) => {
                setSavedTitle(isSaved ? title : "");
                replace(next, isSaved ? `‘${title}’ 테마를 열었습니다.` : `‘${title}’ 프리셋을 적용했습니다.`);
              }}
            />
            <ImportDialog onImport={(next) => { setSavedTitle(""); replace(next, `${next.name} 설정을 불러왔습니다.`); }} />
            <Button variant="outline" color="secondary" onClick={() => { setSavedTitle(""); replace(defaultThemeSettings, "기본값으로 되돌렸습니다."); }}>초기화</Button>
            <Button variant="outline" color="secondary" onClick={() => goTo(exportHeading)}>내보내기로 이동</Button>
            <p ref={status} className="site-caption" role="status" tabIndex={-1}>{current?.text}</p>
            {current?.previous && (
              <Button
                variant="outline"
                color="secondary"
                size="sm"
                onClick={() => {
                  replace(current.previous!, "이전 편집으로 되돌렸습니다.", false);
                  // The button goes away with the notice it belongs to.
                  status.current?.focus();
                }}
              >
                이전 편집으로 되돌리기
              </Button>
            )}
          </div>
        </section>
      </div>
      <section className="theme-editor-preview" aria-labelledby={`${id}-preview`}>
        <div className="theme-editor-heading">
          <h2 id={`${id}-preview`}>미리보기</h2>
          <Segmented label="미리보기 보기 방식" size="sm" options={views} value={view} onValueChange={(value) => setView(value as View)} />
          <ButtonLink
            variant="outline"
            color="secondary"
            size="sm"
            href={documentHref("playground")}
            onClick={() => {
              // One shown theme carries over; side by side, the document's theme decides.
              if (view !== "both") setPlaygroundTheme(view);
              else setPlaygroundTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
            }}
          >
            플레이그라운드에서 보기
          </ButtonLink>
        </div>
        <CompareSelect value={compared ? comparedValue : ""} saved={saved} onChange={setComparedValue} />
        {compared && <ComparisonTable settings={settings} compared={compared} />}
        <div className="theme-editor-panes" data-view={view} data-compared={compared ? "" : undefined}>
          {modes.filter((mode) => view === "both" || view === mode).map((mode) => (
            <React.Fragment key={mode}>
              <ThemePreview settings={settings} mode={mode} title={compared ? "편집 중" : undefined} />
              {other && <ThemePreview settings={other} mode={mode} title={compared.title} compared />}
            </React.Fragment>
          ))}
        </div>
        <p className="site-caption">
          미리보기에만 적용하며 문서의 화면 조정과 저장된 설정은 바꾸지 않습니다. 편집한 테마는 이 탭을 닫을 때까지 유지합니다. 계속 쓰려면 테마 저장에서 이름을 붙여주세요.
        </p>
      </section>
      <ContrastPanel settings={settings} checks={checks} headingRef={contrastHeading} headingId={`${id}-contrast`} />
      <section className="theme-editor-export" aria-labelledby={`${id}-export`}>
        <h2 id={`${id}-export`} ref={exportHeading} tabIndex={-1}>내보내기</h2>
        <ExportTabs settings={settings} />
      </section>
    </div>
  );
}
