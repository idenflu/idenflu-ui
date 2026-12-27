import * as React from "react";
import { Button, Heading, Segmented } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { useAfterPress } from "../shared/hooks";
import { ConditionRow } from "./ConditionRow";
import {
  conditionsOf, createCondition, createGroup, issueOf, joiners, matches, trimQuery, withConditions, type Condition, type Issue, type Match, type Query,
} from "./query";

/**
 * 고쳐야 할 첫 입력입니다. 날짜와 숫자 입력은 버튼을 누르는 동안 오류 표시를 미루므로, 아직 표시하지 않은 오류도
 * 입력의 유효성에서 함께 찾습니다.
 */
const firstProblem = (form: HTMLElement) => [...form.querySelectorAll<HTMLElement>("[data-condition] :is(input, button)")]
  .find((control) => control.getAttribute("aria-invalid") === "true" || isUnread(control));
const isUnread = (control: Element) => control instanceof HTMLInputElement && control.validity.customError;

function MatchSwitch({ label, value, onChange }: { label: string; value: Match; onChange: (match: Match) => void }) {
  return (
    <Segmented label={label} size="sm" value={value} options={Object.entries(matches).map(([match, text]) => ({ value: match, label: text }))}
      onValueChange={(match) => onChange(match as Match)} />
  );
}

/**
 * 값을 고친 조건의 오류를 버튼을 누르는 동작이 끝난 뒤에 지웁니다. 터치 화면은 손가락을 뗀 다음 포커스를 옮기고 같은
 * 작업에서 클릭까지 보내므로, 마우스를 누르고 있는지 확인하는 일도 그 뒤로 미룹니다.
 */
function useLateClear() {
  const afterPress = useAfterPress();
  const timers = React.useRef(new Set<ReturnType<typeof setTimeout>>());
  return React.useMemo(() => {
    const cancel = () => {
      timers.current.forEach(clearTimeout);
      timers.current.clear();
      afterPress.cancel();
    };
    const run = (work: () => void) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        afterPress.run(work);
      });
      timers.current.add(timer);
    };
    return { run, cancel };
  }, [afterPress]);
}

