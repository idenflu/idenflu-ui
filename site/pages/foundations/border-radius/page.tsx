import * as React from "react";
import {
  Button,
  Card,
  CardDescription,
  CardTitle,
  CodeBlock,
  Divider,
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
import { Section } from "../../../components/Section";
import { fieldBorderSteps } from "../foundation-scales";
import {
  PlatformNote,
  RelatedLinks,
  TokenName,
  ValueSource,
  formatDefault,
  readColors,
  readLengths,
  useRootSnapshot,
} from "../foundation-parts";

// Boundary roles in the order a screen reads them: areas, controls, fields, then states.
const colorRoles = [
  { name: "--ids-border", use: "카드·패널처럼 영역을 나누는 구조 경계" },
  { name: "--ids-border-subtle", use: "영역 안의 약한 구분선" },
  { name: "--ids-control-border", use: "슬라이더 트랙·달력의 오늘 표시 등 컨트롤 경계" },
  { name: "--ids-border-danger", use: "오류 상태 입력의 경계와 포커스 링" },
  { name: "--ids-focus", use: "키보드 포커스 링" },
] as const;
const radii = ["0", "4px", "8px"] as const;
const stepLabel = (token: string) => `Neutral ${token.replace("--ids-color-neutral-", "")}`;

const borderCss = `/* app.css: styles.css 다음에 불러옵니다. */
:root {
  --ids-control-radius: 4px;
}

/* 연회색 영역의 입력은 바깥 배경과 3:1을 유지하도록 경계를 한 단계 진하게 합니다. */
.grayPanel {
  background: var(--ids-surface);
  --ids-field-border: var(--ids-color-neutral-500);
}`;

const borderCode = `import { Card, CardTitle, Divider, TextField } from '@idenflu/idf-ui-react';

export function AccountCard() {
  return (
    <Card>
      <CardTitle>계정 정보</CardTitle>
      <Divider />
      <TextField label="이름" defaultValue="김하늘" />
      <TextField
        label="이메일"
        defaultValue="haneul@"
        error="이메일 형식을 확인하세요."
      />
    </Card>
  );
}`;

const related = [
  { href: "#/foundations/colors?section=colors-boundaries-title", title: "Colors", text: "입력 경계와 상태 색의 대비 기준" },
  { href: "#/foundations/states", title: "Interaction states", text: "호버·포커스·오류 상태의 표현" },
  { href: "#/customization?section=customization-app-title", title: "Customization", text: "앱 전체의 모서리와 포커스 색 바꾸기" },
  { href: "#/components/text-fields?section=text-fields-styles-title", title: "TextField 스타일", text: "필드 테두리와 배경 변수" },
] as const;

export function BorderRadiusDemos() {
  const current = useRootSnapshot(() => {
    const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const fieldColor = `--ids-field-border, var(--ids-border-field, var(${fieldBorderSteps[theme].base}))`;
    return {
      colors: readColors(colorRoles.map((role) => role.name)),
      field: readColors([fieldColor])[fieldColor],
      radius: readLengths(["--ids-control-radius"])["--ids-control-radius"],
    };
  });
  return (
    <>
      <Section
        id="border-radius-when"
        title="언제 쓰는가"
        description="경계선은 영역과 컨트롤의 범위를, 색이 다른 경계와 링은 상태를 알려줍니다. 모서리는 컨트롤 전체가 같은 값을 공유합니다."
      >
        <ul className="site-install-notes">
          <li>기본 카드와 패널은 <code>--ids-border</code>로 감싸고, 그 안의 구분은 더 약한 <code>--ids-border-subtle</code>로 나눕니다.</li>
          <li>입력 경계는 바깥 배경과 3:1 이상 대비되도록 영역 경계보다 선명하게 표시합니다.</li>
          <li>오류는 <code>--ids-border-danger</code>, 키보드 포커스는 <code>--ids-focus</code> 링으로 표시하며 오류 입력은 포커스 중에도 위험색을 유지합니다.</li>
          <li><code>--ids-control-radius</code>로 카드와 버튼·입력·선택 컨트롤의 모서리를 함께 바꿉니다. 기본값은 {formatDefault("--ids-control-radius")}입니다.</li>
          <li>차트의 막대는 이 값을 따르지 않습니다. 길이를 읽기 쉽도록 <a href="#/components/charts?section=charts-style-title"><code>--ids-chart-bar-radius</code></a>로 따로 바꾸며 기본값은 0입니다.</li>
        </ul>
      </Section>
      <Section
        id="border-radius-difference"
        title="어떤 차이가 보이는가"
        description="같은 화면 안에서도 경계의 역할에 따라 선의 진하기와 색이 다릅니다."
      >
        <Grid container columns={{ xs: 1, sm: 2 }} gap="var(--ids-space-06)" alignItems="start">
          <div className="site-example">
            <h3 className="site-example-title">영역 경계와 안쪽 구분</h3>
            <p className="site-caption">카드는 --ids-border, 카드 안의 구분선은 --ids-border-subtle입니다.</p>
            <Card>
              <CardTitle>프로젝트 요약</CardTitle>
              <CardDescription>이번 주에 바뀐 항목입니다.</CardDescription>
              <Divider />
              <CardDescription>검토 대기 3건 · 완료 12건</CardDescription>
            </Card>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">입력 경계와 오류</h3>
            <p className="site-caption">
              기본 입력 경계는 라이트 {stepLabel(fieldBorderSteps.light.base)}, 다크 {stepLabel(fieldBorderSteps.dark.base)}입니다. 오류는 위험색 경계와 문구를 함께 표시합니다.
            </p>
            <div className="site-stack">
              <TextField label="이름" defaultValue="김하늘" />
              <TextField label="이메일" defaultValue="haneul@" error="이메일 형식을 확인하세요." />
            </div>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">포커스</h3>
            <p className="site-caption">
              키보드로 이동하면 경계 대신 2px --ids-focus 링이 보입니다. 위 입력으로 Tab을 눌러 확인해보세요.
            </p>
            <div className="foundation-focus-sample" aria-hidden="true">
              포커스 링 · --ids-focus
            </div>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">모서리</h3>
            <p className="site-caption">
              --ids-control-radius만 바꾼 미리보기입니다. 버튼과 입력이 같은 모서리를 사용합니다.
            </p>
            <div className="foundation-radius-samples">
              {radii.map((radius) => (
                <div
                  key={radius}
                  className="foundation-radius-sample"
                  data-radius={radius}
                  style={{ "--ids-control-radius": radius } as React.CSSProperties}
                >
                  <code>{radius === "0" ? "0 · 기본" : radius}</code>
                  <Button size="sm">확인</Button>
                  <TextField size="sm" label={`모서리 ${radius}`} hideLabel defaultValue="입력" />
                </div>
              ))}
            </div>
          </div>
        </Grid>
      </Section>
      <Section
        id="border-radius-web"
        title="Web에서 어떻게 표현하는가"
        description="경계 색은 테마마다 다른 CSS 변수이고, 모서리는 테마와 관계없는 길이 변수입니다."
      >
        <PlatformNote platform="Web" />
        <TableContainer label="경계와 모서리 토큰">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">토큰</TableHeaderCell>
                <TableHeaderCell scope="col">라이트 기본값</TableHeaderCell>
                <TableHeaderCell scope="col">다크 기본값</TableHeaderCell>
                <TableHeaderCell scope="col">현재 값</TableHeaderCell>
                <TableHeaderCell scope="col">용도</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {colorRoles.map((role) => (
                <TableRow key={role.name} data-border-token={role.name}>
                  <TableCell>
                    <TokenName name={role.name} />
                  </TableCell>
                  <TableCell>{formatDefault(role.name, "light")}</TableCell>
                  <TableCell>{formatDefault(role.name, "dark")}</TableCell>
                  <TableCell data-cell="current">{current.colors[role.name]}</TableCell>
                  <TableCell>{role.use}</TableCell>
                </TableRow>
              ))}
              <TableRow data-border-token="--ids-field-border">
                <TableCell>
                  <TokenName name="--ids-field-border" />
                </TableCell>
                <TableCell>
                  {stepLabel(fieldBorderSteps.light.base)} {formatDefault(fieldBorderSteps.light.base, "light")}
                </TableCell>
                <TableCell>
                  {stepLabel(fieldBorderSteps.dark.base)} {formatDefault(fieldBorderSteps.dark.base, "dark")}
                </TableCell>
                <TableCell data-cell="current">{current.field}</TableCell>
                <TableCell>입력 경계. 지정하지 않으면 바깥 배경에 맞춘 패키지 기본값을 사용합니다. secondary 외곽선 버튼도 같은 기본값을 쓰며 --ids-button-border로 따로 바꿉니다.</TableCell>
              </TableRow>
              <TableRow data-border-token="--ids-control-radius">
                <TableCell>
                  <TokenName name="--ids-control-radius" />
                </TableCell>
                <TableCell>{formatDefault("--ids-control-radius", "light")}</TableCell>
                <TableCell>{formatDefault("--ids-control-radius", "dark")}</TableCell>
                <TableCell data-cell="current">{current.radius}px</TableCell>
                <TableCell>카드·버튼·입력·선택 컨트롤과 팝업, 차트 툴팁의 모서리. 차트의 막대는 제외합니다.</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
        <ValueSource />
        <CodeBlock code={borderCss} language="css" copy aria-label="경계와 모서리 CSS 코드" />
      </Section>
      <Section
        id="border-radius-react"
        title="React에서 어떻게 적용하는가"
        description="Card와 Divider는 영역 경계를, TextField의 error는 오류 경계와 문구를 함께 표시합니다. 모서리와 경계 색은 앱 CSS의 변수로 바꿉니다."
      >
        <PlatformNote platform="React" />
        <CodeBlock code={borderCode} language="tsx" copy maxHeight={480} aria-label="경계 React 코드" />
      </Section>
      <Section id="border-radius-related" title="관련 기준">
        <RelatedLinks items={related} />
      </Section>
    </>
  );
}
