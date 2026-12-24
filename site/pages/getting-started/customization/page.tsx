import * as React from "react";
import { Button, CodeBlock, Grid, Select, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ReferenceTable } from "../../components/field-api-table";
import { TypographyCustomization } from "./typography-demo";

const entry = `// main.tsx: 패키지 스타일을 먼저, 앱 CSS를 마지막에 불러옵니다.
import '@idenflu/idf-ui-react/styles.css';
import './app.css';`;

const appCss = `/* app.css */
:root {
  --ids-control-radius: 4px;
  --ids-focus: #6d28d9;
}

[data-theme="dark"] {
  --ids-focus: #c4b5fd;
}`;

const appCode = `import { Button, TextField } from '@idenflu/idf-ui-react';

// app.css의 :root 값이 앱의 모든 컨트롤에 적용되므로 컴포넌트 코드는 그대로 둡니다.
export function AccountForm() {
  return (
    <form>
      <TextField label="이메일" defaultValue="haneul@example.com" />
      <Button type="submit">저장</Button>
    </form>
  );
}`;

const areaCss = `/* app.css: 이 요소 안의 컨트롤만 낮아집니다. */
.compactFilter {
  --ids-control-base-height: 32px;
}`;

const areaCode = `import { Button, Select, TextField } from '@idenflu/idf-ui-react';

export function ProjectFilter() {
  return (
    <div className="compactFilter">
      <TextField label="검색어" />
      <Select
        label="상태"
        defaultValue="all"
        options={[
          { value: 'all', label: '전체' },
          { value: 'done', label: '완료' },
        ]}
      />
      <Button>검색</Button>
    </div>
  );
}`;

const compactGridCss = `.compactGrid {
  --ids-grid-breakpoint-sm: 20rem;
}`;

const gridCss = `/* 앱 전체에 적용할 기준입니다. 필요한 값만 지정하세요. */
:root {
  --ids-grid-breakpoint-sm: 26rem;
  --ids-grid-breakpoint-md: 40rem;
  --ids-grid-breakpoint-lg: 60rem;
  --ids-grid-breakpoint-xl: 80rem;
}

/* 좁은 조회 영역에서는 20rem부터 두 열을 사용합니다. */
${compactGridCss}`;

const gridCode = `import { Grid, TextField } from '@idenflu/idf-ui-react';

export function ProjectFields() {
  return (
    <div className="compactGrid">
      <Grid container columns={{ xs: 1, sm: 2 }} gap="space-03" maxWidth="24rem">
        <TextField label="프로젝트명" />
        <TextField label="담당 팀" />
        <Grid size={{ xs: 1, sm: 2 }}><TextField label="담당자" /></Grid>
      </Grid>
    </div>
  );
}`;

const componentCss = `/* app.css: className을 지정한 Button 하나만 바뀝니다. */
.brandButton {
  --ids-button-bg: #6d28d9;
  --ids-button-bg-hover: #5b21b6;
  --ids-button-bg-pressed: #4c1d95;
  --ids-button-text: #ffffff;
}`;

const componentCode = `import { Button } from '@idenflu/idf-ui-react';

export function PublishActions() {
  return (
    <>
      <Button className="brandButton">게시하기</Button>
      <Button variant="outline">미리보기</Button>
    </>
  );
}`;

const elementCss = `/* app.css: classNames.trigger를 받은 트리거만 바뀝니다. */
.teamTrigger {
  --ids-control-radius: 12px;
}`;

const elementCode = `import { Select } from '@idenflu/idf-ui-react';

export function TeamSelect() {
  return (
    <Select
      label="담당 팀"
      classNames={{ trigger: 'teamTrigger' }}
      defaultValue="design"
      options={[
        { value: 'design', label: '디자인' },
        { value: 'development', label: '개발' },
      ]}
    />
  );
}`;

// The preview applies the copied declarations to its own box instead of the docs site root,
// so only the example on the right changes and the rest of this page keeps its styles.
const appPreviewCss = appCss
  .replace(/\[data-theme="dark"\]/g, '[data-theme="dark"] .customization-app-preview')
  .replace(/:root/g, ".customization-app-preview");

const statusOptions = [
  { value: "all", label: "전체" },
  { value: "done", label: "완료" },
];
const teamOptions = [
  { value: "design", label: "디자인" },
  { value: "development", label: "개발" },
];

