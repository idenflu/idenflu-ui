import * as React from "react";
import {
  Accordion, AccordionItem, Alert, Box, Button, Caption, Chip, EmptyState, FilterBar, GanttChart, Heading, KanbanBoard, Segmented, Select, Skeleton, Text, TextField,
  type GanttChartTask, type KanbanBoardCard,
} from "@idenflu/idf-ui-react";
import { FilterIcon, HistoryIcon, PlusIcon, RotateIcon } from "@idenflu/idf-ui-react/icons";
import {
  changedPatch, defaultFilters, editableFields, filterPlan, isOverdue, ownerName, patchProblem, periodText, pickFields, placeInColumn, planItems, planOptions, planOrder,
  planPeople, planPhases, planStatuses, planSummary, planToday, planUsers, planValues, schedulePatch, settlePatch,
  type PlanFilters, type PlanPatch, type PlanPlace, type PlanStatus, type PlanTask, type PlanUser, type PlanValues,
} from "./plan";
import { createPlanServer, type PlanApi, type PlanOutcome } from "./plan-server";
import { usePlan, type PlanEdit } from "./use-plan";
import { usePlanViewSettings, planListColumns, planViews, type PlanView } from "./plan-view-settings";
import { PlanConflictDialog, type PlanConflict } from "./conflict-dialog";
import { PlanHistoryDrawer } from "./history-drawer";
import { PlanTaskDrawer } from "./task-drawer";
import { PlanList, planListValues, sortPlan } from "./plan-list";
import { ExportMenu, ExportStatus, useExport, type ExportSource } from "./export/export-menu";
import { boardPages, ganttPages, tablePages } from "./export/output-drawing";

type PlanCard = KanbanBoardCard & { task: PlanTask };
type PlanMessage = { text: string; undo?: PlanEdit };
type PlanFailure = { edit: PlanEdit; reason: string; retryable: boolean };
/** 상세 창입니다. base가 null이면 새 작업입니다. key가 바뀌면 입력을 처음부터 시작합니다. */
type PlanDetail = { base: PlanTask | null; key: number };
/** quick은 간트와 보드의 변경입니다. 화면에 입력이 남지 않으므로 비교를 미뤄도 따로 보관합니다. */
type OpenConflict = PlanConflict & { source: "quick" | "detail" | "cell"; answer?: (saved: boolean) => void };

const planTitle = "주문 서비스 개편";
const planColumns = (Object.keys(planStatuses) as PlanStatus[]).map((id) => ({ id, title: planStatuses[id] }));
const planAssignees = Object.entries(planPeople).map(([id, name]) => ({ id, name }));
const failedReason = "서버와 통신하지 못해 저장하지 않았습니다.";
const cardLines = (task: PlanTask) => [`${planPhases[task.phase]} · 진행률 ${task.progress}%${isOverdue(task) ? " · 지연" : ""}`, periodText(task)];

function usePlanWidth() {
  const [element, setElement] = React.useState<HTMLDivElement | null>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!element) return;
    setWidth(element.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, width] as const;
}

