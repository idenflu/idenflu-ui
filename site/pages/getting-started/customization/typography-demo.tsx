import * as React from "react";
import { Box, Button, Caption, CodeBlock, Grid, Heading, NumberField, Segmented, Text } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { readLengths, tokenNumber, useRootSnapshot } from "../../foundations/foundation-parts";
import { typeRoles } from "../../foundations/typography/type-roles";

type Scope = "app" | "area";
/** Pixel values by CSS variable name. */
type Lengths = Readonly<Record<string, number>>;

const scopes: Readonly<Record<Scope, { label: string; selector: string }>> = {
  app: { label: "앱 전체", selector: ":root" },
  area: { label: "특정 영역", selector: ".reportArea" },
};
const scopeOptions = [
  { value: "app", label: scopes.app.label },
  { value: "area", label: scopes.area.label },
];
const roleNames = typeRoles.flatMap((role) => [role.size, role.line]);
const baseNames = ["--ids-font-size-base", "--ids-line-height-base"] as const;
const sizeRange = { min: 10, max: 48 };
const maxLineHeight = 72;

const areaCode = `import { Caption, Heading, Text } from '@idenflu/idf-ui-react';

// app.css의 :root 값은 앱 전체에, .reportArea 값은 이 영역 안에만 적용됩니다.
export function ProjectReport() {
  return (
    <main>
      <Heading as="h1" size="lg">프로젝트 현황</Heading>
      <Text as="p">이번 달에 진행 중인 프로젝트를 확인합니다.</Text>
      <section className="reportArea">
        <Heading>주간 보고</Heading>
        <Heading as="h3" size="sm">디자인 시스템 개편</Heading>
        <Text as="p">컴포넌트 문서와 예제를 정리했습니다.</Text>
        <Caption as="p">마지막 수정 · 2026.11.02</Caption>
      </section>
    </main>
  );
}`;

/**
 * Adds the line heights a larger size needs: text taller than its line would overlap the next
 * one, so a role whose size passes its line height declares that size as the line height too.
 */
function withLineHeights(inherited: Lengths, chosen: Lengths): Lengths {
  const next: Record<string, number> = { ...chosen };
  for (const { size, line } of typeRoles) {
    const fontSize = next[size] ?? inherited[size];
    if ((next[line] ?? inherited[line]) < fontSize) next[line] = fontSize;
  }
  return next;
}

/** One rule with the changed variables in role order, or nothing when the scope is untouched. */
function rule(selector: string, values: Lengths) {
  const declarations = roleNames.filter((name) => name in values).map((name) => `  ${name}: ${values[name]}px;`);
  return declarations.length ? `${selector} {\n${declarations.join("\n")}\n}` : "";
}

/** The same content in both scopes, so only the inherited variables differ. */
function Sample() {
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0} style={{ overflowWrap: "anywhere" }}>
      <Heading as="h4" size="lg">프로젝트 현황</Heading>
      <Heading as="h5">주간 보고</Heading>
      <Heading as="h6" size="sm">디자인 시스템 개편</Heading>
      <Text as="p">컴포넌트 문서와 예제를 정리했습니다. 다음 주에는 표와 입력 화면을 점검합니다.</Text>
      <Caption as="p">마지막 수정 · 2026.11.02</Caption>
    </Box>
  );
}

