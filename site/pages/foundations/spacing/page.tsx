import * as React from "react";
import {
  CodeBlock,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TextField,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { spaceUses } from "../foundation-scales";
import {
  PlatformNote,
  RelatedLinks,
  TokenName,
  ValueSource,
  formatDefault,
  readLengths,
  tokenHref,
  tokenNames,
  useRootSnapshot,
} from "../foundation-parts";

const steps = tokenNames(/^--ids-space-\d+$/);

const spacingCss = `/* app.css: styles.css 다음에 불러옵니다. */
.projectForm {
  display: grid;
  gap: var(--ids-space-08); /* 그룹 사이 */
}

.projectForm fieldset {
  display: grid;
  gap: var(--ids-space-04); /* 같은 그룹 안 */
}`;

const gridCode = `import { Grid, TextField } from '@idenflu/idf-ui-react';

// 간격 단계를 따릅니다. 앱의 --ids-space-unit이 바뀌면 간격도 함께 바뀝니다.
export function ProjectFields() {
  return (
    <Grid container gap="var(--ids-space-06)" columns={{ xs: 1, sm: 2 }}>
      <TextField label="프로젝트명" defaultValue="Idenflu UI" />
      <TextField label="담당자" defaultValue="김하늘" />
    </Grid>
  );
}

// 숫자는 px로 고정됩니다. 간격 단계가 바뀌어도 24px을 유지합니다.
export function FixedProjectFields() {
  return (
    <Grid container gap={24} columns={{ xs: 1, sm: 2 }}>
      <TextField label="프로젝트명" defaultValue="Idenflu UI" />
      <TextField label="담당자" defaultValue="김하늘" />
    </Grid>
  );
}`;

const related = [
  { href: "#/foundations/sizes", title: "Sizes", text: "컨트롤 좌우 패딩이 읽는 간격 단계" },
  { href: "#/components/grid?section=grid-api-title", title: "Grid API", text: "gap에 토큰 문자열과 숫자를 지정하는 방법" },
  { href: "#/foundations/tokens?section=token-web-react-space-06", title: "Design Tokens", text: "--ids-space-06의 토큰 상세" },
  { href: "#/installation?section=installation-styles-title", title: "Installation", text: "간격 변수가 들어 있는 styles.css 불러오기" },
] as const;

function GroupSample({ grouped }: { grouped: boolean }) {
  return (
    <div className="site-example foundation-group-sample" data-grouped={grouped || undefined}>
      <h3 className="site-example-title">{grouped ? "그룹을 구분한 간격" : "모두 같은 간격"}</h3>
      <p className="site-caption">
        {grouped
          ? "그룹 안은 --ids-space-04, 그룹 사이는 --ids-space-08입니다. 어떤 입력이 함께 묶였는지 보입니다."
          : "모든 입력 사이가 --ids-space-04입니다. 담당자와 시작일이 같은 그룹처럼 보입니다."}
      </p>
      <div className="foundation-group-form">
        <div className="foundation-group" role="group" aria-label={`${grouped ? "구분" : "같은 간격"} 예시의 프로젝트 정보`}>
          {grouped && <p className="foundation-group-title">프로젝트 정보</p>}
          <TextField size="sm" label="프로젝트명" defaultValue="Idenflu UI" />
          <TextField size="sm" label="담당자" defaultValue="김하늘" />
        </div>
        <div className="foundation-group" role="group" aria-label={`${grouped ? "구분" : "같은 간격"} 예시의 일정`}>
          {grouped && <p className="foundation-group-title">일정</p>}
          <TextField size="sm" label="시작일" defaultValue="2026-12-01" />
          <TextField size="sm" label="종료일" defaultValue="2026-12-31" />
        </div>
      </div>
    </div>
  );
}

export function SpacingDemos() {
  const current = useRootSnapshot(() => readLengths(["--ids-space-unit", ...steps]));
  const scaleGrid = React.useRef<HTMLDivElement>(null);
  const fixedGrid = React.useRef<HTMLDivElement>(null);
  // The gaps the two package Grids actually render, read again after every preference change.
  const gaps = useRootSnapshot(() => {
    const gap = (wrapper: HTMLDivElement | null) => {
      const grid = wrapper?.firstElementChild;
      return grid ? parseFloat(getComputedStyle(grid).rowGap) : undefined;
    };
    return { scale: gap(scaleGrid.current), fixed: gap(fixedGrid.current) };
  });
  const px = (value: number | undefined) => (value === undefined ? "—" : `${Math.round(value * 100) / 100}px`);
  return (
    <>
      <Section
        id="spacing-when"
        title="언제 쓰는가"
        description="간격은 요소가 같은 묶음인지 다른 묶음인지 알려줍니다. 정해진 단계 안에서 고르면 화면마다 같은 거리를 같은 뜻으로 읽습니다."
      >
        <ul className="site-install-notes">
          <li>
            같은 그룹 안의 라벨·입력·버튼은 좁은 간격(<code>--ids-space-02</code>~<code>--ids-space-04</code>)으로 붙입니다.
          </li>
          <li>
            필드 묶음·카드처럼 다른 그룹 사이는 넓은 간격(<code>--ids-space-06</code>~<code>--ids-space-08</code>)으로 떼어 놓습니다.
          </li>
          <li>
            단계는 <code>--ids-space-unit</code>(기본 {formatDefault("--ids-space-unit")})의 배수입니다. 앱이나 화면 조정에서 단위를 바꾸면 모든 단계가 같은 비율로 바뀝니다.
          </li>
          <li>
            단위와 관계없이 유지해야 하는 거리, 예를 들어 1px 경계선이나 아이콘 정렬 보정에만 px 값을 씁니다.
          </li>
        </ul>
      </Section>
      <Section
        id="spacing-difference"
        title="어떤 차이가 보이는가"
        description="같은 입력 네 개라도 그룹 안과 그룹 사이의 간격이 다르면 묶음이 먼저 읽힙니다."
      >
        <Grid container columns={{ xs: 1, md: 2 }} gap="var(--ids-space-06)" alignItems="start">
          <GroupSample grouped />
          <GroupSample grouped={false} />
        </Grid>
      </Section>
      <Section
        id="spacing-web"
        title="Web에서 어떻게 표현하는가"
        description="간격 단계는 --ids-space-01부터 --ids-space-20까지의 CSS 변수입니다. 기본값은 패키지 값, 현재 값은 화면 조정을 반영한 값입니다."
      >
        <PlatformNote platform="Web" />
        <TableContainer label="간격 단계" className="foundation-space-table">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">막대</TableHeaderCell>
                <TableHeaderCell scope="col">토큰</TableHeaderCell>
                <TableHeaderCell scope="col">기본값</TableHeaderCell>
                <TableHeaderCell scope="col">현재 값</TableHeaderCell>
                <TableHeaderCell scope="col">권장 용도</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {steps.map((name) => (
                <TableRow key={name} data-space-token={name}>
                  <TableCell>
                    <span className="foundation-space-bar" style={{ inlineSize: `var(${name})` }} aria-hidden="true" />
                  </TableCell>
                  <TableCell>
                    <TokenName name={name} />
                  </TableCell>
                  <TableCell data-cell="default">{formatDefault(name)}</TableCell>
                  <TableCell data-cell="current">{px(current[name])}</TableCell>
                  <TableCell>{spaceUses[name] ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <ValueSource />
        <p className="site-caption">
          변수는 <code>styles.css</code>에 들어 있습니다. 앱에서 불러오는 방법은{" "}
          <a href="#/installation?section=installation-styles-title">Installation의 스타일 불러오기</a>를 따릅니다.
        </p>
        <CodeBlock code={spacingCss} language="css" copy aria-label="간격 CSS 코드" />
      </Section>
      <Section
        id="spacing-react"
        title="React에서 어떻게 적용하는가"
        description="Grid의 gap에 토큰 문자열을 지정하면 간격 단계를 따르고, 숫자를 지정하면 px로 고정됩니다. 화면 조정에서 간격을 125%로 바꾸면 왼쪽은 24px에서 30px로 바뀌고 오른쪽은 24px을 유지합니다."
      >
        <PlatformNote platform="React" />
        <ExampleFrame language="tsx" maxHeight={480} label="간격 React 코드" code={gridCode}>
          <Grid container columns={{ xs: 1, md: 2 }} gap="var(--ids-space-06)" alignItems="start">
            <section className="site-example" aria-labelledby="spacing-scale-title" data-spacing-example="scale">
              <h3 className="site-example-title" id="spacing-scale-title">
                간격 단계를 따름 · <code>gap="var(--ids-space-06)"</code>
              </h3>
              <div ref={scaleGrid}>
                <Grid container gap="var(--ids-space-06)" columns={{ xs: 1, sm: 2 }}>
                  <TextField label="프로젝트명" defaultValue="Idenflu UI" />
                  <TextField label="담당자" defaultValue="김하늘" />
                </Grid>
              </div>
              <p className="site-caption" data-gap-caption>
                기본 {formatDefault("--ids-space-06")} · 현재 간격 {px(gaps.scale)}
              </p>
            </section>
            <section className="site-example" aria-labelledby="spacing-fixed-title" data-spacing-example="fixed">
              <h3 className="site-example-title" id="spacing-fixed-title">
                px 고정 · <code>gap={"{24}"}</code>
              </h3>
              <div ref={fixedGrid}>
                <Grid container gap={24} columns={{ xs: 1, sm: 2 }}>
                  <TextField label="프로젝트명" defaultValue="Idenflu UI" />
                  <TextField label="담당자" defaultValue="김하늘" />
                </Grid>
              </div>
              <p className="site-caption" data-gap-caption>
                고정 24px · 현재 간격 {px(gaps.fixed)}
              </p>
            </section>
          </Grid>
        </ExampleFrame>
        <p className="site-caption">
          <a href={tokenHref("--ids-space-06") ?? "#/foundations/tokens"}>--ids-space-06 토큰 상세</a>에서 같은 기본값과 계산식을 확인할 수 있습니다.
        </p>
      </Section>
      <Section id="spacing-related" title="관련 기준">
        <RelatedLinks items={related} />
      </Section>
    </>
  );
}
