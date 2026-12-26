import * as React from "react";
import { Button, Segmented } from "@idenflu/idf-ui-react";
import { contrastRoleNames, formatRatio } from "../pages/foundations/states/contrast";
import { modeNames, modes, Swatch, TokenLink } from "./labels";
import { setThemeSettings } from "./store";
import { defaultThemeSettings, type ThemeMode, type ThemeSettings } from "./settings";
import { adjustBrandColor, stateNames, stateRuleCount, type StateCheck } from "./states";

export const failing = (checks: readonly StateCheck[], mode: ThemeMode) =>
  checks.filter((check) => check.mode === mode && !check.passed);
export const checkTitle = (check: StateCheck) => `${check.component} ${stateNames[check.state]}`;

/** One line per theme: how many states fail and which, so the result is clear before the details. */
export const stateSummary = (checks: readonly StateCheck[], mode: ThemeMode) => {
  const failed = failing(checks, mode);
  if (!failed.length) return `${modeNames[mode]}: ${stateRuleCount}개 모두 충족`;
  const names = [...new Set(failed.map(checkTitle))];
  return `${modeNames[mode]}: ${stateRuleCount}개 중 ${failed.length}개 미달 · ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` 외 ${names.length - 2}개` : ""}`;
};

function ColorReason({ name, color, tokens }: { name: string; color: string; tokens: readonly string[] }) {
  return (
    <span>
      <Swatch color={color} />{name} {color}{" "}
      {tokens.map((token, index) => (
        <React.Fragment key={token}>{index > 0 && " + "}<TokenLink name={token} /></React.Fragment>
      ))}
    </span>
  );
}

function StateRow({ check }: { check: StateCheck }) {
  return (
    <li data-state-check={check.id} data-passed={check.passed}>
      <span
        className="theme-editor-state-sample"
        data-role={check.role}
        style={{ background: check.background, color: check.foreground }}
        aria-hidden="true"
      />
      <div>
        <strong>{checkTitle(check)}</strong>
        <span className="theme-editor-state-reason">
          <ColorReason name={check.foregroundName} color={check.foreground} tokens={check.foregroundTokens} />
          <ColorReason name={check.backgroundName} color={check.background} tokens={check.backgroundTokens} />
        </span>
      </div>
      <p>
        <strong>{check.passed ? "충족" : "미달"} {formatRatio(check.ratio)}</strong>
        <span>{contrastRoleNames[check.role]} {check.criterion}:1 이상</span>
      </p>
    </li>
  );
}

function ModeStates({ settings, mode, checks, all }: { settings: ThemeSettings; mode: ThemeMode; checks: readonly StateCheck[]; all: boolean }) {
  const failed = failing(checks, mode);
  const color = settings[mode];
  const heading = React.useRef<HTMLHeadingElement>(null);
  const suggested = React.useMemo(
    () => (failed.length ? adjustBrandColor(settings, mode) : color),
    // Only the brand color of this theme decides these colors, so other settings do not search again.
    [failed.length, color, mode],
  );
  const shown = all ? checks.filter((check) => check.mode === mode) : failed;
  return (
    <section className="theme-editor-states" aria-label={`${modeNames[mode]} 상태별 대비`}>
      <h3 ref={heading} tabIndex={-1}>{modeNames[mode]}</h3>
      {failed.length > 0 ? (
        <div className="theme-editor-fix">
          <p>
            <Swatch color={color} />{color}에서 <Swatch color={suggested} />{suggested}(으)로 바꾸면 이 테마의 모든 검사를 충족합니다.
            {" "}색상 계열은 유지하고 {mode === "light" ? "어둡기" : "밝기"}만 1%씩 바꿔 찾은 값입니다.
          </p>
          {color === defaultThemeSettings[mode] && (
            <p>
              패키지 기본 브랜드 색에도 미달하는 상태가 있습니다. 내보낸 CSS는 선택 배경을 브랜드 색에서 다시 계산하므로 styles.css만 쓰는 앱과 색이 조금 다릅니다. 기본값은 바꾸지 않았으니 필요할 때만 적용해주세요.
            </p>
          )}
          <Button
            variant="outline"
            color="secondary"
            size="sm"
            onClick={() => {
              setThemeSettings({ [mode]: suggested });
              // The button goes away with the failures, so the result takes its focus.
              heading.current?.focus();
            }}
          >
            {modeNames[mode]} {suggested} 적용
          </Button>
        </div>
      ) : (
        <p>{stateRuleCount}개 상태가 모두 권장 대비를 충족합니다.</p>
      )}
      {shown.length > 0 && <ul>{shown.map((check) => <StateRow key={check.id} check={check} />)}</ul>}
    </section>
  );
}

/** Every checked state with its colors, the variables behind them and a color that meets them all. */
export function ContrastPanel({ settings, checks, headingRef, headingId }: {
  settings: ThemeSettings;
  checks: readonly StateCheck[];
  headingRef: React.Ref<HTMLHeadingElement>;
  headingId: string;
}) {
  const [view, setView] = React.useState("failed");
  const count = checks.filter((check) => !check.passed).length;
  return (
    <section className="theme-editor-contrast" aria-labelledby={headingId}>
      <div className="theme-editor-heading">
        <h2 id={headingId} ref={headingRef} tabIndex={-1}>상태별 대비</h2>
        <Segmented
          label="표시할 검사"
          size="sm"
          options={[{ value: "failed", label: `미달 ${count}` }, { value: "all", label: `전체 ${checks.length}` }]}
          value={view}
          onValueChange={setView}
        />
      </div>
      <p className="site-caption">
        브랜드 색을 쓰는 컴포넌트의 기본·호버·누름·포커스·선택 상태를 테마마다 {stateRuleCount}개씩 계산합니다. 글자는 4.5:1, 상태를 알리는 경계는 3:1이 기준이며, 계산한 색과 화면에 칠하는 8비트 색 중 낮은 대비로 판정합니다.
      </p>
      <p className="site-caption">
        페이지·표면·선택 배경 위의 색만 확인합니다. 비활성, 성공·경고·오류 색, 고대비 모드와 앱에서 추가한 배경이나 CSS는 검사하지 않으므로 실제 화면에서 확인해주세요. 색은 자동으로 바꾸지 않습니다.
      </p>
      <div className="theme-editor-state-modes">
        {modes.map((mode) => <ModeStates key={mode} settings={settings} mode={mode} checks={checks} all={view === "all"} />)}
      </div>
    </section>
  );
}
