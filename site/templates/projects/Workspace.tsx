import { Button, Select, TextField } from "@idenflu/idf-ui-react";
import { CalendarIcon, CheckCircleIcon, RotateIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";
import { planPeople, planPhases } from "./data";
import { isOverdue, periodText, planOptions } from "./rules";
import type { PlanLayout } from "./ProjectPlanning";

function Track({ percent }: { percent: number }) {
  return <span className="prj-track" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>;
}

/** 작업의 조회와 편집은 기본형과 같습니다. 보드의 이동, 담당자 선택도 KanbanBoard가 처리합니다. */
export const workspace: PlanLayout = {
  boardClasses: { card: "prj-card", column: "prj-column" },
  feedbackClass: "prj-feedback",
  summary({ progress, total, done, overdue }) {
    return (
      <div className="prj-totals">
        <span>평균 진행률 <strong>{progress}%</strong></span><Track percent={progress} />
        <span>전체 {total}건</span><span>완료 {done}건</span>
        {overdue > 0 && <span className="prj-late">지연 {overdue}건</span>}
      </div>
    );
  },
  filters({ filters, input, change, reset }) {
    return (
      <div className="prj-filters" role="group" aria-label="작업 조건">
        <TextField ref={input} label="작업 찾기" hideLabel type="search" prefix={<SearchIcon />} prefixDecorative
          placeholder="작업 이름이나 ID 검색" autoComplete="off" value={filters.keyword} onChange={(event) => change({ keyword: event.target.value })} />
        <Select label="단계" hideLabel value={filters.phase} onValueChange={(phase) => change({ phase })}
          options={[{ value: "all", label: "전체 단계" }, ...planOptions(planPhases)]} />
        <div className="prj-people" role="group" aria-label="담당자">
          {[...planOptions(planPeople), { value: "none", label: "미배정" }].map(({ label, value }) => (
            <button type="button" key={value} data-owner={value} title={label} aria-pressed={value === filters.owner}
              onClick={() => change({ owner: filters.owner === value ? "all" : value })}>
              {label}
            </button>
          ))}
        </div>
        <Button size="sm" variant="ghost" color="secondary" onClick={reset}><RotateIcon />보기 초기화</Button>
      </div>
    );
  },
  card(task) {
    return (
      <div className="prj-meta" data-stage={task.status}>
        <div className="prj-info">
          <span className="prj-phase" data-phase={task.phase}>{planPhases[task.phase]}</span>
          <span>{task.id}</span>
          {isOverdue(task) && <span className="prj-late">지연</span>}
        </div>
        <div className="prj-percent">
          <Track percent={task.progress} />
          {task.progress === 100 && <CheckCircleIcon />}
          <span><span className="app-hidden">진행률 </span>{task.progress}%</span>
        </div>
      </div>
    );
  },
  footer(task) {
    return (
      <span className={`prj-due${isOverdue(task) ? " prj-late" : ""}`}>
        <CalendarIcon />
        <span className="app-hidden">{periodText(task)}</span>
        <span aria-hidden="true">{task.end ? `${Number(task.end.slice(5, 7))}월 ${Number(task.end.slice(-2))}일${task.status === "done" ? "" : "까지"}` : "기한 없음"}</span>
      </span>
    );
  },
};