function Comparison({
  scope,
  customLabel,
  children,
}: {
  scope: string;
  customLabel: string;
  children: (custom: boolean) => React.ReactNode;
}) {
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap="var(--ids-space-06)" alignItems="start" data-customization={scope}>
      <section className="site-example" data-scope="default" aria-label={`${customLabel}: 기본 모양`}>
        <h3 className="site-example-title">기본 모양</h3>
        {children(false)}
      </section>
      <section className="site-example" data-scope="custom" aria-label={`${customLabel}: 재정의 적용`}>
        <h3 className="site-example-title">재정의 적용 · {customLabel}</h3>
        {children(true)}
      </section>
    </Grid>
  );
}

function ScopeCode({ css, code, name }: { css: string; code: string; name: string }) {
  return (
    <div className="site-stack">
      <CodeBlock code={css} language="css" copy aria-label={`${name} CSS 코드`} />
      <CodeBlock code={code} language="tsx" copy maxHeight={480} aria-label={`${name} React 코드`} />
    </div>
  );
}

function ApiLinks({ items }: { items: readonly { href: string; label: string }[] }) {
  return (
    <p className="site-caption">
      관련 API:{" "}
      {items.map((item, index) => (
        <React.Fragment key={item.href}>
          {index > 0 && " · "}
          <a href={item.href}>{item.label}</a>
        </React.Fragment>
      ))}
    </p>
  );
}