/** 간트 차트, 보드와 목록이 같은 작업을 보여 주고 바꿉니다. 사용자가 바뀌면 key={user.id}로 새로 시작하세요. */
export function ProjectPlanning({ api, user }: { api: PlanApi; user: PlanUser }) {
  const [root, width] = usePlanWidth();
  const narrow = width > 0 && width < 640;
  const { settings, update, reset, notice: settingsNotice } = usePlanViewSettings(user.id);
  const { view, filters } = settings;
  const [message, setMessage] = React.useState<PlanMessage>({ text: "" });
  const [failures, setFailures] = React.useState<PlanFailure[]>([]);
  const [conflicts, setConflicts] = React.useState<OpenConflict[]>([]);
  const [comparing, setComparing] = React.useState<string | null>(null);
  const [resolving, setResolving] = React.useState({ saving: false, failure: "" });
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<PlanDetail | null>(null);
  const [detailSave, setDetailSave] = React.useState({ saving: false, failure: "" });
  const [history, setHistory] = React.useState<{ taskId: string | null } | null>(null);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const status = React.useRef<HTMLParagraphElement>(null);
  const keywordInput = React.useRef<HTMLInputElement>(null);

  const plan = usePlan(api, (changed) => {
    if (changed.length) setMessage({ text: `다른 편집자가 ‘${changed[0].title}’${changed.length > 1 ? ` 외 ${changed.length - 1}건` : ""}을 바꿔 최신 값을 표시합니다.` });
  });
  const tasks = plan.tasks ?? [];
  const ordered = React.useMemo(() => planOrder(plan.tasks ?? []), [plan.tasks]);
  const shown = React.useMemo(() => filterPlan(ordered, filters), [ordered, filters]);
  const cards = React.useMemo(() => (plan.tasks ?? []).map((task): PlanCard => ({
    id: task.id, title: task.title, columnId: task.status, assigneeId: task.owner, task,
    disabled: !editableFields(task, user).includes("status"), busy: plan.savingIds.has(task.id),
  })), [plan.tasks, user, plan.savingIds]);
  const shownIds = React.useMemo(() => new Set(shown.map(({ id }) => id)), [shown]);
  const shownCards = cards.filter(({ id }) => shownIds.has(id));
  const selected = tasks.find(({ id }) => id === selectedId) ?? null;
  const comparingNow = conflicts.find(({ base }) => base.id === comparing) ?? null;
  const filtered = filters.keyword !== "" || filters.owner !== "all" || filters.phase !== "all";
  const manager = user.role === "manager";
  const summary = planSummary(tasks);

  /* 저장 — 네 보기의 변경은 모두 여기를 거칩니다. */

  const openConflict = (conflict: OpenConflict) => {
    setConflicts((current) => [...current.filter(({ base }) => base.id !== conflict.base.id), conflict]);
    setResolving({ saving: false, failure: "" });
    setComparing(conflict.base.id);
  };
  const saved = ({ base, patch, via }: PlanEdit, task: PlanTask, place?: PlanPlace) => {
    const items = planItems.filter(({ fields }) => fields.some((name) => base[name] !== task[name]));
    const undone = via === "실행 취소";
    setMessage({
      text: undone ? `‘${task.title}’의 변경을 취소했습니다.`
        : items.length ? `‘${task.title}’ 저장 · ${items.map(({ label, text }) => `${label} ${text(task)}`).join(", ")}` : `‘${task.title}’의 순서를 바꿨습니다.`,
      undo: undone || !(items.length || place) ? undefined
        : { base: task, patch: pickFields(planValues(base), items.flatMap(({ fields }) => fields)), via: "실행 취소", place },
    });
    if (patch.status && task.status !== base.status && view === "gantt") setSelectedId(task.id);
  };
  /** undoPlace는 옮기기 전의 자리입니다. */
  const quickEdit = async (edit: PlanEdit, undoPlace?: PlanPlace) => {
    const { base } = edit;
    setFailures((current) => current.filter((item) => item.edit.base.id !== base.id));
    setMessage({ text: `‘${base.title}’의 변경을 저장하고 있습니다.` });
    const result = await plan.edit(edit);
    if (result.type === "saved") return saved(edit, result.task, undoPlace);
    setMessage({ text: "" });
    if (result.type === "conflict") {
      openConflict({ base, mine: { ...planValues(base), ...settlePatch(base, edit.patch) }, latest: result.latest, via: edit.via, again: false, source: "quick" });
    } else {
      setFailures((current) => [...current.filter((item) => item.edit.base.id !== base.id),
        { edit, reason: result.type === "rejected" ? result.reason : failedReason, retryable: result.type === "failed" }]);
    }
  };
  const saveCell = async (base: PlanTask, patch: PlanPatch): Promise<{ error?: string }> => {
    const edit: PlanEdit = { base, patch, via: "목록" }, result = await plan.edit(edit);
    if (result.type === "saved") { saved(edit, result.task); return {}; }
    if (result.type === "conflict") return new Promise((resolve) => openConflict({
      base, mine: { ...planValues(base), ...settlePatch(base, patch) }, latest: result.latest, via: "목록", again: false, source: "cell",
      // 비교를 미루면 입력한 값을 칸에 남깁니다.
      answer: (done) => resolve(done ? {} : { error: "다른 편집자가 먼저 저장했습니다. 다시 저장하면 최신 값과 비교합니다." }),
    }));
    return { error: result.type === "rejected" ? result.reason : failedReason };
  };
  const openDetail = (base: PlanTask | null) => {
    if (base) setSelectedId(base.id);
    setDetailSave({ saving: false, failure: "" });
    setDetail((current) => ({ base, key: (current?.key ?? 0) + 1 }));
  };
  const saveDetail = async (values: PlanValues) => {
    if (!detail) return;
    const { base } = detail;
    setDetailSave({ saving: true, failure: "" });
    const edit: PlanEdit | null = base && { base, patch: changedPatch(planValues(base), values), via: "상세" };
    const result = edit ? await plan.edit(edit) : await plan.create(values);
    setDetailSave({ saving: false, failure: result.type === "failed" ? failedReason : result.type === "rejected" ? result.reason : "" });
    if (result.type === "conflict" && base) openConflict({ base, mine: values, latest: result.latest, via: "상세", again: false, source: "detail" });
    if (result.type !== "saved") return;
    setDetail(null);
    setSelectedId(result.task.id);
    if (edit) saved(edit, result.task);
    else setMessage({ text: `‘${result.task.title}’ 작업을 추가했습니다.${filterPlan([result.task], filters).length ? "" : " 지금 조건에는 맞지 않아 보이지 않습니다."}` });
  };
  const closeConflict = (conflict: OpenConflict, done: boolean) => {
    setComparing(null);
    // 상세와 칸에는 입력이 그대로 있습니다. 간트와 보드의 변경만 화면 위에 보관합니다.
    if (done || conflict.source !== "quick") setConflicts((current) => current.filter((item) => item !== conflict));
    conflict.answer?.(done);
    if (done && conflict.source === "detail") setDetail(null);
    if (conflict.source === "quick") setTimeout(() => status.current?.focus());
  };
  const saveCompared = async (conflict: OpenConflict, patch: PlanPatch) => {
    const { latest, via } = conflict;
    if (!Object.keys(patch).length) {
      setMessage({ text: `‘${latest.title}’은 최신 값과 같아 저장하지 않았습니다.` });
      return closeConflict(conflict, true);
    }
    setResolving({ saving: true, failure: "" });
    // 방금 비교한 버전을 보냅니다. 그사이 또 바뀌었으면 덮어쓰지 않고 다시 비교합니다.
    const edit: PlanEdit = { base: latest, patch, via }, result = await plan.edit(edit);
    if (result.type === "conflict") setConflicts((current) => current.map((item) => (item === conflict ? { ...conflict, latest: result.latest, again: true } : item)));
    setResolving({ saving: false, failure: result.type === "failed" ? failedReason : result.type === "rejected" ? result.reason : "" });
    if (result.type !== "saved") return;
    saved(edit, result.task);
    closeConflict(conflict, true);
  };

  /* 보기 */

  const ganttTasks = React.useMemo(() => shown.map((task): GanttChartTask => ({
    id: task.id, name: task.title, start: task.start, end: task.end, progress: task.progress, dependsOn: task.dependsOn,
    // 완료와 지연은 차트가 status로 표시합니다.
    assignee: ownerName(task.owner), description: task.status === "done" ? undefined : planStatuses[task.status], readOnly: !editableFields(task, user).includes("start"),
    status: task.status === "done" ? "done" : isOverdue(task) ? "delayed" : undefined,
  })), [shown, user]);
  // 끄는 사이 이 작업의 일정이 바뀌면 차트가 끌기를 취소합니다. 다른 항목만 바뀌었으면 옮긴 값만 최신 작업에 더합니다.
  const scheduleChange = (previous: GanttChartTask, next: GanttChartTask) => {
    const base = tasks.find(({ id }) => id === next.id);
    return base && { base, patch: settlePatch(base, schedulePatch(previous, next)) };
  };
  const setFilters = (change: Partial<PlanFilters>) => update({ filters: { ...filters, ...change } });
  const resetFilters = () => {
    update({ filters: defaultFilters });
    keywordInput.current?.focus();
  };

  const conditions = [
    { id: "keyword", label: "검색어", value: filters.keyword },
    { id: "owner", label: "담당자", value: filters.owner === "all" ? "" : filters.owner === "none" ? "담당자 없음" : planPeople[filters.owner] },
    { id: "phase", label: "단계", value: filters.phase === "all" ? "" : planPhases[filters.phase] },
  ].filter(({ value }) => value);
  const exporter = useExport(`${planTitle}-${planViews[view]}-${planToday}`, (): ExportSource => {
    const columns = planListColumns.filter((id) => !settings.hidden.includes(id)), titles = new Map(tasks.map(({ id, title }) => [id, title]));
    const listed = view === "list" ? sortPlan(shown, settings.sort) : view === "gantt" ? shown
      : planColumns.flatMap(({ id }) => shownCards.filter(({ columnId }) => columnId === id).map(({ task }) => task));
    return {
      heading: {
        title: `${planTitle} · ${planViews[view]}`,
        notes: [`${planToday} 기준 · 작업 ${listed.length}건${filtered ? ` (전체 ${tasks.length}건)` : ""}`, ...(conditions.length ? [`조건 · ${conditions.map(({ label, value }) => `${label} ${value}`).join(", ")}`] : [])],
      },
      draw: (options) => view === "gantt" ? ganttPages({ tasks: ganttTasks, scale: settings.scale, today: planToday }, options)
        : view === "board" ? boardPages({ columns: planColumns, cards: shownCards, assignees: planAssignees, describe: ({ task }) => cardLines(task) }, options)
        : tablePages({ columns: columns.map((id) => ({ label: planListValues[id].header, width: planListValues[id].width })), rows: listed.map((task) => columns.map((id) => planListValues[id].text(task))) }, options),
      rows: view === "list" ? [columns.map((id) => (id === "progress" ? "진행률(%)" : planListValues[id].header)), ...listed.map((task) => columns.map((id) => (id === "progress" ? task.progress : planListValues[id].text(task))))]
        : [["ID", "작업", "단계", "상태", "지연", "진행률(%)", "담당자", "시작일", "종료일", "선행 작업", "메모"],
          ...listed.map((task) => [task.id, task.title, planPhases[task.phase], planStatuses[task.status], isOverdue(task) ? "지연" : "", task.progress, ownerName(task.owner),
            task.start, task.end, task.dependsOn.map((id) => titles.get(id) ?? id).join(", "), task.note])],
    };
  });

  const content = plan.failed ? (
    <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={plan.retry}>다시 시도</Button>}>프로젝트 일정을 불러오지 못했습니다.</Alert>
  ) : !plan.tasks ? <Skeleton height={320} aria-label="프로젝트 일정을 불러오는 중입니다." />
  : !tasks.length ? (
    <EmptyState title="등록된 작업이 없습니다" description={manager ? "첫 작업을 추가하면 세 보기에 함께 표시합니다." : "프로젝트 관리자가 작업을 추가하면 여기에 표시합니다."}
      actions={manager && <Button onClick={() => openDetail(null)}><PlusIcon />작업 추가</Button>} />
  ) : !shown.length ? (
    <EmptyState title="조건에 맞는 작업이 없습니다" description={`전체 ${tasks.length}건 중 일치하는 작업이 없습니다. 조건을 바꾸거나 초기화하세요.`}
      actions={<Button variant="outline" color="secondary" onClick={resetFilters}>조건 초기화</Button>} />
  ) : view === "gantt" ? (
    <GanttChart
      label={`${planTitle} 일정`} tasks={ganttTasks} today={planToday} density="compact" maxHeight={560}
      scale={settings.scale} onScaleChange={(scale) => update({ scale })}
      // 넓은 화면에서 정한 너비가 좁은 화면을 가리지 않도록, 좁은 화면의 너비는 저장하지 않습니다.
      nameWidth={narrow ? undefined : settings.nameWidth ?? undefined} defaultNameWidth={narrow ? 152 : undefined} onNameWidthChange={narrow ? undefined : (nameWidth) => update({ nameWidth })}
      // 선행 작업과 날짜가 겹치면 알리기만 합니다. 다른 작업의 날짜는 옮기지 않습니다.
      showIssues={["dateConflict"]}
      selectionMode="single" selectedTaskId={selectedId} onSelectedTaskIdChange={setSelectedId}
      editable={manager}
      validateTaskChange={({ previous, task }) => {
        const change = scheduleChange(previous, task);
        return change && patchProblem(change.base, change.patch, tasks, user);
      }}
      onTasksChange={(_, { previous, task }) => {
        const change = scheduleChange(previous, task);
        if (change && Object.keys(change.patch).length) void quickEdit({ ...change, via: "간트 차트" });
      }}
      onTaskEdit={({ id }) => openDetail(tasks.find((task) => task.id === id) ?? null)}
    />
  ) : view === "board" ? (
    <KanbanBoard
      label={`${planTitle} 보드`} columns={planColumns} cards={cards} assignees={manager ? planAssignees : undefined}
      // 조건은 filterCard로 거릅니다. cards를 걸러 전달하면 가려진 카드의 순서를 잃습니다.
      filterCard={({ id }) => shownIds.has(id)} onCardOpen={({ task }) => openDetail(task)}
      collapsible collapsedColumnIds={settings.collapsed} onCollapsedColumnIdsChange={(collapsed) => update({ collapsed })}
      validateMove={({ card, toColumnId }) => patchProblem(card.task, settlePatch(card.task, { status: toColumnId as PlanStatus }), tasks, user)}
      onCardsChange={(next, change) => {
        const { task } = change.card;
        if (change.type === "assignee") return void quickEdit({ base: task, patch: { owner: change.toAssigneeId }, via: "보드" });
        void quickEdit({
          base: task, via: "보드", place: placeInColumn(next, task.id),
          patch: change.toColumnId === task.status ? {} : { status: change.toColumnId as PlanStatus },
        }, placeInColumn(cards, task.id));
      }}
      renderCard={({ task }) => (
        <Box display="grid" gap="var(--ids-space-01)" justifyItems="start">
          {cardLines(task).map((line) => <Caption key={line}>{line}</Caption>)}
          {!manager && <Caption>담당 {ownerName(task.owner)}</Caption>}
          {task.id === selectedId && <Chip size="sm" color="primary">선택됨</Chip>}
        </Box>
      )}
    />
  ) : (
    <PlanList label={`${planTitle} 목록`} tasks={shown} allTasks={tasks} user={user} selectedId={selectedId} settings={settings} onSettingsChange={update} onOpen={openDetail} onSave={saveCell} />
  );

  const damage = plan.damaged && (
    <Alert severity="warning" role="alert" action={
      <Box as="span" display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        {tasks.length > 0 && <Button size="sm" variant="outline" color="secondary" onClick={() => { status.current?.focus(); void plan.repair("keep"); }}>읽은 작업으로 계속</Button>}
        <Button size="sm" variant="outline" color="secondary" onClick={() => { status.current?.focus(); void plan.repair("reset"); }}>처음 데이터로 초기화</Button>
      </Box>
    }>
      {plan.damaged.dropped === null ? "저장된 작업 데이터를 읽을 수 없습니다." : `저장된 데이터에서 읽을 수 없거나 ID가 겹치는 항목 ${plan.damaged.dropped}건을 뺐습니다.`} 계속할 방법을 고르기 전에는 원래 데이터를 지우지 않고, 변경도 저장하지 않습니다.
    </Alert>
  );
  const filterFields = !narrow || filtersOpen;
  return (
    <Box ref={root} display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)" minWidth={0} color="var(--ids-text)">
      <Box display="flex" flexWrap="wrap" alignItems="end" justifyContent="space-between" gap="var(--ids-space-03)">
        <Box display="grid" gap="var(--ids-space-01)" minWidth={0}>
          <Heading as="h3" size="md">{planTitle}</Heading>
          <Caption as="p" style={{ margin: 0 }}>작업 {summary.total}건 · 완료 {summary.done}건 · 지연 {summary.overdue}건 · 평균 진행률 {summary.progress}%</Caption>
        </Box>
        <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
          <Button variant="outline" color="secondary" disabled={!plan.tasks} onClick={() => setHistory({ taskId: null })}><HistoryIcon />변경 이력</Button>
          <ExportMenu exporter={exporter} disabled={!shown.length} />
          {manager && <Button disabled={!plan.tasks} onClick={() => openDetail(null)}><PlusIcon />작업 추가</Button>}
        </Box>
      </Box>
      <FilterBar label="작업 조건" filters={conditions} filtersLabel="적용한 조건" onFiltersClear={resetFilters}
        onFilterRemove={({ id }) => setFilters({ [id]: defaultFilters[id as keyof PlanFilters] })}
        actions={narrow && <Button variant="outline" color="secondary" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}><FilterIcon />{filtersOpen ? "조건 접기" : "담당자·단계"}</Button>}>
        <Box flex="2 1 12rem"><TextField ref={keywordInput} label="작업 찾기" type="search" autoComplete="off" placeholder="작업 이름이나 ID" value={filters.keyword} onChange={(event) => setFilters({ keyword: event.target.value })} /></Box>
        {filterFields && <Box flex="1 1 9rem"><Select label="담당자" value={filters.owner} onValueChange={(owner) => setFilters({ owner })} options={[{ value: "all", label: "전체 담당자" }, ...planOptions(planPeople), { value: "none", label: "담당자 없음" }]} /></Box>}
        {filterFields && <Box flex="1 1 9rem"><Select label="단계" value={filters.phase} onValueChange={(phase) => setFilters({ phase })} options={[{ value: "all", label: "전체 단계" }, ...planOptions(planPhases)]} /></Box>}
      </FilterBar>
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-02)">
        <Segmented label="보기" value={view} onValueChange={(next) => update({ view: next as PlanView })} options={planOptions(planViews)} />
        <Button size="sm" variant="ghost" color="secondary" onClick={() => {
          reset();
          setMessage({ text: "보기, 배율, 너비, 접은 열과 조건을 처음으로 되돌렸습니다. 작업 데이터는 그대로입니다." });
        }}><RotateIcon />보기 초기화</Button>
      </Box>
      <Box display="grid" gap="var(--ids-space-02)" gridTemplateColumns="minmax(0, 1fr)">
        <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
          {selected ? <>
            <Text as="span" style={{ overflowWrap: "anywhere" }}><strong>{selected.title}</strong> · {planStatuses[selected.status]} {selected.progress}% · {periodText(selected)}</Text>
            {!shownIds.has(selected.id) && <Caption>지금 조건에서는 보이지 않습니다.</Caption>}
            <Button size="sm" variant="outline" color="secondary" onClick={() => openDetail(selected)}>{editableFields(selected, user).length ? "상세 편집" : "상세 보기"}</Button>
            <Button size="sm" variant="ghost" color="secondary" onClick={() => { setSelectedId(null); status.current?.focus(); }}>선택 해제</Button>
          </> : <Caption as="p" style={{ margin: 0 }}>작업을 선택하면 보기를 바꿔도 이어서 편집할 수 있습니다.</Caption>}
        </Box>
        <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
          <Caption as="p" role="status" ref={status} tabIndex={-1} style={{ margin: 0, overflowWrap: "anywhere" }}>{message.text}</Caption>
          {message.undo && <Button size="sm" variant="ghost" onClick={() => {
            const undo = message.undo!;
            status.current?.focus();
            void quickEdit(undo);
          }}>실행 취소</Button>}
        </Box>
        <ExportStatus exporter={exporter} />
        {damage}
        {failures.map((failure) => {
          const { edit, reason, retryable } = failure, dismiss = () => {
            status.current?.focus();
            setFailures((current) => current.filter((item) => item !== failure));
          };
          return (
            <Alert key={edit.base.id} severity="danger" role="alert" action={
              <Box as="span" display="flex" gap="var(--ids-space-02)">
                {retryable && <Button size="sm" variant="outline" color="secondary" onClick={() => { dismiss(); void quickEdit(edit); }}>다시 시도</Button>}
                <Button size="sm" variant="ghost" color="secondary" onClick={dismiss}>{retryable ? "변경 버리기" : "닫기"}</Button>
              </Box>
            }>‘{edit.base.title}’을 이전 값으로 되돌렸습니다. {reason}</Alert>
          );
        })}
        {conflicts.filter(({ source, base }) => source === "quick" && base.id !== comparing).map((conflict) => (
          <Alert key={conflict.base.id} severity="warning" action={
            <Button size="sm" variant="outline" color="secondary" onClick={() => {
              // 미룬 사이 작업이 또 바뀌었을 수 있어 지금의 최신 값과 비교합니다.
              openConflict({ ...conflict, latest: plan.latest(conflict.base.id) ?? conflict.latest });
            }}>변경 비교</Button>
          }>‘{conflict.base.title}’에 저장하지 않은 내 변경이 있습니다.</Alert>
        ))}
        {settingsNotice && <Caption as="p" style={{ margin: 0 }}>{settingsNotice === "broken" ? "저장된 보기 설정을 읽을 수 없어 기본 보기로 열었습니다. 작업 데이터는 그대로입니다." : "이 브라우저에 보기 설정을 저장할 수 없어 이 화면에서만 유지합니다."}</Caption>}
        {plan.notice && <Caption as="p" style={{ margin: 0 }}>{plan.notice}</Caption>}
      </Box>
      {content}

      {detail && (
        <PlanTaskDrawer key={detail.key} task={detail.base} latest={detail.base && plan.latest(detail.base.id)} tasks={tasks} user={user}
          saving={detailSave.saving} failure={detailSave.failure} onSave={(values) => void saveDetail(values)}
          onReload={() => openDetail(detail.base && plan.latest(detail.base.id))}
          onHistory={() => { setHistory({ taskId: detail.base!.id }); setDetail(null); }} onClose={() => setDetail(null)} />
      )}
      <PlanHistoryDrawer open={!!history} taskId={history?.taskId ?? null} tasks={tasks} user={user} load={api.history}
        onShowAll={() => setHistory({ taskId: null })} onClose={() => setHistory(null)} onRestore={(base, patch) => void quickEdit({ base, patch, via: "복구" })} />
      <PlanConflictDialog conflict={comparingNow} saving={resolving.saving} failure={resolving.failure}
        onSave={(patch) => { if (comparingNow) void saveCompared(comparingNow, patch); }}
        onUseLatest={() => {
          if (!comparingNow) return;
          setMessage({ text: `‘${comparingNow.latest.title}’의 내 변경을 버리고 최신 값을 표시합니다.` });
          closeConflict(comparingNow, true);
        }}
        onClose={() => { if (comparingNow) closeConflict(comparingNow, false); }} />
    </Box>
  );
}

