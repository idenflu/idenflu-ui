import * as React from "react";
import { Button, Segmented, Select, Switch } from "@idenflu/idf-ui-react";
import {
  changePlaygroundValue,
  isControlShown,
  type PlaygroundComparisonProps,
  type PlaygroundControl,
  type PlaygroundOption,
  type PlaygroundValues,
} from "../../../../components/PropsPlayground";
import type { PreviewStage } from "../../../../components/PreviewWidth";
import { documentHref } from "../../../../document-routes";
import { themeScope } from "../../../../theme-editor/scope";
import type { ThemeMode } from "../../../../theme-editor/settings";
import { useThemeEditor } from "../../../../theme-editor/store";
import { formatRatio, summarizeContrast } from "../../../foundations/states/contrast";
import { forceState, prepareForcedStates, type ForcedState } from "./forced-states";
import { lookOf, measureContrast, type SampleContrast } from "./measure";
import { commonStates, componentStates, separateComponents, stateNames, targetOf, valuesInState, type StateKey } from "./samples";

type Control = PlaygroundControl<PlaygroundValues>;
type Render = (values: PlaygroundValues, state: StateKey) => React.ReactNode;

const modeNames: Readonly<Record<ThemeMode, string>> = { light: "라이트", dark: "다크" };
const switchOptions: readonly PlaygroundOption[] = [{ value: "false", label: "꺼짐" }, { value: "true", label: "켜짐" }];
const optionsOf = ({ options }: Control) =>
  (options ?? switchOptions).map((option) => ({ value: option.value, label: option.label ?? option.value }));
const nameOf = (control: Control) => control.label ?? control.name;
const valueOf = (control: Control, text: string) => (control.options ? text : text === "true");
const displayed = (control: Control, value: string | boolean) =>
  optionsOf(control).find((option) => option.value === String(value))?.label ?? String(value);

/** The state each forced row puts on the sample. Every other row is set with public props. */
const forced: Partial<Record<StateKey, ForcedState>> = { hover: "hover", pressed: "pressed", focus: "focus", selectedHover: "hover" };

/** Runs again when something outside React changes the colors on the page. */
function usePageColors() {
  const [version, setVersion] = React.useState(0);
  React.useEffect(() => {
    const change = () => setVersion((value) => value + 1);
    const observer = new MutationObserver(change);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
    const queries = ["(forced-colors: active)", "(hover: hover)"].map((query) => matchMedia(query));
    for (const query of queries) query.addEventListener("change", change);
    document.addEventListener("preferenceschange", change);
    return () => {
      observer.disconnect();
      for (const query of queries) query.removeEventListener("change", change);
      document.removeEventListener("preferenceschange", change);
    };
  }, []);
  return version;
}

const siteScope = "playground-states-site";
/**
 * The reader's own colors of both themes, for areas beside each other. The site writes them for its
 * root element only, so the same rules are repeated for the areas.
 */
const siteThemeStyles = () => window.IdenfluPreferences.cssText()
  .replace(/:root:not\(\[data-theme\]\),/g, "")
  .replace(/:root(?=\[data-theme=)/g, `.${siteScope}`)
  .replace(/^:root \{[^}]*\}\s*/, "");

type CellReport = {
  contrasts: SampleContrast[];
  /** The state paints nothing different from the one it starts from. */
  same: boolean;
  /** The part that takes the state is not in the sample, so nothing was put on it. */
  missing: boolean;
};
type Column = { value: string; label: string; values: PlaygroundValues };

const cellKey = (column: Column, state: StateKey) => `${column.value}/${state}`;

function CellNote({ report, state }: { report?: CellReport; state: StateKey }) {
  if (!report) return null;
  if (report.missing) return <span>표시하지 못함</span>;
  const summary = summarizeContrast(report.contrasts);
  const ratios = (status: SampleContrast["status"]) =>
    report.contrasts.flatMap(({ status: own, ratio }) => (own === status && ratio !== null ? [ratio] : []));
  return (
    <>
      {report.same && <span>{state === "selectedHover" ? "선택과" : "기본과"} 같은 모양</span>}
      {summary.fail > 0
        ? <strong>낮은 대비 {formatRatio(Math.min(...ratios("fail")))}</strong>
        : summary.forced > 0
          ? <span>고대비 모드</span>
          : summary.unmeasured > 0
            ? <span>측정 불가</span>
            : summary.pass > 0 && !(state === "disabled" && summary.exempt > 0)
              ? <span><span className="sr-only">대비 </span>{formatRatio(Math.min(...ratios("pass")))}</span>
              : <span>{summary.exempt > 0 ? "기준 예외" : "글자 없음"}</span>}
    </>
  );
}