export function CustomizationPage() {
  return (
    <>
      <style>{[appPreviewCss, areaCss, compactGridCss, componentCss, elementCss].join("\n\n")}</style>
      <Section
        id="customization-order"
        title="앱 CSS 불러오기 순서"
        description="재정의는 앱 CSS 한 파일에 모으고 패키지의 styles.css 다음에 불러옵니다. 패키지 규칙과 우선순위가 같으면 나중에 불러온 앱 규칙이 적용됩니다."
      >
        <CodeBlock code={entry} language="tsx" copy aria-label="앱 CSS 불러오기 코드" />
        <p className="site-caption">
          styles.css를 불러오는 방법은 <a href="#/installation?section=installation-styles-title">Installation의 스타일 불러오기</a>를 따릅니다.
        </p>
      </Section>
      <Section
        id="customization-precedence"
        title="우선순위와 변수 상속"
        description="공개 CSS 변수는 CSS 상속을 따릅니다. 어디에 지정하느냐가 적용 범위를 정합니다."
      >
        <ul className="site-install-notes">
          <li>
            패키지는 공개 변수를 컴포넌트 요소에 선언하지 않고 기본값과 함께 읽기만 합니다. 따라서 가장 가까운 조상에 지정한 값이 적용되고, 지정한 범위 밖의 컴포넌트는 기본값을 유지합니다.
          </li>
          <li>
            패키지의 색 기본값은 <code>:where()</code>로, 모서리·높이 기본값은 <code>:root</code> 하나로 선언되어 있습니다. 그래서 나중에 불러온 앱의 <code>:root</code>와 <code>[data-theme="dark"]</code> 규칙이 그대로 적용됩니다.
          </li>
          <li>
            앱 전체는 <code>:root</code>, 일부 영역은 그 영역 요소의 클래스, 컴포넌트 하나는 <code>className</code>, 컴포넌트 안의 특정 요소는 <code>classNames</code>에 지정합니다.
          </li>
          <li>
            공개 변수·<code>className</code>·<code>classNames</code>만으로 조정하므로 <code>.ids</code>로 시작하는 내부 클래스 선택자와 <code>!important</code>가 필요하지 않습니다.
          </li>
          <li>
            다크 색 변수는 다크 영역마다 다시 선언됩니다. <code>:root[data-theme="dark"]</code>에 지정한 값은 <code>&lt;html&gt;</code> 전체가 다크일 때만 적용되므로, 화면 일부만 다크일 때도 쓰려면 <code>[data-theme="dark"]</code>에 지정합니다. <code>:root</code>에만 지정한 색 변수는 다크 영역 안에서 패키지의 다크 값으로 바뀝니다.
          </li>
        </ul>
      </Section>
      <Section
        id="customization-variables"
        numbered={false}
        title="공통 변수"
        description="여러 컴포넌트가 함께 읽는 변수입니다. 한 컴포넌트에만 쓰는 변수는 그 컴포넌트 문서의 스타일 섹션에 있습니다."
      >
        <ReferenceTable
          label="공통 CSS 변수"
          rows={[
            ["--ids-control-radius", "CSS 변수", "0", "Card, 버튼과 필드, Select 계열과 팝업, 날짜·시간 선택, Pagination, FileUpload 드롭 영역, Splitter 손잡이, Table 외곽, Tooltip과 차트 툴팁, Alert·Toast, CodeBlock·Slides, Stepper 번호와 SegmentedProgress 구간의 모서리입니다. 차트의 막대는 --ids-chart-bar-radius로 따로 바꿉니다."],
            ["--ids-focus", "CSS 변수", "라이트 #1062D3 · 다크 #7FABEE", "버튼·입력·선택 컨트롤과 Tree·Table·List의 키보드 포커스 링입니다. Button은 링 안쪽에 --ids-canvas 선을 그려 채움색과 구분합니다. 오류 상태의 입력은 --ids-border-danger 링을, 강제 색상 모드는 시스템 Highlight 색을 사용합니다."],
            ["--ids-control-base-height", "CSS 변수", "36px", "md 높이입니다. sm은 4px 낮고 lg는 4px 높습니다. 컴포넌트의 className이나 상위 영역에 지정합니다."],
            ["--ids-font-size-base", "CSS 변수", "0.875rem", "글자 크기의 기준(14px)입니다. 본문·캡션·컨트롤·제목의 크기를 이 값에서 계산하므로 :root에 길이 단위로 지정합니다. 일부 영역만 바꿀 때는 --ids-font-size-body 같은 역할 변수를 지정합니다."],
            ["--ids-line-height-base", "CSS 변수", "1.375rem", "행간의 기준(22px)입니다. --ids-font-size-base와 같은 방식으로 지정합니다."],
            ["--ids-space-unit", "CSS 변수", "0.25rem", "간격 토큰 --ids-space-01부터 --ids-space-20까지의 한 단계(4px)입니다."],
            ["--ids-font-family-body", "CSS 변수", "Pretendard Variable", "본문과 컨트롤의 글꼴입니다."],
          ]}
        />
        <p className="site-caption">
          컴포넌트별 변수:{" "}
          <a href="#/components/buttons?section=button-styles-title">Button</a> ·{" "}
          <a href="#/components/text-fields?section=text-fields-styles-title">필드</a> ·{" "}
          <a href="#/components/badge?section=badge-styles-title">Badge</a> ·{" "}
          <a href="#/components/chips?section=chips-styles-title">Chip</a> ·{" "}
          <a href="#/components/dialog?section=dialog-styles-title">Dialog</a> ·{" "}
          <a href="#/components/toast?section=toast-api-title">Toast</a> ·{" "}
          <a href="#/components/spinner?section=spinner-styles-title">Spinner</a> ·{" "}
          <a href="#/components/grid?section=grid-styles-title">Grid 분기점</a> ·{" "}
          <a href="#/components/charts?section=charts-style-title">차트</a>. 전환 시간과 그림자, 쌓임 순서는{" "}
          <a href="#/foundations/motion">Motion</a>과 <a href="#/foundations/elevation">Elevation</a>에서 확인합니다.
        </p>
      </Section>
      <Section
        id="customization-app"
        title="앱 전체: 모서리와 포커스 색"
        description=':root에 공통 모서리와 포커스 색을, [data-theme="dark"]에 다크 테마의 포커스 색을 지정합니다. 아래 미리보기는 같은 선언을 :root 대신 미리보기 영역에 적용합니다.'
      >
        <Comparison scope="app" customLabel=":root">
          {(custom) => (
            <div className={custom ? "customization-app-preview site-stack" : "site-stack"}>
              <TextField label={custom ? "이메일 · 재정의" : "이메일 · 기본"} defaultValue="haneul@example.com" />
              <div className="site-row">
                <Button>저장</Button>
                <Button variant="outline">취소</Button>
              </div>
            </div>
          )}
        </Comparison>
        <p className="site-caption">입력이나 버튼으로 Tab을 눌러 이동하면 포커스 링 색을 비교할 수 있습니다.</p>
        <ScopeCode css={appCss} code={appCode} name="앱 전체" />
        <ApiLinks
          items={[
            { href: "#/foundations/border-radius", label: "Border & Radius" },
            { href: "#/components/buttons?section=button-api-title", label: "Button API" },
            { href: "#/components/text-fields?section=text-fields-api-title", label: "TextField API" },
          ]}
        />
      </Section>
      <Section
        id="customization-area"
        title="영역: 필터 영역의 컨트롤 높이"
        description="상위 요소의 클래스에 --ids-control-base-height를 지정하면 그 안의 sm·md·lg 높이가 함께 바뀝니다. 영역 밖의 컨트롤은 그대로입니다."
      >
        <Comparison scope="area" customLabel=".compactFilter">
          {(custom) => (
            <div className={custom ? "compactFilter site-stack" : "site-stack"}>
              <TextField label={custom ? "검색어 · 필터 영역" : "검색어 · 기본"} />
              <Select label={custom ? "상태 · 필터 영역" : "상태 · 기본"} defaultValue="all" options={statusOptions} />
              <div className="site-row">
                <Button>검색</Button>
              </div>
            </div>
          )}
        </Comparison>
        <ScopeCode css={areaCss} code={areaCode} name="영역" />
        <ApiLinks
          items={[
            { href: "#/components/text-fields?section=text-fields-api-title", label: "TextField API" },
            { href: "#/components/select?section=select-styles-title", label: "Select 스타일" },
            { href: "#/foundations/sizes", label: "Sizes" },
          ]}
        />
      </Section>
      <TypographyCustomization />
      <Section
        id="customization-grid"
        title="Grid 분기점 바꾸기"
        description="앱 전체의 기준은 :root에, 특정 영역의 기준은 해당 영역의 클래스에 지정합니다. 각 Grid는 자신의 콘텐츠 너비로 열 수를 정합니다. 자식의 size도 같은 기준을 따릅니다."
      >
        <Comparison scope="grid" customLabel="sm 20rem">
          {(custom) => (
            <div className={custom ? "compactGrid" : undefined}>
              <Grid container columns={{ xs: 1, sm: 2 }} gap="space-03" maxWidth="24rem">
                <TextField label="프로젝트명" />
                <TextField label="담당 팀" />
                <Grid size={{ xs: 1, sm: 2 }}><TextField label="담당자" /></Grid>
              </Grid>
            </div>
          )}
        </Comparison>
        <p className="site-caption">
          두 예제의 최대 너비는 24rem입니다. 20rem 이상에서 재정의 예제의 첫 두 필드가
          한 줄에 놓이고 담당자는 아래 두 칸을 채웁니다. 20rem보다 좁으면 둘 다 한 열입니다.
        </p>
        <p className="site-caption">
          xs는 0으로 고정합니다. sm, md, lg, xl에는 양의 px 또는 rem 값을 작은 순서대로
          지정하세요. 단위가 잘못된 값은 해당 구간의 기본값을 사용하고, 구간이 겹치거나
          순서가 바뀌면 전체 기본값을 사용합니다.
        </p>
        <ScopeCode css={gridCss} code={gridCode} name="Grid 분기점" />
        <ApiLinks items={[{ href: "#/components/grid?section=grid-api-title", label: "Grid API" }]} />
      </Section>
      <Section
        id="customization-component"
        title="컴포넌트 하나: Button 배경"
        description="className을 지정한 Button 하나의 기본·호버·눌림 배경을 바꿉니다. --ids-button-bg만 바꾸면 호버·눌림은 기본값을 유지하므로 세 값을 함께 지정합니다."
      >
        <Comparison scope="component" customLabel="className">
          {(custom) => (
            <div className="site-row">
              <Button className={custom ? "brandButton" : undefined}>게시하기</Button>
              <Button variant="outline">미리보기</Button>
            </div>
          )}
        </Comparison>
        <ScopeCode css={componentCss} code={componentCode} name="컴포넌트 하나" />
        <ApiLinks items={[{ href: "#/components/buttons?section=button-api-title", label: "Button API" }, { href: "#/components/buttons?section=button-styles-title", label: "Button 스타일" }]} />
      </Section>
      <Section
        id="customization-element"
        title="내부 요소: Select 트리거 모서리"
        description="classNames.trigger에 클래스를 지정하면 라벨과 옵션 목록은 그대로 두고 트리거의 모서리만 바뀝니다."
      >
        <Comparison scope="element" customLabel="classNames.trigger">
          {(custom) => (
            <Select
              label={custom ? "담당 팀 · 트리거 재정의" : "담당 팀 · 기본"}
              classNames={custom ? { trigger: "teamTrigger" } : undefined}
              defaultValue="design"
              options={teamOptions}
            />
          )}
        </Comparison>
        <ScopeCode css={elementCss} code={elementCode} name="내부 요소" />
        <ApiLinks
          items={[
            { href: "#/components/select?section=select-props-title", label: "Select 속성(classNames)" },
            { href: "#/components/select?section=select-styles-title", label: "Select 스타일" },
          ]}
        />
      </Section>
    </>
  );
}
