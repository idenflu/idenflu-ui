import * as React from "react";
import {
  Grid,
  Button,
  CodeBlock,
  Icon,
  Select,
  Switch,
  Table,
  TableContainer,
  TableHeader,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  TextField,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { controlSizes, iconSize, switchSizes } from "../foundation-scales";
import {
  PlatformNote,
  RelatedLinks,
  TokenName,
  ValueSource,
  readLengths,
  tokenNumber,
  useRootSnapshot,
} from "../foundation-parts";

/**
 * One calculation for the table and the example captions: the control base height plus the
 * size offset, and the space token of the inline padding. The table passes the package
 * defaults from tokens.json and the captions pass the values the root computes now.
 */
function sizeValues(baseHeight: number | undefined, length: (token: string) => number | undefined) {
  return controlSizes.map((item) => ({
    ...item,
    height: baseHeight === undefined ? undefined : baseHeight + item.heightOffset,
    padding: length(item.paddingToken),
  }));
}

const defaults = sizeValues(tokenNumber("--control-base-height"), (token) => tokenNumber(token));
const px = (value: number | undefined) => (value === undefined ? "—" : `${Math.round(value * 100) / 100}px`);
const offsetText = (offset: number) =>
  offset === 0 ? "--control-base-height" : `--control-base-height ${offset > 0 ? "+" : "−"} ${Math.abs(offset)}px`;
const controlRowHeight = "calc(var(--control-base-height) + 4px)";
const fieldRowHeight = "calc(var(--control-base-height) + 4px + var(--line-height-control) + var(--space-02))";

const sizeCss = `/* app.css: 이 영역 안의 sm·md·lg가 함께 4px 낮아집니다. */
.denseToolbar {
  --control-base-height: 32px;
}`;

const sizeCode = `import { Button, Icon, Select, Switch, TextField } from '@idenflu/idf-ui-react';

// 한 줄에 놓는 컨트롤은 같은 size를 지정해 높이와 좌우 패딩을 맞춥니다.
export function ToolbarControls() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 'var(--space-02)' }}>
      <TextField size="sm" label="검색어" />
      <Select
        size="sm"
        label="상태"
        defaultValue="all"
        options={[
          { value: 'all', label: '전체' },
          { value: 'done', label: '완료' },
        ]}
      />
      <Button size="sm">
        <Icon name="plus" />
        추가
      </Button>
      <Switch size="sm" label="알림" defaultChecked />
    </div>
  );
}`;

const related = [
  { href: "#/foundations/spacing", title: "Spacing", text: "좌우 패딩이 읽는 간격 단계" },
  { href: "#/foundations/icons", title: "Icons", text: "아이콘 목록과 크기 규칙" },
  { href: "#/components/buttons?section=button-api-title", title: "Button API", text: "size와 Button 스타일 토큰" },
  { href: "#/foundations/tokens?section=token-web-react-control-base-height", title: "Design Tokens", text: "--control-base-height의 토큰 상세" },
] as const;

export function SizeDemos() {
  const [message, setMessage] = React.useState("");
  const current = useRootSnapshot(() => {
    const lengths = readLengths(["--control-base-height", ...controlSizes.map((item) => item.paddingToken)]);
    return sizeValues(lengths["--control-base-height"], (token) => lengths[token]);
  });
  return (
    <>
      <Section
        id="sizes-when"
        title="언제 쓰는가"
        numbered={false}
        description="sm·md·lg는 버튼·입력·선택 컨트롤이 같은 줄에서 높이와 좌우 패딩을 맞추는 단계입니다."
      >
        <ul className="site-install-notes">
          <li>기본은 md입니다. 도구 막대나 표 안처럼 좁은 곳은 sm, 주요 입력 화면은 lg를 사용합니다.</li>
          <li>한 줄에 놓는 컨트롤은 같은 size를 지정합니다. 높이가 다르면 기준선이 어긋나 보입니다.</li>
          <li>
            높이는 <code>--control-base-height</code>, 좌우 패딩은 간격 단계를 따릅니다. 버튼 안 아이콘과 Switch는 정해진 크기를 유지합니다.
          </li>
        </ul>
      </Section>
      <Section
        title="사이즈 토큰"
        description="표는 패키지 기본값입니다. 공통 컨트롤 규칙과 컴포넌트별로 측정한 항목을 나눠 표시하며, 아래 예시는 현재 화면 조정 값을 반영합니다."
      >
        <TableContainer label="공통 컨트롤 규칙">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">Size</TableHeaderCell>
                <TableHeaderCell scope="col">높이 · --control-height</TableHeaderCell>
                <TableHeaderCell scope="col">좌우 패딩 · --control-padding-inline</TableHeaderCell>
                <TableHeaderCell scope="col">계산</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {defaults.map((item) => (
                <TableRow key={item.size} data-size-row={item.size}>
                  <TableCell>
                    {item.size}
                    {item.size === "md" ? " · 기본" : ""}
                  </TableCell>
                  <TableCell data-cell="height">{px(item.height)}</TableCell>
                  <TableCell data-cell="padding">{px(item.padding)}</TableCell>
                  <TableCell>
                    <code>{offsetText(item.heightOffset)}</code> · <code>{item.paddingToken}</code>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TableContainer label="컴포넌트별 측정 항목">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">Size</TableHeaderCell>
                <TableHeaderCell scope="col">
                  Button 안 아이콘 · <code>{'<Icon name="plus" />'}</code>
                </TableHeaderCell>
                <TableHeaderCell scope="col">Switch 트랙</TableHeaderCell>
                <TableHeaderCell scope="col">Switch 손잡이</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {controlSizes.map((item) => (
                <TableRow key={item.size} data-measure-row={item.size}>
                  <TableCell>{item.size}</TableCell>
                  <TableCell data-cell="icon">
                    {iconSize} × {iconSize}px
                  </TableCell>
                  <TableCell data-cell="switch">
                    {switchSizes[item.size].width} × {switchSizes[item.size].height}px
                  </TableCell>
                  <TableCell>
                    {switchSizes[item.size].thumb} × {switchSizes[item.size].thumb}px
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <p className="site-caption">
          아이콘은 버튼 안의 <code>{'<Icon name="plus" />'}</code>를 측정한 값으로, 컨트롤 높이와 관계없이 모든 size에서 같습니다. Switch 트랙과 손잡이도 화면 조정의 높이·간격을 따르지 않습니다.
        </p>
      </Section>
      <Section
        title="같은 크기로 조합"
        description="버튼·입력·선택 컨트롤의 크기를 함께 맞춰 비교해보세요. 설명의 높이와 패딩은 현재 화면 조정 값입니다."
      >
        <Grid
          container
          columns={{ xs: 1, md: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          {current.map((size) => (
            <section
              className="site-example site-stack"
              key={size.size}
              aria-label={`${size.name} 예시`}
              data-size-example={size.size}
            >
              <div>
                <h3 className="site-example-title">{size.name}</h3>
                <p className="site-caption" data-size-caption>
                  {size.size} · 높이 {px(size.height)} · 좌우 패딩 {px(size.padding)} · 아이콘 {iconSize}px · Switch{" "}
                  {switchSizes[size.size].width}×{switchSizes[size.size].height}px
                </p>
              </div>
              <div className="site-row" style={{ minHeight: controlRowHeight }}>
                <Button
                  size={size.size}
                  onClick={() => setMessage(`${size.name} 버튼을 눌렀습니다.`)}
                >
                  <Icon name="plus" />
                  새로 만들기
                </Button>
                <Button
                  size={size.size}
                  variant="outline"
                  iconOnly
                  aria-label={`${size.name} 추가`}
                  onClick={() =>
                    setMessage(`${size.name} 아이콘 버튼을 눌렀습니다.`)
                  }
                >
                  <Icon name="plus" />
                </Button>
              </div>
              <div style={{ minHeight: fieldRowHeight }}>
                <TextField
                  label={`${size.size.toUpperCase()} 입력`}
                  size={size.size}
                  defaultValue="Idenflu UI"
                />
              </div>
              <div style={{ minHeight: fieldRowHeight }}>
                <Select
                  label={`${size.size.toUpperCase()} 옵션`}
                  size={size.size}
                  defaultValue="default"
                  options={[
                    { value: "default", label: "기본 옵션" },
                    { value: "other", label: "다른 옵션" },
                  ]}
                />
              </div>
              <Switch
                label={`${size.name} 알림`}
                size={size.size}
                defaultChecked
              />
            </section>
          ))}
        </Grid>
        <p className="component-helper" role="status">
          {message}
        </p>
      </Section>
      <Section
        id="sizes-web"
        title="Web에서 어떻게 표현하는가"
        numbered={false}
        description="컨트롤은 data-size에 맞는 --control-height와 --control-padding-inline을 계산합니다. 영역이나 앱 전체의 높이는 --control-base-height 하나로 조정합니다."
      >
        <PlatformNote platform="Web" />
        <ul className="site-install-notes">
          <li>
            <TokenName name="--control-base-height" /> 기본 {px(tokenNumber("--control-base-height"))}, 현재{" "}
            {px(current.find((item) => item.size === "md")?.height)}
          </li>
          {controlSizes.map((item) => (
            <li key={item.size}>
              {item.size}: 좌우 패딩 <TokenName name={item.paddingToken} />
            </li>
          ))}
        </ul>
        <ValueSource />
        <CodeBlock code={sizeCss} language="css" copy aria-label="크기 CSS 코드" />
      </Section>
      <Section
        id="sizes-react"
        title="React에서 어떻게 적용하는가"
        numbered={false}
        description="Button·TextField·Select·Switch에 같은 size를 지정합니다. 지정하지 않으면 md입니다."
      >
        <PlatformNote platform="React" />
        <CodeBlock code={sizeCode} language="tsx" copy maxHeight={480} aria-label="크기 React 코드" />
      </Section>
      <Section id="sizes-related" title="관련 기준" numbered={false}>
        <RelatedLinks items={related} />
      </Section>
    </>
  );
}
