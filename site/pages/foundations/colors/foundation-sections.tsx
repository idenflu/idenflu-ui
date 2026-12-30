import * as React from "react";
import {
  CodeBlock,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { PreferenceColors } from "./preference-colors";
import { fieldBorderSteps } from "../foundation-scales";
import {
  PlatformNote,
  RelatedLinks,
  TokenName,
  ValueSource,
  contrastText,
  formatDefault,
  tokenNames,
  type Theme,
} from "../foundation-parts";

// These sections are unnumbered so the numbered section links of Colors keep their targets.

const families = [
  { name: "Neutral", pattern: /^--ids-color-neutral-\d+$/ },
  { name: "Blue", pattern: /^--ids-color-blue-\d+$/ },
  { name: "Red", pattern: /^--ids-color-red-\d+$/ },
  { name: "Green", pattern: /^--ids-color-green-\d+$/ },
  { name: "Amber", pattern: /^--ids-color-amber-\d+$/ },
  { name: "Orange", pattern: /^--ids-color-orange-\d+$/ },
  { name: "Violet", pattern: /^--ids-color-violet-\d+$/ },
  { name: "Slate", pattern: /^--ids-color-slate-\d+$/ },
] as const;

const pairs = [
  { foreground: "--ids-text", background: "--ids-canvas", use: "본문·제목" },
  { foreground: "--ids-text-secondary", background: "--ids-surface-raised", use: "카드 안의 보조 문구" },
  { foreground: "--ids-text-muted", background: "--ids-surface", use: "회색 영역의 부가 문구" },
  { foreground: "--ids-text-danger", background: "--ids-canvas", use: "오류 문구" },
  { foreground: "--ids-text-on-color", background: "--ids-primary", use: "선택한 날짜의 숫자" },
  { foreground: "--ids-text-on-color", background: "--ids-surface-inverse", use: "반전 영역의 문구" },
] as const;

const statuses = [
  { role: "success", label: "완료" },
  { role: "warning", label: "검토 필요" },
  { role: "danger", label: "오류" },
  { role: "info", label: "안내" },
] as const;

const step = (token: string) => `Neutral ${token.replace("--ids-color-neutral-", "")}`;
const contrast = (foreground: string, background: string, theme: Theme) =>
  contrastText(formatDefault(foreground, theme), formatDefault(background, theme));

const boundaries = [
  { place: "라이트 · 흰 화면·기본 카드·팝업", theme: "light", token: fieldBorderSteps.light.base, backgrounds: ["--ids-canvas", "--ids-surface-raised"] },
  { place: "라이트 · 채움 카드 등 --ids-surface 영역", theme: "light", token: fieldBorderSteps.light.onSurface, backgrounds: ["--ids-surface"] },
  { place: "라이트 · 호버", theme: "light", token: fieldBorderSteps.light.hover, backgrounds: ["--ids-surface-raised"] },
  { place: "다크 · 화면·카드·팝업", theme: "dark", token: fieldBorderSteps.dark.base, backgrounds: ["--ids-canvas", "--ids-surface-raised"] },
  { place: "다크 · 호버", theme: "dark", token: fieldBorderSteps.dark.hover, backgrounds: ["--ids-surface-raised"] },
] as const;

const colorCss = `/* app.css: 역할 토큰을 쓰면 라이트·다크에 함께 맞춰집니다. */
.notice {
  color: var(--ids-text);
  background: var(--ids-surface);
  border: 1px solid var(--ids-border);
  border-radius: var(--ids-control-radius);
}

.notice[data-status="error"] {
  color: var(--ids-text-danger);
  border-color: var(--ids-border-danger);
}`;

const related = [
  { href: "#/foundations/border-radius", title: "Border & Radius", text: "경계선과 포커스 링의 역할" },
  { href: "#/foundations/states", title: "Interaction states", text: "호버·눌림·포커스·오류 상태" },
  { href: "#/foundations/tokens", title: "Design Tokens", text: "모든 색 토큰과 라이트·다크 값" },
  { href: "#/customization?section=customization-app-title", title: "Customization", text: "앱 전체의 포커스 색 바꾸기" },
] as const;

export function ColorsWhen() {
  return (
    <Section
      id="colors-when"
      title="언제 쓰는가"
      numbered={false}
      description="색은 역할 토큰으로 고릅니다. 같은 역할 이름이 라이트와 다크에서 각각 대비 기준을 지키는 값으로 바뀝니다."
    >
      <ul className="site-install-notes">
        <li>배경은 <code>--ids-canvas</code>·<code>--ids-surface-raised</code>·<code>--ids-surface</code>, 글자는 <code>--ids-text</code> 계열에서 고릅니다.</li>
        <li>주요 동작·선택·링크와 일반 포커스는 블루(<code>--ids-primary</code>, <code>--ids-focus</code>)를 사용합니다.</li>
        <li>완료·주의·오류·안내는 의미 색을 사용하고, 색만으로 구분하지 않도록 상태명이나 아이콘을 함께 둡니다.</li>
        <li>원시 팔레트(<code>--ids-color-*</code>)는 역할 토큰이 없는 그래프·일러스트에만 직접 사용합니다.</li>
      </ul>
    </Section>
  );
}

export function ColorsFoundationSections() {
  return (
    <>
      <Section
        id="colors-palette"
        title="원시 팔레트"
        numbered={false}
        description="역할 토큰이 참조하는 단계입니다. 팔레트 값은 테마와 관계없이 같습니다. 다크 테마의 배경과 상태색은 역할에 맞춰 별도 값을 사용합니다."
      >
        <div className="foundation-palettes">
          {families.map((family) => (
            <div key={family.name} className="foundation-palette-family">
              <strong>{family.name}</strong>
              <ul className="foundation-palette" aria-label={`${family.name} 팔레트`}>
                {tokenNames(family.pattern).map((name) => (
                  <li key={name} data-palette-token={name}>
                    <span className="foundation-palette-chip" style={{ background: `var(${name})` }} aria-hidden="true" />
                    <code>{name.replace(/^--ids-color-[a-z]+-/, "")}</code>
                    <small>{formatDefault(name)}</small>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="site-caption">
          그래프나 일러스트에서 항목을 구분할 때는 Orange(주황), Violet(보라), Slate(청회색)도 쓸 수 있습니다.
          주의 상태에는 <code>--ids-warning</code>을 사용합니다.
        </p>
        <p className="site-caption">
          <code>--ids-color-brand-100</code>~<code>--ids-color-brand-900</code>은 기본적으로 같은 번호의 Blue 단계를 따릅니다. 다크에서는 강조색(300), 선택 호버(800), 선택 배경(900)에 전용 값을 씁니다. 라이트의 Chip 테두리(350)는 Blue 300을 유지합니다.
        </p>
      </Section>
      <Section
        id="colors-pairs"
        title="테마별 전경·배경 쌍"
        numbered={false}
        description="자주 함께 쓰는 글자와 배경의 대비입니다. 대비는 패키지 기본값으로 계산했고, 미리보기는 현재 테마의 색입니다."
      >
        <TableContainer label="전경·배경 쌍">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">전경</TableHeaderCell>
                <TableHeaderCell scope="col">배경</TableHeaderCell>
                <TableHeaderCell scope="col">용도</TableHeaderCell>
                <TableHeaderCell scope="col">Light 대비</TableHeaderCell>
                <TableHeaderCell scope="col">Dark 대비</TableHeaderCell>
                <TableHeaderCell scope="col">현재 테마</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pairs.map((pair) => (
                <TableRow key={`${pair.foreground} ${pair.background}`}>
                  <TableCell>
                    <TokenName name={pair.foreground} />
                  </TableCell>
                  <TableCell>
                    <TokenName name={pair.background} />
                  </TableCell>
                  <TableCell>{pair.use}</TableCell>
                  <TableCell>{contrast(pair.foreground, pair.background, "light")}</TableCell>
                  <TableCell>{contrast(pair.foreground, pair.background, "dark")}</TableCell>
                  <TableCell>
                    <span
                      className="foundation-pair-sample"
                      style={{ color: `var(${pair.foreground})`, background: `var(${pair.background})` }}
                    >
                      가나다 Aa 123
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Section>
      <Section
        id="colors-boundaries"
        title="입력 경계와 상태 색"
        numbered={false}
        description="입력 경계는 영역 경계와 별도로, 필드 바깥 배경과 3:1 이상 대비되는 단계를 사용합니다. 상태 색은 같은 상태의 옅은 배경 위에서도 글자 대비를 지킵니다."
      >
        <TableContainer label="입력 경계">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">위치</TableHeaderCell>
                <TableHeaderCell scope="col">경계</TableHeaderCell>
                <TableHeaderCell scope="col">바깥 배경 대비</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {boundaries.map((item) => (
                <TableRow key={item.place}>
                  <TableCell>{item.place}</TableCell>
                  <TableCell>
                    {step(item.token)} · {formatDefault(item.token, item.theme)}
                  </TableCell>
                  <TableCell>
                    {item.backgrounds
                      .map((background) => `${background} ${contrast(item.token, background, item.theme)}`)
                      .join(" · ")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <p className="site-caption">
          앱이 회색 영역에 필드를 두면 그 영역에 <code>--ids-field-border: var(--ids-color-neutral-500)</code>을 지정합니다. 포커스하면 경계 대신 <code>--ids-focus</code> 링을, 오류는 <code>--ids-border-danger</code>를 표시합니다.
        </p>
        <TableContainer label="상태 색">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">상태</TableHeaderCell>
                <TableHeaderCell scope="col">글자</TableHeaderCell>
                <TableHeaderCell scope="col">옅은 배경</TableHeaderCell>
                <TableHeaderCell scope="col">Light 대비</TableHeaderCell>
                <TableHeaderCell scope="col">Dark 대비</TableHeaderCell>
                <TableHeaderCell scope="col">현재 테마</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {statuses.map((status) => {
                const text = `--ids-${status.role}`, background = `--ids-${status.role}-lightest`;
                return (
                  <TableRow key={status.role} data-status-role={status.role}>
                    <TableCell>{status.label}</TableCell>
                    <TableCell>
                      <TokenName name={text} />
                    </TableCell>
                    <TableCell>
                      <TokenName name={background} />
                    </TableCell>
                    <TableCell>{contrast(text, background, "light")}</TableCell>
                    <TableCell>{contrast(text, background, "dark")}</TableCell>
                    <TableCell>
                      <span className="foundation-pair-sample" style={{ color: `var(${text})`, background: `var(${background})` }}>
                        {status.label}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Section>
      <PreferenceColors />
      <Section
        id="colors-web"
        title="Web에서 어떻게 표현하는가"
        numbered={false}
        description="역할 토큰은 라이트와 다크 값을 함께 가진 CSS 변수입니다. 앱 CSS가 같은 이름을 읽으면 테마를 바꿀 때 함께 바뀝니다."
      >
        <PlatformNote platform="Web" />
        <ValueSource />
        <CodeBlock code={colorCss} language="css" copy aria-label="색상 CSS 코드" />
      </Section>
      <Section
        id="colors-react"
        title="React에서 어떻게 적용하는가"
        numbered={false}
        description="Button·Badge의 color와 Alert의 severity로 의미 색을 고릅니다. 앱이 만든 영역은 같은 역할 토큰을 style이나 className으로 읽습니다."
      >
        <PlatformNote platform="React" />
        <p className="site-caption">
          복사할 수 있는 전체 코드는 아래 React 사용 예시에 있습니다.
        </p>
        <RelatedLinks items={related} />
      </Section>
    </>
  );
}