type Place = { key: string; label: string };
type Failure = SampleContrast & { places: Place[] };

/** Failures with the same colors, criterion and part are one item that names every place. */
function groupFailures(cells: readonly { place: Place; report: CellReport }[]): Failure[] {
  const groups = new Map<string, Failure>();
  for (const { place, report } of cells) {
    for (const contrast of report.contrasts) {
      if (contrast.status !== "fail") continue;
      const key = [contrast.foreground, contrast.background, contrast.basis, contrast.foregroundName].join("|");
      const group = groups.get(key);
      if (!group) groups.set(key, { ...contrast, places: [place] });
      else if (!group.places.includes(place)) group.places.push(place);
    }
  }
  return [...groups.values()].sort((a, b) => (a.ratio ?? 0) - (b.ratio ?? 0));
}

const Swatch = ({ name, value }: { name: string; value: string | null }) => (
  <span className="playground-states-color">
    <span style={value ? { background: value } : undefined} aria-hidden="true" />
    {name} {value}
  </span>
);

function ThemePanel({ label, name, stage, columns, axis, rows, spec, render, edited, version }: {
  label: string;
  /** Which theme the area shows, such as 내 테마 라이트. */
  name: string;
  stage?: PreviewStage;
  columns: readonly Column[];
  axis: string;
  rows: readonly StateKey[];
  spec?: (typeof componentStates)[string];
  render: Render;
  edited: boolean;
  version: unknown;
}) {
  const table = React.useRef<HTMLTableElement>(null);
  const [reports, setReports] = React.useState<ReadonlyMap<string, CellReport>>(new Map());
  const id = React.useId();
  // Another choice is another sample, so nothing of the state before it stays on the elements.
  const sampleKey = (column: Column, state: StateKey) => `${axis}|${cellKey(column, state)}|${JSON.stringify(column.values)}`;
  const shown = `${rows.join()}|${columns.map((column) => sampleKey(column, "rest")).join()}`;

  React.useLayoutEffect(() => {
    const measure = () => {
      const root = table.current;
      if (!root) return;
      const forcedColors = matchMedia("(forced-colors: active)").matches;
      const samples = new Map([...root.querySelectorAll<HTMLElement>("[data-sample]")].map((sample) => [sample.dataset.sample!, sample]));
      const next = new Map<string, CellReport>();
      for (const column of columns) {
        const rest = samples.get(cellKey(column, "rest")) ?? null;
        const places = rows.flatMap((state) => {
          const sample = samples.get(cellKey(column, state));
          return sample && state !== "live" ? [{ state, sample }] : [];
        });
        const missing = new Set<StateKey>();
        for (const { state, sample } of places)
          if (forced[state] && spec && !forceState(sample, targetOf(spec, state), forced[state])) missing.add(state);
        for (const { state, sample } of places) {
          const from = state === "selectedHover" ? samples.get(cellKey(column, "selected")) ?? rest : rest;
          next.set(cellKey(column, state), {
            contrasts: measureContrast(sample, { id: cellKey(column, state), component: label, state, rest, forcedColors }),
            same: state !== "rest" && !!from && lookOf(sample) === lookOf(from),
            missing: missing.has(state),
          });
        }
      }
      setReports((current) => (JSON.stringify([...current]) === JSON.stringify([...next]) ? current : next));
    };
    measure();
    // Some components draw parts after they know their size.
    const frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [shown, stage, version]);

  const cells = columns.flatMap((column) => rows.flatMap((state) => {
    const report = reports.get(cellKey(column, state));
    return report ? [{ place: { key: cellKey(column, state), label: `${column.label} · ${stateNames[state]}` }, report }] : [];
  }));
  const summary = summarizeContrast(cells.flatMap(({ report }) => report.contrasts));
  const failures = groupFailures(cells);
  const show = (key: string) => {
    const cell = table.current?.querySelector<HTMLElement>(`[data-cell="${CSS.escape(key)}"]`);
    cell?.focus({ preventScroll: true });
    cell?.scrollIntoView({ block: "center", inline: "center" });
  };

  return (
    <section className="playground-states-theme" aria-labelledby={`${id}-name`} data-comparison-theme={stage?.["data-theme"]}>
      <h3 id={`${id}-name`}>{name}</h3>
      <div {...stage} className={["playground-states-area", stage?.className].filter(Boolean).join(" ")}
        role="region" aria-label={`${label} 상태 비교표, ${name}`} tabIndex={0}>
        <table ref={table} className="playground-states-table">
          <caption className="sr-only">{`${label} 상태별 모양. 열은 ${axis}입니다.`}</caption>
          <thead>
            <tr>
              <th scope="col">상태</th>
              {columns.map((column) => <th key={column.value} scope="col">{column.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((state) => (
              <tr key={state} data-state={state}>
                <th scope="row">
                  {stateNames[state]}
                  {spec?.notes?.[state] && <span>{spec.notes[state]}</span>}
                </th>
                {columns.map((column) => (
                  <td key={column.value} data-cell={cellKey(column, state)} tabIndex={-1}
                    data-low-contrast={reports.get(cellKey(column, state))?.contrasts.some(({ status }) => status === "fail") || undefined}>
                    <div
                      key={sampleKey(column, state)}
                      className="playground-states-sample"
                      data-sample={cellKey(column, state)}
                      data-fills={spec?.width ? "" : undefined}
                      style={spec?.width ? { width: spec.width } : undefined}
                      // Only the last row answers to the reader; the others keep the state they show.
                      inert={state !== "live"}
                    >
                      {render(column.values, state)}
                    </div>
                    {state !== "live" && <p className="playground-states-note"><CellNote report={reports.get(cellKey(column, state))} state={state} /></p>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="site-caption" role="status">
        {summary.forced > 0
          ? "고대비 모드에서는 시스템 색상으로 표시되므로 대비를 판정하지 않습니다."
          : `대비 통과 ${summary.pass} · 미달 ${summary.fail} · 예외 ${summary.exempt} · 측정 불가 ${summary.unmeasured}`}
      </p>
      {failures.length > 0 && (
        <div className="playground-states-failures">
          <h4 id={`${id}-failures`}>{name}에서 대비가 낮은 곳</h4>
          <ul aria-labelledby={`${id}-failures`}>
            {failures.map((failure) => (
              <li key={failure.id} data-foreground={failure.foreground ?? ""} data-background={failure.background ?? ""} data-ratio={failure.ratio ?? ""}>
                <p>
                  <strong>{formatRatio(failure.ratio ?? 0)}</strong>
                  <span>{failure.basis}은 {failure.criterion}:1 이상이어야 합니다.</span>
                </p>
                <p>
                  <Swatch name={failure.foregroundName} value={failure.foreground} />
                  <Swatch name={failure.backgroundName} value={failure.background} />
                </p>
                <p className="playground-states-places">
                  {failure.places.map((place) => (
                    <Button key={place.key} size="sm" variant="outline" color="secondary" aria-label={`${place.label} 위치 보기`} onClick={() => show(place.key)}>
                      {place.label}
                    </Button>
                  ))}
                </p>
              </li>
            ))}
          </ul>
          {edited && <p className="site-caption"><a href={documentHref("theme-editor")}>테마 편집기</a>에서 색을 바꾸면 이 결과도 바뀝니다.</p>}
        </div>
      )}
    </section>
  );
}

/**
 * The states of a component beside each other for the props chosen in the editor. Hover, press and
 * focus come from the component's own CSS rules, and the colors are read from what is painted, so
 * the comparison follows the package, the site settings and the edited theme.
 */
export default function PlaygroundComparison({
  label, controls, defaults, values, view, onViewChange, shareMessage, onShare, editing, children,
}: PlaygroundComparisonProps) {
  const { settings, playground: theme } = useThemeEditor();
  const version = usePageColors();
  const [accepted] = React.useState(prepareForcedStates);
  const spec = componentStates[label];
  const separate = separateComponents[label];
  if (separate) {
    return (
      <div className="playground-states">
        <p>{separate}</p>
        <p className="site-caption">‘속성과 코드’에서 열어 보면 버튼의 호버와 키보드 포커스까지 실제 동작으로 확인할 수 있습니다.</p>
        <Button className="playground-states-back" variant="outline" color="secondary" onClick={() => onViewChange({ ...view, tab: "edit" })}>속성과 코드로 이동</Button>
      </div>
    );
  }

  const own = (spec?.own ?? {}) as PlaygroundValues;
  const base: PlaygroundValues = { ...values, ...own };
  const available = (spec
    ? spec.axes.flatMap((name) => controls.find((control) => control.name === name) ?? [])
    : [...controls].sort((a, b) => Number(!!b.options) - Number(!!a.options)))
    .filter((control) => isControlShown(control, base));
  const axis = available.find(({ name }) => name === view.by) ?? available[0];
  const columns: Column[] = axis
    ? optionsOf(axis).map((option) => ({
        ...option,
        values: changePlaygroundValue(base, axis.name, valueOf(axis, option.value), controls, { ...defaults, ...own }),
      }))
    : [{ value: "current", label: "현재 속성", values: base }];
  const states: readonly StateKey[] = spec ? spec.states.filter((state) => accepted || !forced[state]) : ["rest"];
  const rows: readonly StateKey[] = [...states, "live"];
  const absent = spec ? commonStates.filter((state) => !states.includes(state)).map((state) => stateNames[state]) : [];
  const fixed = controls.filter((control) => control !== axis && !(control.name in own) && isControlShown(control, base));
  const render: Render = (columnValues, state) =>
    spec ? spec.render(valuesInState(spec, columnValues, state), state) : children(columnValues);

  const edited = theme !== "site";
  const modes: readonly ThemeMode[] = view.both ? ["light", "dark"] : [];
  const pageMode: ThemeMode = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const panels: { key: string; name: string; stage?: PreviewStage }[] = view.both
    ? modes.map((mode) => ({
        key: mode,
        name: edited ? `내 테마 ${modeNames[mode]}` : `문서 화면 ${modeNames[mode]}`,
        stage: edited ? themeScope(settings, mode) : { className: siteScope, "data-theme": mode },
      }))
    : [edited
        ? { key: "one", name: `내 테마 ${modeNames[theme]}`, stage: themeScope(settings, theme) }
        : { key: "one", name: `문서 화면 ${modeNames[pageMode]}` }];

  return (
    <div className="playground-states">
      {view.both && !edited && <style>{siteThemeStyles()}</style>}
      <div className="playground-states-tools">
        {axis && available.length > 1 && (
          <div className="playground-states-axis">
            <span aria-hidden="true">나눠 볼 속성</span>
            {available.length > 4 ? (
              <Select label="나눠 볼 속성" hideLabel value={axis.name} options={available.map((control) => ({ value: control.name, label: nameOf(control) }))}
                onValueChange={(by) => onViewChange({ ...view, by })} />
            ) : (
              <Segmented label="나눠 볼 속성" size="sm" value={axis.name} options={available.map((control) => ({ value: control.name, label: nameOf(control) }))}
                onValueChange={(by) => onViewChange({ ...view, by })} />
            )}
          </div>
        )}
        <Switch label="라이트·다크 나란히" checked={view.both} onChange={(event) => onViewChange({ ...view, both: event.currentTarget.checked })} />
        <Button variant="outline" color="secondary" size="sm" onClick={onShare}>비교 링크 복사</Button>
        <span className="site-caption" role="status">{shareMessage}</span>
      </div>
      <div className="playground-states-about site-caption">
        {editing && <p><strong>직접 고친 코드는 비교에 넣지 않습니다.</strong> 고른 속성으로 비교하며, 고치던 코드는 ‘속성과 코드’에 그대로 있습니다.</p>}
        {fixed.length > 0 && <p>함께 적용한 속성: {fixed.map((control) => `${nameOf(control)} ${displayed(control, base[control.name])}`).join(" · ")}</p>}
        {!spec && <p>이 컴포넌트는 상태별 표본 없이 속성의 선택지만 비교합니다.</p>}
        {!accepted && <p>이 브라우저에서는 호버·누름·포커스 모양을 미리 표시할 수 없습니다. ‘직접 조작’에서 확인하세요.</p>}
        {states.includes("hover") && !matchMedia("(hover: hover)").matches && <p>터치 화면에서는 호버 모양이 기본과 같을 수 있습니다.</p>}
        {absent.length > 0 && <p>따로 비교할 모양이 없는 상태: {absent.join(", ")}</p>}
      </div>
      <div className="playground-states-themes" data-both={view.both || undefined}>
        {panels.map(({ key, name, stage }) => (
          <ThemePanel key={key} label={label} name={name} stage={stage} columns={columns} axis={axis ? nameOf(axis) : "현재 속성"}
            rows={rows} spec={spec} render={render} edited={edited} version={`${version}|${JSON.stringify(settings)}|${theme}`} />
        ))}
      </div>
      <p className="site-caption">
        보이는 글자는 4.5:1(큰 글자는 3:1), 키보드 포커스 표시와 오류 테두리는 3:1을 기준으로 화면에 칠해진 색을 판정합니다. 비활성 상태는 기준에서 제외합니다.
        아이콘과 그 밖의 테두리는 판정하지 않으므로 직접 확인하세요.
      </p>
    </div>
  );
}
