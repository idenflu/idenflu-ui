import * as React from "react";
import {
  Button,
  CodeBlock,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { MotionControl, useReducedMotion } from "../../../motion-control";
import { usePreferences } from "../../../controls";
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

const motionTokens = tokenNames(/^--ids-motion-/);

// The same move with no transition first, then each duration with its documented curve.
const tracks = [
  { key: "none", label: "전환 없음", duration: undefined, easing: undefined },
  { key: "fast", label: "--ids-motion-fast · --ids-motion-easing", duration: "--ids-motion-fast", easing: "--ids-motion-easing" },
  { key: "normal", label: "--ids-motion-normal · --ids-motion-easing-out", duration: "--ids-motion-normal", easing: "--ids-motion-easing-out" },
  { key: "slow", label: "--ids-motion-slow · --ids-motion-easing", duration: "--ids-motion-slow", easing: "--ids-motion-easing" },
] as const;

const motionCss = `/* app.css: styles.css 다음에 불러옵니다. */
.detailPanel {
  opacity: 0;
  visibility: hidden;
  transition:
    opacity var(--ids-motion-normal) var(--ids-motion-easing-out),
    visibility var(--ids-motion-normal);
}

.detailPanel[data-open] {
  opacity: 1;
  visibility: visible;
}

/* 운영체제의 움직임 줄이기 설정을 켜면 바로 바뀝니다. */
@media (prefers-reduced-motion: reduce) {
  .detailPanel {
    transition: none;
  }
}`;

const motionCode = `import { useState } from 'react';
import { Button } from '@idenflu/idf-ui-react';

// .detailPanel의 전환과 움직임 줄이기 규칙은 app.css에 둡니다.
export function DetailToggle() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button
        variant="outline"
        aria-expanded={open}
        aria-controls="detail-panel"
        onClick={() => setOpen((value) => !value)}
      >
        상세 보기
      </Button>
      <p id="detail-panel" className="detailPanel" data-open={open || undefined}>
        마지막 배포 2026-12-18 14:20
      </p>
    </div>
  );
}`;

const related = [
  { href: "#/foundations/states", title: "Interaction states", text: "호버·포커스·선택 상태 전환" },
  { href: "#/components/dialog?section=dialog-api-title", title: "Dialog API", text: "등장 애니메이션이 있는 모달" },
  { href: "#/components/progress", title: "Progress", text: "값 변화 애니메이션" },
  { href: "#/components/charts?section=charts-motion-title", title: "Charts", text: "첫 표시와 값 변경 모션" },
  { href: "#/foundations/tokens?section=token-web-react-motion-fast", title: "Design Tokens", text: "--ids-motion-fast의 토큰 상세" },
] as const;

export function MotionDemos() {
  const preferences = usePreferences();
  const [moved, setMoved] = React.useState(false);
  const reduced = useReducedMotion();
  const current = useRootSnapshot(() => readTexts(motionTokens));
  return (
    <>
      <Section
        id="motion-when"
        title="언제 쓰는가"
        description="움직임은 상태가 바뀌었거나 표면이 나타났다는 사실을 짧게 알려줄 때만 사용합니다. 꾸밈을 위한 움직임은 두지 않습니다."
      >
        <ul className="site-install-notes">
          <li>호버·포커스·선택처럼 바로 반응해야 하는 상태 전환은 <code>--ids-motion-fast</code>와 <code>--ids-motion-easing</code>을 사용합니다.</li>
          <li>Dialog·Drawer를 열거나 진행률이 바뀔 때처럼 나타나거나 값이 자리 잡는 움직임은 <code>--ids-motion-normal</code>과 <code>--ids-motion-easing-out</code>을 사용합니다.</li>
          <li>Dialog·Drawer를 닫을 때는 다음 작업을 막지 않도록 <code>--ids-motion-fast</code>로 짧게 사라지게 합니다. 창마다 모션을 끄려면 <code>motion={"{false}"}</code>를 지정합니다.</li>
          <li>넓은 영역이 이동할 때만 <code>--ids-motion-slow</code>를 사용합니다.</li>
          <li>차트를 처음 표시할 때는 <code>--ids-motion-slow</code>, 값이 바뀔 때는 <code>--ids-motion-normal</code>, 표에 여럿이 놓이는 Sparkline은 <code>--ids-motion-fast</code>를 사용하며 곡선은 모두 <code>--ids-motion-easing-out</code>입니다. 차트마다 모션을 끄려면 <code>motion={"{false}"}</code>를 지정합니다.</li>
          <li>운영체제에서 움직임 줄이기를 켠 사용자에게는 전환 없이 결과만 보여줍니다.</li>
        </ul>
      </Section>
      <Section
        id="motion-difference"
        title="어떤 차이가 보이는가"
        description="같은 거리를 이동하는 움직임을 전환 없이, 그리고 시간과 곡선을 달리해 비교합니다."
      >
        <MotionControl motion={preferences.motion} onChange={window.IdenfluPreferences.set} />
        <p className="site-caption">이 선택은 화면 조정에 저장됩니다. 앱 전체나 특정 영역에는 <code>data-motion="none"</code>, <code>data-motion="quick"</code> 또는 <code>data-motion="smooth"</code>를 지정하세요. 안쪽 영역의 설정이 우선합니다.</p>
        <div className="site-example foundation-motion-example">
          <div className="site-row">
            <Button variant="outline" aria-pressed={moved} onClick={() => setMoved((value) => !value)}>
              {moved ? "처음 위치로" : "움직임 재생"}
            </Button>
          </div>
          <div className="foundation-motion-tracks" data-moved={moved || undefined}>
            {tracks.map((track) => (
              <div className="foundation-motion-row" key={track.key}>
                <span className="site-caption">
                  {track.duration ? <code>{track.label}</code> : track.label}
                </span>
                <span className="foundation-motion-track">
                  <span
                    className="foundation-motion-dot"
                    data-track={track.key}
                    style={{
                      transition: track.duration
                        ? `inset-inline-start var(${track.duration}) var(${track.easing})`
                        : "none",
                    }}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      </Section>
      <Section
        id="motion-reduced"
        title="움직임 줄이기 설정"
        description="운영체제의 움직임 줄이기(prefers-reduced-motion: reduce)를 켜면 패키지는 Dialog·Drawer를 모션 없이 바로 여닫고, 진행률 변화 애니메이션을 표시하지 않으며, 차트의 최종 상태를 바로 보여 줍니다."
      >
        <p className="component-helper" role="status" data-reduced-motion={reduced ? "reduce" : "no-preference"}>
          {reduced
            ? "움직임 줄이기 설정이 켜져 있습니다. 위 예시의 점도 전환 없이 바로 이동합니다."
            : "움직임 줄이기 설정이 꺼져 있습니다. 운영체제에서 켜면 위 예시의 점이 전환 없이 바로 이동합니다."}
        </p>
        <ul className="site-install-notes">
          <li>앱이 직접 만든 전환도 같은 미디어 조건에서 <code>transition: none</code>으로 끕니다.</li>
          <li>움직임을 끄더라도 바뀐 상태와 결과는 그대로 보여야 합니다. 위치·색·문구로 결과를 표시합니다.</li>
        </ul>
      </Section>
      <Section
        id="motion-web"
        title="Web에서 어떻게 표현하는가"
        description="전환 시간은 --ids-motion-fast·--ids-motion-normal·--ids-motion-slow, 곡선은 --ids-motion-easing·--ids-motion-easing-out CSS 변수입니다."
      >
        <PlatformNote platform="Web" />
        <TableContainer label="모션 토큰">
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
              {motionTokens.map((name) => (
                <TableRow key={name} data-motion-token={name}>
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
        <CodeBlock code={motionCss} language="css" copy aria-label="모션 CSS 코드" />
      </Section>
      <Section
        id="motion-react"
        title="React에서 어떻게 적용하는가"
        description="패키지 컴포넌트는 모션 변수를 이미 사용합니다. 앱이 만든 움직임은 className으로 같은 변수와 움직임 줄이기 규칙을 읽게 합니다."
      >
        <PlatformNote platform="React" />
        <CodeBlock code={motionCode} language="tsx" copy maxHeight={480} aria-label="모션 React 코드" />
      </Section>
      <Section id="motion-related" title="관련 기준">
        <RelatedLinks items={related} />
      </Section>
    </>
  );
}
