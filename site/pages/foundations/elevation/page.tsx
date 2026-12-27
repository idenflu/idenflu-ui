import * as React from "react";
import {
  Button,
  Card,
  CardDescription,
  CardTitle,
  CodeBlock,
  Grid,
  Popover,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { scaleUses } from "../foundation-scales";
import {
  PlatformNote,
  RelatedLinks,
  TokenName,
  ValueSource,
  formatDefault,
  readTexts,
  tokenNames,
  useRootSnapshot,
} from "../foundation-parts";

const shadows = tokenNames(/^--ids-shadow-/);
const layers = tokenNames(/^--ids-z-/);

// Surfaces from the page up: cards sit on the page, popups and toasts float, modals block.
const surfaces = [
  { key: "card", title: "카드", detail: "테두리형 · --ids-border 경계", token: undefined },
  { key: "popup", title: "팝업", detail: "Select·Popover·DropdownMenu·날짜 팝업", token: "--ids-shadow-popup" },
  { key: "toast", title: "토스트", detail: "잠시 떠 있는 알림", token: "--ids-shadow-toast" },
  { key: "dialog", title: "모달", detail: "Dialog·Drawer", token: "--ids-shadow-dialog" },
] as const;

const elevationCss = `/* app.css: styles.css 다음에 불러옵니다. */
/* 앱의 고정 헤더는 패키지 팝업과 Toast 아래에 둡니다. */
.appHeader {
  position: sticky;
  top: 0;
  z-index: var(--ids-z-sticky);
}

/* 앱이 직접 만든 떠 있는 패널은 팝업과 같은 그림자를 씁니다. */
.floatingPanel {
  background: var(--ids-surface-raised);
  box-shadow: var(--ids-shadow-popup);
}`;

const elevationCode = `import { Button, Card, CardDescription, CardTitle, Popover } from '@idenflu/idf-ui-react';

// 카드에는 테두리형을 지정하고,
// Popover는 패키지가 팝업 그림자와 최상위 레이어를 적용합니다.
export function ReportCard() {
  return (
    <Card variant="outline">
      <CardTitle>주간 리포트</CardTitle>
      <CardDescription>12월 3주 차 진행 현황입니다.</CardDescription>
      <Popover label="공유 범위" trigger={<Button variant="outline">공유 범위</Button>}>
        <p>링크가 있는 팀원만 볼 수 있습니다.</p>
      </Popover>
    </Card>
  );
}`;

const related = [
  { href: "#/components/popover?section=popover-api-title", title: "Popover API", text: "팝업의 배치와 열림 상태" },
  { href: "#/components/dialog?section=dialog-api-title", title: "Dialog API", text: "모달과 모달이 아닌 Dialog" },
  { href: "#/components/card?section=card-api-title", title: "Card API", text: "카드 표면과 그림자 강도 지정" },
  { href: "#/foundations/border-radius", title: "Border & Radius", text: "카드와 패널의 경계선" },
] as const;

export function ElevationDemos() {
  const current = useRootSnapshot(() => readTexts([...shadows, ...layers]));
  return (
    <>
      <Section
        id="elevation-when"
        title="언제 쓰는가"
        description="높이는 표면이 페이지에 붙어 있는지, 잠시 떠 있는지, 다른 조작을 막는지 알려줍니다."
      >
        <ul className="site-install-notes">
          <li>기본 카드는 <code>--ids-border</code>로 경계를 표시합니다. 화면 조정에서 평면형을 선택하면 배경색으로, 그림자형을 선택하면 카드 전용 그림자로 영역을 구분합니다.</li>
          <li>Select·Popover·DropdownMenu·날짜 팝업처럼 트리거 옆에 잠시 뜨는 표면은 <code>--ids-shadow-popup</code>을 사용합니다.</li>
          <li>Toast는 <code>--ids-shadow-toast</code>, 모달 Dialog·Drawer는 가장 넓게 퍼지는 <code>--ids-shadow-dialog</code>를 사용합니다.</li>
          <li>그림자는 테마마다 값이 다릅니다. 어두운 배경에서도 떠 있는 표면이 구분되도록 Dark 값이 더 짙습니다.</li>
        </ul>
      </Section>
      <Section
        id="elevation-difference"
        title="어떤 차이가 보이는가"
        description="같은 배경 위에서 그림자의 크기와 농도로 표면의 높이를 구분합니다."
      >
        <div className="foundation-surface-stage">
          {surfaces.map((surface) => (
            <div
              key={surface.key}
              className="foundation-surface"
              data-surface={surface.key}
              style={surface.token ? { boxShadow: `var(${surface.token})` } : undefined}
            >
              <strong>{surface.title}</strong>
              <span className="site-caption">{surface.detail}</span>
              {surface.token && <code>{surface.token}</code>}
            </div>
          ))}
        </div>
        <Grid container columns={{ xs: 1, sm: 2 }} gap="var(--ids-space-06)" alignItems="start">
          <div className="site-example">
            <h3 className="site-example-title">실제 카드와 팝업</h3>
            <p className="site-caption">버튼을 누르면 Popover가 팝업 그림자로 카드 위에 열립니다.</p>
            <Card variant="outline">
              <CardTitle>주간 리포트</CardTitle>
              <CardDescription>12월 3주 차 진행 현황입니다.</CardDescription>
              <Popover label="공유 범위" trigger={<Button variant="outline">공유 범위</Button>}>
                <p>링크가 있는 팀원만 볼 수 있습니다.</p>
              </Popover>
            </Card>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">z-index와 최상위 레이어</h3>
            <ul className="site-install-notes">
              <li>모달 Dialog·Drawer와 Popover, DropdownMenu, Select, Tooltip, 날짜·시간 팝업은 브라우저가 지원하면 최상위 레이어(top layer)에 표시되어 앱의 z-index와 관계없이 위에 놓입니다.</li>
              <li>z-index 단계는 Toast, 모달이 아닌 Dialog·Drawer와 Popover API를 지원하지 않는 브라우저의 팝업 순서를 정합니다.</li>
              <li>앱의 고정 헤더·툴바에 <code>--ids-z-sticky</code>를 사용하면 패키지 팝업과 Toast 아래에 놓입니다.</li>
            </ul>
          </div>
        </Grid>
      </Section>
      <Section
        id="elevation-web"
        title="Web에서 어떻게 표현하는가"
        description='그림자는 --ids-shadow-*, 쌓임 순서는 --ids-z-* CSS 변수입니다. 그림자의 Dark 값은 [data-theme="dark"]에 따로 지정합니다.'
      >
        <PlatformNote platform="Web" />
        <TableContainer label="그림자 토큰">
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
              {shadows.map((name) => (
                <TableRow key={name} data-elevation-token={name}>
                  <TableCell>
                    <TokenName name={name} />
                  </TableCell>
                  <TableCell>
                    <code>{formatDefault(name, "light")}</code>
                  </TableCell>
                  <TableCell>
                    <code>{formatDefault(name, "dark")}</code>
                  </TableCell>
                  <TableCell data-cell="current">
                    <code>{current[name]}</code>
                  </TableCell>
                  <TableCell>{scaleUses[name] ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TableContainer label="쌓임 순서 토큰">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">토큰</TableHeaderCell>
                <TableHeaderCell scope="col">기본값</TableHeaderCell>
                <TableHeaderCell scope="col">현재 값</TableHeaderCell>
                <TableHeaderCell scope="col">용도</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {layers.map((name) => (
                <TableRow key={name} data-elevation-token={name}>
                  <TableCell>
                    <TokenName name={name} />
                  </TableCell>
                  <TableCell>{formatDefault(name)}</TableCell>
                  <TableCell data-cell="current">{current[name]}</TableCell>
                  <TableCell>{scaleUses[name] ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <ValueSource />
        <CodeBlock code={elevationCss} language="css" copy aria-label="높이 CSS 코드" />
      </Section>
      <Section
        id="elevation-react"
        title="React에서 어떻게 적용하는가"
        description="패키지의 Popover, DropdownMenu, Dialog, Toast는 그림자와 쌓임 순서를 직접 적용합니다. 앱이 만든 표면만 같은 변수를 읽게 합니다."
      >
        <PlatformNote platform="React" />
        <CodeBlock code={elevationCode} language="tsx" copy maxHeight={480} aria-label="높이 React 코드" />
      </Section>
      <Section id="elevation-related" title="관련 기준">
        <RelatedLinks items={related} />
      </Section>
    </>
  );
}