export function TypographyCustomization() {
  const id = React.useId();
  const [scope, setScope] = React.useState<Scope>("app");
  // Only the values the reader chose. Unset roles keep following the inherited value.
  const [chosen, setChosen] = React.useState<Readonly<Record<Scope, Lengths>>>({ app: {}, area: {} });
  const [resets, setResets] = React.useState(0);
  const root = useRootSnapshot(() => readLengths([...roleNames, ...baseNames]));

  const app = withLineHeights(root, chosen.app);
  const appValues: Lengths = { ...root, ...app };
  const area = withLineHeights(appValues, chosen.area);
  const inherited = scope === "app" ? root : appValues;
  const changed = scope === "app" ? app : area;
  const current: Lengths = { ...inherited, ...changed };

  const appRule = rule(scopes.app.selector, app);
  const areaRule = rule(scopes.area.selector, area);
  const css = [appRule, areaRule].filter(Boolean).join("\n\n");
  // Both selectors stay inside the preview apps, even if other text in this section uses .reportArea.
  const previewCss = [
    rule("#customization-typography .customization-typography-app", app),
    rule("#customization-typography .customization-typography-app .reportArea", area),
  ].join("\n");
  const baseChanged = baseNames.some((name) => root[name] !== tokenNumber(name));

  const setValue = (name: string, value: string | null) => {
    // Leaving a field commits it again. An unchanged value must not pin a raised line height.
    if (value !== null && Number(value) === current[name]) return;
    setChosen((previous) => {
      const next: Record<string, number> = { ...previous[scope] };
      // An empty field or the inherited value removes the declaration.
      if (value === null || Number(value) === inherited[name]) delete next[name];
      else next[name] = Number(value);
      return { ...previous, [scope]: next };
    });
  };
  const reset = () => {
    setChosen((previous) => ({ ...previous, [scope]: {} }));
    // Remounts the fields, which also clears a draft that never became a value.
    setResets((count) => count + 1);
  };
  const field = (name: string, label: string, min: number, max: number) => (
    <NumberField
      label={label}
      value={String(current[name])}
      onValueChange={(value) => setValue(name, value)}
      min={String(min)}
      max={String(max)}
      decimals={2}
      unit="px"
      helperText={`${name in changed ? "변경됨 · " : ""}${scope === "app" ? "현재 기준" : "앱 전체"} ${inherited[name]}px`}
    />
  );

  return (
    <Section
      id="customization-typography"
      title="글자 역할별 크기와 행간"
      description="앱 전체나 특정 영역의 글자 크기와 행간을 역할별로 바꿔 보세요. 바꾼 값은 아래 미리보기와 CSS에만 반영되며, 화면 조정 설정은 그대로입니다."
    >
      <style>{previewCss}</style>
      <div className="site-row">
        <Segmented
          label="적용 범위"
          options={scopeOptions}
          value={scope}
          onValueChange={(value) => setScope(value as Scope)}
        />
        <Button variant="outline" onClick={reset}>
          {scopes[scope].label} 초기화
        </Button>
      </div>
      <p className="site-caption" role="status">
        바꾼 값: 앱 전체 {Object.keys(app).length}개 · 특정 영역 {Object.keys(area).length}개
      </p>
      <div className="site-stack" key={`${scope}-${resets}`}>
        {typeRoles.map((role) => (
          <div className="site-stack" key={role.name} role="group" aria-labelledby={`${id}-${role.size}`}>
            <div>
              <strong id={`${id}-${role.size}`}>{role.name}</strong>
              <p className="site-caption">
                <code>{role.component}</code> · {role.use}
              </p>
            </div>
            <Grid container columns={{ xs: 1, sm: 2 }} gap="space-03" maxWidth="32rem">
              {field(role.size, "글자 크기", sizeRange.min, sizeRange.max)}
              {field(role.line, "행간", current[role.size], maxLineHeight)}
            </Grid>
          </div>
        ))}
      </div>
      <p className="site-caption">
        행간은 글자 크기보다 작게 지정할 수 없습니다. 글자 크기가 행간보다 커지면 행간도 같은 값으로 올리고 CSS에 함께 적습니다.
      </p>
      <Grid container columns={{ xs: 1, sm: 2 }} gap="var(--ids-space-06)" alignItems="start" data-customization="typography">
        <section className="site-example" data-scope="app" aria-label="글자 역할: 앱 전체 미리보기">
          <h3 className="site-example-title">앱 전체 · :root</h3>
          <div className="customization-typography-app">
            <Sample />
          </div>
        </section>
        <section className="site-example" data-scope="area" aria-label="글자 역할: 특정 영역 미리보기">
          <h3 className="site-example-title">특정 영역 · .reportArea</h3>
          <div className="customization-typography-app">
            <div className="reportArea">
              <Sample />
            </div>
          </div>
        </section>
      </Grid>
      <div className="site-stack">
        <CodeBlock
          code={css || "/* 바꾼 값이 없습니다. */"}
          language="css"
          copy={css !== ""}
          aria-label="글자 역할 CSS 코드"
        />
        {baseChanged && (
          <p className="site-caption" data-typography-base>
            화면 조정에서 기준을 글자 {root["--ids-font-size-base"]}px·행간 {root["--ids-line-height-base"]}px로 바꾼 상태입니다. 이 CSS에는 기준값이 없으므로 미리보기와 같게 쓰려면 화면 조정의 CSS 복사도 앱에 함께 넣으세요.
          </p>
        )}
        <CodeBlock code={areaCode} language="tsx" copy maxHeight={480} aria-label="글자 역할 React 코드" />
      </div>
      <ul className="site-install-notes">
        <li>
          모든 역할을 함께 바꾸려면 <code>:root</code>에 <code>--ids-font-size-base</code>와 <code>--ids-line-height-base</code>를 지정합니다. 화면 조정의 글자 크기와 행간이 바꾸는 값입니다.
        </li>
        <li>
          역할 변수를 직접 지정하면 그 역할은 기준값을 바꿔도 따라가지 않습니다. 다시 따라가게 하려면 해당 선언을 지웁니다.
        </li>
        <li>
          역할 크기는 <code>:root</code>에서 계산되어 상속됩니다. 특정 영역에 <code>--ids-font-size-base</code>를 지정해도 역할 크기는 바뀌지 않으므로 이 예제처럼 역할 변수를 지정합니다.
        </li>
        <li>
          글꼴은 <code>--ids-font-family-body</code>로 따로 지정합니다. 크기와 행간을 바꿔도 글꼴은 유지됩니다.
        </li>
        <li>
          Body의 글자 크기는 버튼·입력값·표에도 적용됩니다. 입력값과 탭의 행간은 <code>--ids-line-height-control</code>, 컨트롤 높이는 <code>--ids-control-base-height</code>가 정합니다.
        </li>
        <li>
          예제는 px로 적습니다. 브라우저의 기본 글자 크기 설정을 따르게 하려면 rem으로 바꿔 지정합니다. 기본 설정에서 16px은 1rem입니다.
        </li>
      </ul>
      <p className="site-caption">
        관련 문서: <a href="#/foundations/typography">Typography</a> · <a href="#/components/typography">Heading · Text · Caption</a>
      </p>
    </Section>
  );
}