/** 조건을 작성합니다. '적용'을 눌러 확인을 통과한 조건만 onApply로 넘깁니다. */
export function ConditionForm({ draft, changed, onChange, onApply, onReset }: {
  draft: Query;
  /** 아직 결과에 적용하지 않은 변경이 있는지 여부입니다. */
  changed: boolean;
  onChange: (query: Query) => void;
  onApply: (query: Query) => void;
  onReset: () => void;
}) {
  const lateClear = useLateClear();
  const form = React.useRef<HTMLFormElement>(null);
  const [issues, setIssues] = React.useState<Record<string, Issue>>({});
  const [target, setTarget] = React.useState<{ selector?: string } | null>(null);
  // 새 조건이나 오류를 그린 뒤에 옮깁니다. selector가 없으면 고쳐야 할 첫 입력으로 갑니다.
  React.useEffect(() => {
    if (!form.current || !target) return;
    (target.selector ? form.current.querySelector<HTMLElement>(target.selector) : firstProblem(form.current))?.focus();
  }, [target]);
  const { match, groups } = draft;
  const many = groups.length > 1;

  const change = (groupKey: string, next: Condition) => {
    onChange(withConditions(draft, groupKey, (conditions) => conditions.map((condition) => (condition.key === next.key ? next : condition))));
    lateClear.run(() => setIssues((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== next.key))));
  };
  /** groupKey가 없으면 새 그룹을 만들어 넣습니다. */
  const append = (groupKey?: string) => {
    const used = groups.find((group) => group.key === groupKey)?.conditions ?? [];
    const condition = createCondition(used);
    onChange(groupKey ? withConditions(draft, groupKey, (conditions) => [...conditions, condition]) : { ...draft, groups: [...groups, createGroup(condition)] });
    setTarget({ selector: `[data-condition="${condition.key}"] button` });
  };
  const remove = (groupKey: string, key: string) => {
    const next = withConditions(draft, groupKey, (conditions) => conditions.filter((condition) => condition.key !== key));
    onChange(next);
    setTarget({ selector: `[data-add="${next.groups.some((group) => group.key === groupKey) ? groupKey : "group"}"]` });
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    lateClear.cancel();
    // 날짜와 숫자 입력은 읽을 수 없는 글자를 값으로 알리지 않고 직접 오류를 표시합니다. 그 문구를 그대로 둡니다.
    const unread = [...form.current!.querySelectorAll("input")].filter(isUnread)
      .map((input) => input.closest<HTMLElement>("[data-condition]")?.dataset.condition);
    const found = conditionsOf(draft).flatMap((condition) => {
      const issue = unread.includes(condition.key) ? null : issueOf(condition);
      return issue ? [[condition.key, issue] as const] : [];
    });
    setIssues(Object.fromEntries(found));
    if (found.length || unread.length) setTarget({});
    else onApply(trimQuery(draft));
  };
  const reset = () => {
    lateClear.cancel();
    setIssues({});
    onReset();
  };

  return (
    <form ref={form} noValidate className="app-panel app-stack" aria-labelledby="adv-conditions" onSubmit={submit}>
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="adv-conditions">검색 조건</Heading>
        {many && <MatchSwitch label="그룹 조합" value={match} onChange={(next) => onChange({ ...draft, match: next })} />}
      </div>
      {!groups.length && <p className="app-note">조건이 없으면 모든 문의를 표시합니다. 조건을 추가해 범위를 좁히세요.</p>}
      {groups.map((group, order) => {
        const groupName = `${order + 1}번째 그룹`;
        return (
          <React.Fragment key={group.key}>
            {order > 0 && <p className="adv-between">{joiners[match]}</p>}
            <div role="group" aria-label={many ? groupName : "조건"} className={many ? "app-stack adv-group" : "app-stack"}>
              <div className="app-section-head">
                <MatchSwitch label={many ? `${groupName} 조건 조합` : "조건 조합"} value={group.match}
                  onChange={(next) => onChange({ ...draft, groups: groups.map((other) => (other === group ? { ...group, match: next } : other)) })} />
                {many && (
                  <Button size="sm" variant="ghost" color="secondary" aria-label={`${groupName} 삭제`}
                    onClick={() => {
                      onChange({ ...draft, groups: groups.filter((other) => other !== group) });
                      setTarget({ selector: '[data-add="group"]' });
                    }}>
                    그룹 삭제
                  </Button>
                )}
              </div>
              <div className="adv-conditions">
                {group.conditions.map((condition, index) => (
                  <ConditionRow key={condition.key} condition={condition} name={`${many ? `${groupName} ` : ""}${index + 1}번째 조건`}
                    joiner={index === 0 ? "조건" : joiners[group.match]} issue={issues[condition.key]}
                    onChange={(next) => change(group.key, next)} onRemove={() => remove(group.key, condition.key)} />
                ))}
              </div>
              <div>
                <Button size="sm" variant="ghost" color="secondary" data-add={group.key} aria-label={many ? `${groupName}에 조건 추가` : undefined}
                  onClick={() => append(group.key)}><PlusIcon />조건 추가</Button>
              </div>
            </div>
          </React.Fragment>
        );
      })}
      <div className="adv-actions">
        <Button variant="outline" color="secondary" data-add="group" onClick={() => append()}><PlusIcon />{groups.length ? "그룹 추가" : "조건 추가"}</Button>
        {/* 문구가 생기면서 누르고 있던 버튼이 움직이지 않도록 자리를 비워 둡니다. */}
        <p className="adv-changed" role="status">{changed && "아직 적용하지 않은 변경이 있습니다."}</p>
        <div className="app-row">
          <Button variant="outline" color="secondary" onClick={reset}>초기화</Button>
          <Button type="submit">적용</Button>
        </div>
      </div>
    </form>
  );
}
