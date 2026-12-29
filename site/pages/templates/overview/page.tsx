import * as React from "react";
import { Alert, Button, ButtonLink, Card, CardDescription, CardTitle, CodeBlock, Grid, Link, Segmented } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { templates } from "../../../templates/catalog";
import { setTemplateTheme, useTemplateTheme, type TemplateTheme } from "../../../templates/choice";
import { themeOptions } from "../../../templates/preview";
import { ThemeSummary } from "../../../theme-editor/labels";
import { sameSettings } from "../../../theme-editor/library";
import { createThemeOutput, defaultThemeSettings } from "../../../theme-editor/settings";
import { useThemeEditor } from "../../../theme-editor/store";

const install = `npm login --scope=@idenflu --registry=https://npm.pkg.github.com --auth-type=legacy
npm install
npm run dev`;

/** On a narrow screen the settings fold to one line, so the list comes sooner. */
function ThemeChoice({ section }: { section?: string }) {
  // A link to this section, such as from a template or the theme editor, asks for the settings.
  const linked = !!section?.startsWith("templates-theme");
  const [open, setOpen] = React.useState(linked);
  React.useEffect(() => {
    if (linked) setOpen(true);
  }, [linked]);
  const panel = React.useId();
  const theme = useTemplateTheme();
  const { settings } = useThemeEditor();
  const unchanged = sameSettings({ ...settings, name: defaultThemeSettings.name }, defaultThemeSettings);
  const warnings = createThemeOutput(settings).warnings.length;
  return (
    <div className="template-theme">
      <div className="template-theme-summary">
        <span>적용 중: <strong>{theme === "default" ? "기본 테마" : `편집한 테마 · ${settings.name}`}</strong></span>
        <Button variant="outline" color="secondary" size="sm" aria-expanded={open} aria-controls={panel} onClick={() => setOpen((value) => !value)}>
          테마 설정
        </Button>
      </div>
      <div id={panel} className="template-theme-panel" data-open={open ? "" : undefined}
        onFocusCapture={() => setOpen(true)}>
        <div className="template-theme-controls">
          <Segmented label="적용할 테마" value={theme} onValueChange={(value) => setTemplateTheme(value as TemplateTheme)} options={themeOptions} />
          <ButtonLink variant="outline" color="secondary" href={documentHref("theme-editor")}>Theme editor에서 편집</ButtonLink>
        </div>
        {theme === "edited" && <ThemeSummary settings={settings} />}
        <p className="site-caption" role="status">
          {theme === "default" ? "패키지의 기본 색, 모서리, 간격과 표면으로 표시하고 내려받습니다."
            : unchanged ? "아직 바꾼 값이 없어 기본 테마와 같은 모습입니다. Theme editor에서 색, 모서리, 밀도나 표면 스타일을 바꿔보세요."
            : `편집한 ${settings.name} 테마로 표시하고, 내려받는 프로젝트에도 넣습니다.`}
        </p>
      </div>
      {theme === "edited" && warnings > 0 && (
        <Alert severity="warning">대비가 권장 기준보다 낮은 색 조합이 {warnings}개 있습니다. 내려받기 전에 Theme editor에서 확인하세요.</Alert>
      )}
    </div>
  );
}

export function TemplatesPage({ section }: { section?: string }) {
  return (
    <>
      <Section id="templates-theme" title="적용할 테마" numbered={false}
        description="고른 테마를 모든 템플릿의 미리보기, 새 탭과 내려받는 프로젝트에 함께 적용합니다.">
        <ThemeChoice section={section} />
      </Section>
      <Section id="templates-list" title="템플릿 목록" numbered={false} className="patterns-group"
        description="템플릿을 열면 화면을 미리 보거나 새 탭에서 실행하고, 소스를 확인해 내려받을 수 있습니다.">
        <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
          {templates.map(({ id, title, description }) => (
            <Card key={id} className="pattern-card">
              <CardTitle as="h3"><a href={documentHref(`templates/${id}`)}>{title}</a></CardTitle>
              <CardDescription>{description}</CardDescription>
            </Card>
          ))}
        </Grid>
      </Section>
      <Section id="templates-run" title="내려받은 프로젝트 실행" numbered={false}
        description="Node.js 22.12 이상이 필요합니다. 압축을 푼 폴더에서 아래 명령을 실행하세요. GitHub Packages에 이미 로그인한 컴퓨터에서는 첫 줄을 건너뜁니다.">
        <CodeBlock code={install} language="bash" copy aria-label="템플릿 실행 명령" />
        <p>
          로그인할 때 비밀번호 대신 <code>read:packages</code> 권한이 있는 토큰(classic)을 입력합니다. 토큰을 만드는 방법과 CI 설정은{" "}
          <Link href={documentHref("installation")}>Installation</Link>에서 확인하세요.
        </p>
      </Section>
      <Section id="templates-adapt" title="앱에 맞게 바꾸기" numbered={false} description="미리보기와 내려받은 화면 소스는 같은 파일입니다. 예제 데이터는 브라우저 메모리에만 있어 새로고침하면 처음으로 돌아갑니다. 새로고침해도 남는 값은 해당 템플릿 문서에 따로 적었습니다.">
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
