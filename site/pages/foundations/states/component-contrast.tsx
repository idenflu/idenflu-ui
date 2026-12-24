import * as React from "react";
import { createPortal } from "react-dom";
import { Button, ButtonGroup, DataGrid, Progress, TextField, type DataGridColumn } from "@idenflu/idf-ui-react";
import {
  composite,
  contrastRatio,
  contrastRoleNames,
  contrastStatusNames,
  evaluateContrast,
  formatRatio,
  parseColor,
  shadowColor,
  summarizeContrast,
  type ContrastCheck,
  type ContrastResult,
  type Rgba,
} from "./contrast";

type Theme = "light" | "dark";
export type ComponentContrastReport = { theme: Theme; forcedColors: boolean; results: ContrastResult[] };

const themeNames: Record<Theme, string> = { light: "라이트", dark: "다크" };
const disabledReason = "WCAG 1.4.3은 비활성 컨트롤의 글자를 대비 기준에서 제외합니다.";

/** The background painted behind an element: its own color over its ancestors' until an opaque one. */
function paintedBackground(element: Element | null): Rgba | null {
  const layers: (Rgba | null)[] = [];
  for (let node = element; node; node = node.parentElement) {
    const layer = parseColor(getComputedStyle(node).backgroundColor);
    layers.push(layer);
    if (!layer || layer[3] >= 1) break;
  }
  return composite(layers);
}

/**
 * A color custom property as the element resolves it. The computed value already has its var()
 * references substituted, so a probe in the sample area paints the same color. Empty or invalid
 * values cannot be measured.
 */
function tokenColor(element: Element, property: string): Rgba | null {
  const value = getComputedStyle(element).getPropertyValue(property).trim();
  if (!value) return null;
  const probe = document.createElement("span");
  probe.style.color = value;
  if (!probe.style.color) return null;
  (element.closest(".site-contrast-samples") ?? document.body).append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return parseColor(color);
}

type Measured = Pick<ContrastCheck, "foreground" | "background"> & { backgroundName?: string };
type Sample = Omit<ContrastCheck, "foreground" | "background"> & { read: (element: HTMLElement) => Measured };

const label = (element: HTMLElement): Measured => ({
  foreground: parseColor(getComputedStyle(element).color),
  background: paintedBackground(element),
});

/**
 * A field edge sits between the input and the area around the field, so it is reported against
 * whichever of the two it contrasts less with. Either side being unreadable makes it unmeasurable.
 */
const fieldEdge = (edge: (style: CSSStyleDeclaration) => Rgba | null) => (input: HTMLElement): Measured => {
  const foreground = edge(getComputedStyle(input));
  const sides = [
    { background: paintedBackground(input), backgroundName: "입력 배경" },
    { background: paintedBackground(input.closest(".site-contrast-field")?.parentElement ?? null), backgroundName: "주변 배경" },
  ];
  if (!foreground || sides.some((side) => !side.background)) return { foreground, background: null };
  const ratio = (side: (typeof sides)[number]) => contrastRatio(composite([foreground, side.background]) ?? foreground, side.background!);
  return { foreground, ...sides.reduce((low, side) => (ratio(side) < ratio(low) ? side : low)) };
};

// The determinate progress bar paints its fill over the track. Unknown paints stay unmeasured.
function progressFill(progress: HTMLElement) {
  const gradient = getComputedStyle(progress).backgroundImage;
  const stop = /^linear-gradient\((rgba?\([^)]+\)|color\([^)]+\))\s*,/i.exec(gradient);
  return stop ? parseColor(stop[1]) : null;
}

const progressTrack = (progress: HTMLElement): Measured => ({
  foreground: progressFill(progress),
  background: paintedBackground(progress),
});
const progressCanvas = (progress: HTMLElement): Measured => ({
  foreground: progressFill(progress),
  background: paintedBackground(progress.parentElement),
});

const selectedCell = (grid: HTMLElement) => grid.querySelector<HTMLElement>('.site-contrast-row[data-selected="true"] .site-contrast-cell:last-child');

const text = (id: string, component: string, state: string, read = label): Sample => ({
  id, component, state, role: "text", foregroundName: "글자", backgroundName: "배경", read,
});
const boundary = (id: string, component: string, state: string, names: [string, string], read: Sample["read"]): Sample => ({
  id, component, state, role: "boundary", foregroundName: names[0], backgroundName: names[1], read,
});

/**
 * Representative component states. Hover and pressed use the Interaction states preview classes,
 * which paint the same values as real interaction, so every pair is read from a package component.
 * Field resting and hover boundaries are left to the existing settings warnings.
 */