/* 예제 제어 — 응답과 편집자를 바꿔 보는 부분입니다. 앱에는 복사하지 않아도 됩니다. */

export function ProjectPlanningDemo() {
  const [outcome, setOutcome] = React.useState<PlanOutcome>("normal");
  const [server] = React.useState(() => createPlanServer(() => setOutcome("normal")));
  const [userId, setUserId] = React.useState(planUsers[0].id);
  const [run, setRun] = React.useState(0);
  const user = planUsers.find(({ id }) => id === userId) ?? planUsers[0];
  const api = React.useMemo(() => server.as(user), [server, user]);
  const roles = { manager: "모든 작업 편집", member: "내 작업만 편집", viewer: "읽기 전용" };
  return (
    <Box display="grid" gap="var(--ids-space-05)" gridTemplateColumns="minmax(0, 1fr)" minWidth={0}>
      <ProjectPlanning key={`${user.id}:${run}`} api={api} user={user} />
      <Accordion>
        <AccordionItem title="예제 상황 바꾸기">
          <Box display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
            <Box display="flex" flexWrap="wrap" gap="var(--ids-space-03)">
              <Box flex="1 1 14rem">
                <Select label="로그인한 사용자" value={userId} onValueChange={setUserId} options={planUsers.map(({ id, name, role }) => ({ value: id, label: `${name} · ${roles[role]}` }))} />
              </Box>
              <Box flex="1 1 14rem">
                <Select label="다음 응답" value={outcome} onValueChange={(value) => { server.next = value as PlanOutcome; setOutcome(server.next); }} options={[
                  { value: "normal", label: "정상" }, { value: "saveError", label: "저장 실패" }, { value: "conflict", label: "다른 편집자가 먼저 저장" }, { value: "loadError", label: "조회 실패" },
                ]} />
              </Box>
            </Box>
            <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
              <Button size="sm" variant="outline" color="secondary" onClick={() => void server.rival("PLN-04")}>다른 편집자가 ‘알림 문구 정리’ 수정</Button>
              <Button size="sm" variant="outline" color="secondary" onClick={() => setRun(run + 1)}>다시 조회</Button>
              <Button size="sm" variant="outline" color="secondary" onClick={() => { server.reset([]); setRun(run + 1); }}>빈 프로젝트로 바꾸기</Button>
              <Button size="sm" variant="outline" color="secondary" onClick={() => { server.reset(); setRun(run + 1); }}>예제 데이터 초기화</Button>
            </Box>
            <Caption as="p" style={{ margin: 0 }}>같은 주소를 탭 두 개로 열면 한쪽에서 저장한 내용이 다른 쪽에 바로 표시됩니다. 두 탭에서 같은 작업의 상세를 열고 차례로 저장하면 충돌을 직접 확인할 수 있습니다.</Caption>
          </Box>
        </AccordionItem>
      </Accordion>
    </Box>
  );
}
