import * as React from "react";
import { Chip, CodeBlock, IconButton, Tabs } from "@idenflu/idf-ui-react";
import { KeyboardArrowLeftIcon, KeyboardArrowRightIcon, XIcon } from "@idenflu/idf-ui-react/icons";
import { coverDocument } from "../../../components/cover-document";
import completeExamples from "../../../dist/complete-examples.json";
import { documentHref } from "../../../document-routes";
import { CompositionScreen } from "./composition-screen";
import { compositionKeys, compositions, usedComponents, type Composition, type CompositionKey } from "./compositions";

export type CompositionView = "screen" | "code";

/** The components a screen uses and its copyable source, in one place. */
function CompositionSource({ composition }: { composition: Composition }) {
  const code = completeExamples[composition.source as keyof typeof completeExamples];
  return (
    <div className="composition-source">
      <h3 id="composition-components">사용한 컴포넌트</h3>
      <ul className="composition-components" aria-labelledby="composition-components">
        {usedComponents(code).map(({ name, route }) => (
          <li key={name}>
            {route ? <a href={documentHref(route)}>{name}</a> : name}
          </li>
        ))}
      </ul>
      {composition.pattern && (
        <p className="composition-note">
          {composition.pattern.note} 상태별 동작과 사용 기준은{" "}
          <a href={composition.pattern.href}>{composition.pattern.title}</a> 문서에 있습니다.
        </p>
      )}
      {composition.rules && <>
        <h3>{composition.rules.title}</h3>
        <ul className="composition-note">{composition.rules.items.map((rule) => <li key={rule}>{rule}</li>)}</ul>
      </>}
      <h3>React 코드</h3>
      <p className="composition-note">
        데이터와 상태, 이벤트가 모두 들어 있습니다. 앱에 붙여 넣고 내보낸 컴포넌트를 렌더링하세요.
      </p>
      <CodeBlock code={code} language="tsx" copy aria-label={`${composition.title} React 코드`} />
    </div>
  );
}

/**
 * One composition over the whole document, using the wide example layer of ExpandableExample.
 * The screen stays mounted while the reader looks at the code, so its state is kept until
 * another composition is shown or the viewer closes.
 */
export function CompositionViewer({
  name,
  view,
  onNameChange,
  onViewChange,
  onClose,
}: {
  name: CompositionKey;
  view: CompositionView;
  onNameChange: (name: CompositionKey) => void;
  onViewChange: (view: CompositionView) => void;
  onClose: () => void;
}) {
  const frame = React.useRef<HTMLDivElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const latestClose = React.useRef(onClose);
  latestClose.current = onClose;
  const titleId = React.useId();
  const composition: Composition = compositions[name];
  const index = compositionKeys.indexOf(name);

  React.useLayoutEffect(() => {
    if (!frame.current || !panel.current) return;
    return coverDocument(frame.current, panel.current, () => latestClose.current());
  }, []);
  // Another composition or view starts at its top, below the pinned header.
  React.useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [name, view]);

  const move = (step: number) =>
    onNameChange(compositionKeys[(index + step + compositionKeys.length) % compositionKeys.length]);

  return (
    <div className="site-expandable" data-expanded="" data-document-example ref={frame}>
      <div className="site-expandable-panel composition-viewer" ref={panel} role="dialog" aria-modal="true"
        aria-labelledby={titleId} tabIndex={-1}>
        <header className="composition-viewer-header">
          {/* Focus stays on the previous or next button, so the new screen is announced. */}
          <span className="sr-only" role="status">
            {compositionKeys.length}개 구성 중 {index + 1}번째, {composition.title}
          </span>
          <h2 id={titleId}>{composition.title}</h2>
          <div className="composition-viewer-tools">
            <span className="site-expandable-hint" aria-hidden="true"><kbd>Esc</kbd> 키로 닫기</span>
            <span className="composition-viewer-count" aria-hidden="true">{index + 1} / {compositionKeys.length}</span>
            <IconButton label="이전 구성" variant="outline" color="secondary" size="sm" onClick={() => move(-1)}>
              <KeyboardArrowLeftIcon />
            </IconButton>
            <IconButton label="다음 구성" variant="outline" color="secondary" size="sm" onClick={() => move(1)}>
              <KeyboardArrowRightIcon />
            </IconButton>
            <IconButton label="전체 화면 닫기" variant="outline" color="secondary" size="sm" onClick={onClose}>
              <XIcon />
            </IconButton>
          </div>
        </header>
        <p className="composition-viewer-action">
          <Chip color="info">확인할 동작</Chip> {composition.action}
        </p>
        <Tabs key={name} label={`${composition.title} 보기`} value={view}
          onValueChange={(value) => onViewChange(value as CompositionView)}
          items={[
            { value: "screen", label: "화면", content: <div className="composition-screen"><CompositionScreen name={name} /></div> },
            { value: "code", label: "컴포넌트와 코드", content: <CompositionSource composition={composition} /> },
          ]} />
      </div>
    </div>
  );
}