const samples: readonly Sample[] = [
  text("button-primary-hover", "Button", "primary 채움 호버"),
  text("button-primary-pressed", "Button", "primary 채움 눌림"),
  text("button-danger-hover", "Button", "danger 채움 호버"),
  text("button-danger-pressed", "Button", "danger 채움 눌림"),
  text("button-outline-hover", "Button", "primary 외곽선 호버"),
  text("button-outline-pressed", "Button", "primary 외곽선 눌림"),
  text("group-primary-hover", "ButtonGroup", "primary 호버"),
  text("group-primary-pressed", "ButtonGroup", "primary 눌림"),
  text("group-danger-hover", "ButtonGroup", "danger 호버"),
  text("group-danger-pressed", "ButtonGroup", "danger 눌림"),
  boundary("field-focus", "TextField", "포커스 링", ["포커스 링", "입력 배경"], fieldEdge((style) => shadowColor(style.boxShadow))),
  boundary("field-error", "TextField", "오류 테두리", ["오류 테두리", "입력 배경"], fieldEdge((style) => parseColor(style.borderTopColor))),
  boundary("progress-track", "Progress", "기본 채움 / 트랙", ["채움", "트랙"], progressTrack),
  boundary("progress-canvas", "Progress", "기본 채움 / 배경", ["채움", "배경"], progressCanvas),
  boundary("progress-primary-track", "Progress", "primary 채움 / 트랙", ["채움", "트랙"], progressTrack),
  boundary("progress-primary-canvas", "Progress", "primary 채움 / 배경", ["채움", "배경"], progressCanvas),
  text("grid-selected", "DataGrid", "선택 행", (grid) => {
    const cell = selectedCell(grid);
    return cell ? { ...label(cell), backgroundName: "선택 배경" } : { foreground: null, background: null };
  }),
  text("grid-selected-hover", "DataGrid", "선택 행 호버", (grid) => {
    const cell = selectedCell(grid);
    if (!cell) return { foreground: null, background: null };
    const hover = composite([tokenColor(cell, "--ids-surface-selected-hover"), paintedBackground(cell.parentElement)]);
    return { foreground: parseColor(getComputedStyle(cell).color), background: hover, backgroundName: "선택 호버 배경" };
  }),
  { ...text("button-disabled", "Button", "비활성"), exempt: disabledReason },
];

type Row = { id: string; name: string };
const gridRows: Row[] = [{ id: "selected", name: "선택한 행" }];
const gridColumns: DataGridColumn<Row>[] = [{ id: "name", header: "이름", accessor: (row) => row.name }];

/** Package components only, with public props and the docs preview classes for hover and press. */
function ContrastSamples() {
  return (
    <>
      <Button data-contrast="button-primary-hover" className="site-state-preview-hover">저장</Button>
      <Button data-contrast="button-primary-pressed" className="site-state-preview-pressed">저장</Button>
      <Button data-contrast="button-danger-hover" color="danger" data-preview-color="danger" className="site-state-preview-hover">삭제</Button>
      <Button data-contrast="button-danger-pressed" color="danger" data-preview-color="danger" className="site-state-preview-pressed">삭제</Button>
      <Button data-contrast="button-outline-hover" variant="outline" data-preview-variant="outline" className="site-state-preview-hover">저장</Button>
      <Button data-contrast="button-outline-pressed" variant="outline" data-preview-variant="outline" className="site-state-preview-pressed">저장</Button>
      <Button data-contrast="button-disabled" disabled>저장</Button>
      <ButtonGroup className="site-preview-group">
        <Button data-contrast="group-primary-hover" className="site-state-preview-hover">복사</Button>
        <Button data-contrast="group-primary-pressed" className="site-state-preview-pressed">복사</Button>
        <Button data-contrast="group-danger-hover" color="danger" data-preview-color="danger" className="site-state-preview-hover">삭제</Button>
        <Button data-contrast="group-danger-pressed" color="danger" data-preview-color="danger" className="site-state-preview-pressed">삭제</Button>
      </ButtonGroup>
      <TextField className="site-contrast-field" label="포커스" defaultValue="김민수" data-contrast="field-focus" classNames={{ input: "site-state-preview-focus" }} />
      <TextField className="site-contrast-field" label="오류" defaultValue="minsu@" data-contrast="field-error" error="올바른 이메일 주소를 입력해주세요." />
      <Progress value={60} max={100} data-contrast="progress-track" />
      <Progress value={60} max={100} data-contrast="progress-canvas" />
      <Progress value={60} max={100} color="primary" data-contrast="progress-primary-track" />
      <Progress value={60} max={100} color="primary" data-contrast="progress-primary-canvas" />
      <div data-contrast="grid-selected">
        <DataGrid classNames={{ row: "site-contrast-row", cell: "site-contrast-cell" }} label="선택 행 표본" rows={gridRows} columns={gridColumns} getRowId={(row) => row.id} selectable
          selectedRowIds={["selected"]} searchable={false} pagination={false} footer={null} />
      </div>
      <div data-contrast="grid-selected-hover">
        <DataGrid classNames={{ row: "site-contrast-row", cell: "site-contrast-cell" }} label="선택 행 호버 표본" rows={gridRows} columns={gridColumns} getRowId={(row) => row.id} selectable
          selectedRowIds={["selected"]} searchable={false} pagination={false} footer={null} />
      </div>
    </>
  );
}

function measure(container: HTMLElement): ComponentContrastReport {
  const forcedColors = window.matchMedia("(forced-colors: active)").matches;
  const theme: Theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const results = samples.map(({ read, ...check }) => {
    const element = container.querySelector<HTMLElement>(`[data-contrast="${check.id}"]`);
    const measured = element ? read(element) : { foreground: null, background: null };
    return evaluateContrast(
      { ...check, foreground: measured.foreground, background: measured.background, backgroundName: measured.backgroundName ?? check.backgroundName },
      { forcedColors },
    );
  });
  return { theme, forcedColors, results };
}

/**
 * While active, renders the samples outside the settings dialog, whose own colors would otherwise
 * apply, and measures them again whenever the theme, a preference or forced colors change.
 * Nothing is written back: the report only reads the colors the current settings produce.
 */
export function useComponentContrast(active: boolean) {
  const container = React.useRef<HTMLDivElement>(null);
  const [report, setReport] = React.useState<ComponentContrastReport | null>(null);
  React.useLayoutEffect(() => {
    if (!active) {
      setReport(null);
      return;
    }
    const update = () => {
      if (container.current) setReport(measure(container.current));
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
    const forcedColors = window.matchMedia("(forced-colors: active)");
    forcedColors.addEventListener("change", update);
    document.addEventListener("preferenceschange", update);
    return () => {
      observer.disconnect();
      forcedColors.removeEventListener("change", update);
      document.removeEventListener("preferenceschange", update);
    };
  }, [active]);
  const sampleArea = active
    ? createPortal(
        <div ref={container} className="site-contrast-samples" aria-hidden="true" inert>
          <ContrastSamples />
        </div>,
        document.body,
      )
    : null;
  return { report, samples: sampleArea };
}

function ColorValue({ name, value }: { name: string; value: string | null }) {
  return (
    <span className="site-preferences-contrast-color">
      <span className="site-preferences-contrast-swatch" style={value ? { background: value } : undefined} aria-hidden="true" />
      {name} {value ?? "읽을 수 없음"}
    </span>
  );
}

function verdict(result: ContrastResult) {
  switch (result.status) {
    case "fail":
      return result.coveredBy ? `미달 · ‘${result.coveredBy}’ 경고와 같은 색 조합` : "미달";
    case "unmeasured":
      return "측정 불가 · 통과로 세지 않음";
    case "exempt":
      return `예외 · ${result.exempt}`;
    case "forced":
      return "판정 안 함 · 고대비 모드";
    default:
      return contrastStatusNames[result.status];
  }
}

/** Component, state, foreground, background, the contrast and its criterion, one pair per row. */
export function ComponentContrastTable({ report }: { report: ComponentContrastReport }) {
  const summary = summarizeContrast(report.results);
  const theme = themeNames[report.theme];
  return (
    <details className="site-preferences-component-contrast" data-measured-theme={report.theme}>
      <summary>
        컴포넌트 상태별 대비
        <span className="site-preferences-contrast-summary">
          {theme} · 통과 {summary.pass} · 미달 {summary.fail} · 측정 불가 {summary.unmeasured} · 예외 {summary.exempt}
          {summary.forced > 0 && ` · 판정 안 함 ${summary.forced}`}
        </span>
      </summary>
      <div className="site-preferences-component-contrast-body">
        <p className="site-preferences-hint">
          현재 {theme} 테마에서 실제 컴포넌트에 칠해진 색을 읽습니다. 일반 글자는 4.5:1, 상태를 알리는 경계는 3:1을
          반올림 전 값으로 판정하고, 표시 값은 소수 둘째 자리 아래를 버립니다. 이 표는 지정한 색을 바꾸지 않습니다.
        </p>
        <p className="site-preferences-hint">
          측정할 수 없는 조합, 고대비 모드와 비활성 예외는 통과로 세지 않습니다. 입력 테두리의 기본·호버 대비는 위의
          안내에서 확인합니다.
        </p>
        {report.forcedColors && (
          <p className="site-preferences-hint">고대비 모드에서는 시스템 색상으로 표시되므로 대비를 판정하지 않습니다.</p>
        )}
        <table className="site-preferences-contrast-table" aria-label={`컴포넌트 상태별 대비, ${theme} 테마`}>
          <thead>
            <tr>
              <th scope="col">컴포넌트 · 상태</th>
              <th scope="col">전경 / 배경</th>
              <th scope="col">대비 · 기준</th>
            </tr>
          </thead>
          <tbody>
            {report.results.map((result) => (
              <tr
                key={result.id}
                data-contrast-id={result.id}
                data-status={result.status}
                data-foreground={result.foreground ?? ""}
                data-background={result.background ?? ""}
                data-ratio={result.ratio ?? ""}
              >
                <th scope="row">
                  <span className="site-preferences-contrast-component">{result.component}</span> {result.state}
                </th>
                <td>
                  <ColorValue name={result.foregroundName} value={result.foreground} />
                  <ColorValue name={result.backgroundName} value={result.background} />
                </td>
                <td>
                  <span className="site-preferences-contrast-ratio">
                    {result.ratio === null || result.status === "forced" ? "—" : formatRatio(result.ratio)}
                  </span>
                  <span>
                    {contrastRoleNames[result.role]} {result.criterion}:1
                  </span>
                  <span className="site-preferences-contrast-verdict">{verdict(result)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
