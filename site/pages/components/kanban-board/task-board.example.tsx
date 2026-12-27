import * as React from "react";
import {
  Box, Button, Checkbox, Chip, DatePicker, Drawer, DrawerActions, DrawerContent, DrawerTitle,
  DropdownMenu, DropdownMenuItem, FilterBar, KanbanBoard, Select, Text, TextArea, TextField,
  assignKanbanBoardCards, moveKanbanBoardCard, moveKanbanBoardCards, undoKanbanBoardChanges,
  type KanbanBoardActions, type KanbanBoardAssignee, type KanbanBoardBulkResult,
  type KanbanBoardCard, type KanbanBoardChange, type KanbanBoardColumn, type KanbanBoardMove,
  type KanbanBoardSwimlanes,
} from "@idenflu/idf-ui-react";
import {
  ArrowRightIcon, CalendarClockIcon, CalendarIcon, ListChecksIcon, TrashIcon, UndoIcon, UserIcon,
  WarningIcon,
} from "@idenflu/idf-ui-react/icons";

type Priority = "high" | "medium" | "low";

interface Task extends KanbanBoardCard {
  priority: Priority;
  projectId: string;
  labels: string[];
  /** 시간대에 따라 하루가 밀리지 않도록 YYYY-MM-DD 문자열로 둡니다. */
  due: string | null;
  createdAt: string;
  checklist: { text: string; done: boolean }[];
  description: string;
}

interface Board {
  tasks: Task[];
  columns: KanbanBoardColumn[];
}

/* 날짜: 오늘을 기준으로 남은 일수를 계산합니다. */

const dayTime = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date);
};
const addDays = (day: string, days: number) =>
  new Date(dayTime(day) + days * 86400000).toISOString().slice(0, 10);
const localDay = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

type DueState = "overdue" | "today" | "soon" | "later" | "none";

/** 사흘 안에 끝내야 하면 임박으로 봅니다. 끝낸 업무는 늦었어도 강조하지 않습니다. */
function dueOf({ due, columnId }: Task, today: string): { state: DueState; label: string } {
  if (!due) return { state: "none", label: "" };
  const [, month, date] = due.split("-").map(Number);
  const plain = `${month}월 ${date}일`;
  const left = Math.round((dayTime(due) - dayTime(today)) / 86400000);
  if (columnId === "done" || left > 3) return { state: "later", label: plain };
  if (left < 0) return { state: "overdue", label: `${plain} · ${-left}일 지남` };
  if (left === 0) return { state: "today", label: "오늘 마감" };
  return { state: "soon", label: `${plain} · ${left}일 남음` };
}

const dueColors: Record<DueState, string> = {
  overdue: "var(--ids-text-danger)",
  today: "var(--ids-warning)",
  soon: "var(--ids-text)",
  later: "var(--ids-text-secondary)",
  none: "var(--ids-text-secondary)",
};
const dueIcons = { overdue: WarningIcon, today: CalendarClockIcon, soon: CalendarClockIcon, later: CalendarIcon };

/* 예제 데이터 */

const priorities: { value: Priority; label: string }[] = [
  { value: "high", label: "높음" },
  { value: "medium", label: "보통" },
  { value: "low", label: "낮음" },
];
const projects = [
  { value: "inbound", label: "입고 자동화" },
  { value: "mobile", label: "모바일 앱" },
];
const assignees: KanbanBoardAssignee[] = [
  { id: "kim", name: "김서연" },
  { id: "park", name: "박준호" },
  { id: "lee", name: "이하늘" },
];
const initialColumns: KanbanBoardColumn[] = [
  { id: "todo", title: "할 일", color: "neutral" },
  { id: "doing", title: "진행 중", color: "info", limit: 3 },
  { id: "review", title: "검토", color: "warning" },
  { id: "done", title: "완료", color: "success", locked: true, hideCardAdd: true },
];
const checks = (done: number, ...texts: string[]) =>
  texts.map((text, index) => ({ text, done: index < done }));

function initialTasks(today: string): Task[] {
  const day = (days: number) => addDays(today, days);
  return [
    { id: "T-1", columnId: "todo", title: "입고 라벨 양식 확정", assigneeId: "kim", priority: "high", projectId: "inbound", labels: ["양식"], due: day(-2), createdAt: day(-12), checklist: checks(1, "거래처 의견 확인", "시안 확정"), description: "거래처마다 다른 라벨을 한 가지로 맞춥니다." },
    { id: "T-2", columnId: "todo", title: "알림 문구 검토", assigneeId: null, priority: "medium", projectId: "mobile", labels: ["문구"], due: day(2), createdAt: day(-5), checklist: [], description: "" },
    { id: "T-3", columnId: "todo", title: "바코드 인식 거리 측정", assigneeId: "park", priority: "low", projectId: "inbound", labels: ["현장"], due: day(12), createdAt: day(-9), checklist: [], description: "" },
    { id: "T-4", columnId: "doing", title: "입고 검수 화면 개발", assigneeId: "park", priority: "high", projectId: "inbound", labels: ["개발"], due: day(0), createdAt: day(-10), checklist: checks(2, "목록", "수량 입력", "사진 첨부"), description: "" },
    { id: "T-5", columnId: "doing", title: "로그인 유지 시간 조정", assigneeId: "lee", priority: "medium", projectId: "mobile", labels: ["개발", "보안"], due: day(6), createdAt: day(-3), checklist: [], description: "" },
    { id: "T-6", columnId: "review", title: "오프라인 저장 방식 정리", assigneeId: "lee", priority: "medium", projectId: "mobile", labels: ["문서"], due: day(1), createdAt: day(-7), checklist: checks(2, "저장 항목", "충돌 처리"), description: "" },
    { id: "T-7", columnId: "done", title: "컨베이어 신호 연결 시험", assigneeId: "kim", priority: "high", projectId: "inbound", labels: ["현장"], due: day(-6), createdAt: day(-20), checklist: checks(1, "신호 확인"), description: "", disabled: true },
  ];
}

/* 필터, 정렬, 묶기 */

const all = "all";
const noFilter = { text: "", assignee: all, status: all, due: all, priority: all };
type Filter = typeof noFilter;

const matches = (task: Task, filter: Filter, today: string) => {
  const { state } = dueOf(task, today);
  return (
    `${task.title} ${task.labels.join(" ")}`.toLowerCase().includes(filter.text.trim().toLowerCase()) &&
    (filter.assignee === all || (task.assigneeId ?? "none") === filter.assignee) &&
    (filter.status === all || task.columnId === filter.status) &&
    (filter.due === all || state === filter.due) &&
    (filter.priority === all || task.priority === filter.priority)
  );
};

const rank = (task: Task) => priorities.findIndex(({ value }) => value === task.priority);
const sorts: Record<string, { label: string; compare?: (a: Task, b: Task) => number }> = {
  manual: { label: "직접 정한 순서" },
  // 마감일이 없는 업무는 끝에 둡니다.
  due: { label: "마감일이 빠른 순", compare: (a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") },
  priority: { label: "우선순위가 높은 순", compare: (a, b) => rank(a) - rank(b) },
  created: { label: "최근 등록한 순", compare: (a, b) => b.createdAt.localeCompare(a.createdAt) },
};

const groups: Record<string, { label: string; lanes?: KanbanBoardSwimlanes<Task> }> = {
  none: { label: "묶지 않음" },
  assignee: {
    label: "담당자",
    lanes: {
      lanes: [...assignees.map(({ id, name }) => ({ id, title: name })), { id: "none", title: "담당자 없음" }],
      getLaneId: (task) => task.assigneeId ?? "none",
      setLaneId: (task, id) => ({ ...task, assigneeId: id === "none" ? null : id }),
    },
  },
  project: {
    label: "프로젝트",
    lanes: {
      lanes: projects.map(({ value, label }) => ({ id: value, title: label })),
      getLaneId: (task) => task.projectId,
      setLaneId: (task, id) => ({ ...task, projectId: id }),
    },
  },
  priority: {
    label: "우선순위",
    lanes: {
      lanes: priorities.map(({ value, label }) => ({ id: value, title: label })),
      getLaneId: (task) => task.priority,
      setLaneId: (task, id) => ({ ...task, priority: id as Priority }),
    },
  },
};
const choices = (items: Record<string, { label: string }>) =>
  Object.entries(items).map(([value, { label }]) => ({ value, label }));

/* 업무 규칙: 끌기, 이동 메뉴, 일괄 이동과 상세 화면이 모두 이 함수로 확인합니다. */

function checkMove({ card, toColumnId, fromColumnId }: KanbanBoardMove<Task>) {
  if (toColumnId !== "done" || fromColumnId === "done") return null;
  if (!card.assigneeId) return "담당자를 지정한 뒤 완료하세요.";
  if (card.checklist.some(({ done }) => !done)) return "체크리스트를 모두 마친 뒤 완료하세요.";
  return null;
}

/** 바꾸지 못한 카드의 이유를 문장으로 모읍니다. */
const refusalText = ({ refused }: KanbanBoardBulkResult<Task>) =>
  refused
    .map(({ card, reason, message }) => {
      const why = { locked: "수정할 수 없는 카드입니다.", limit: "열이 가득 찼습니다.", rule: message }[reason];
      return `‘${card.title}’: ${why}`;
    })
    .join(" ");

/** 카드에는 우선순위와 라벨을 먼저, 기한과 진행 수를 아래에 표시합니다. */
function TaskLabels({ task }: { task: Task }) {
  return (
    <Box display="flex" flexWrap="wrap" gap="var(--ids-space-01)">
      {task.priority !== "medium" && (
        <Chip size="sm" color={task.priority === "high" ? "danger" : "neutral"}>
          우선순위 {task.priority === "high" ? "높음" : "낮음"}
        </Chip>
      )}
      {task.labels.map((label) => <Chip key={label} size="sm" variant="outline">{label}</Chip>)}
    </Box>
  );
}

function TaskFacts({ task, today }: { task: Task; today: string }) {
  const due = dueOf(task, today);
  const done = task.checklist.filter((item) => item.done).length;
  const Icon = due.state === "none" ? null : dueIcons[due.state];
  const row = { display: "inline-flex", alignItems: "center", gap: "var(--ids-space-01)" } as const;
  return (
    <Box display="flex" flexWrap="wrap" gap="0 var(--ids-space-02)">
      {Icon && (
        <span style={{ ...row, color: dueColors[due.state], fontWeight: due.state === "overdue" || due.state === "today" ? 600 : undefined }}>
          <Icon size={14} />{due.label}
        </span>
      )}
      {task.checklist.length > 0 && (
        <span style={row}>
          <ListChecksIcon size={14} />
          <span aria-hidden="true">{done}/{task.checklist.length}</span>
          <span style={{ position: "absolute", clipPath: "inset(50%)" }}>
            체크리스트 {task.checklist.length}개 중 {done}개 완료
          </span>
        </span>
      )}
    </Box>
  );
}

export function TaskBoard() {
  const [today] = React.useState(() => localDay(new Date()));
  const [board, setBoard] = React.useState<Board>(() => ({ tasks: initialTasks(today), columns: initialColumns }));
  const { tasks, columns } = board;
  const [filter, setFilter] = React.useState(noFilter);
  const [sort, setSort] = React.useState("manual");
  const [group, setGroup] = React.useState("none");
  const [selecting, setSelecting] = React.useState(false);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [notice, setNotice] = React.useState("카드를 옮기거나 제목을 눌러 수정해 보세요.");
  // 되돌리는 함수를 차례로 쌓습니다. 마지막에 한 일부터 되돌립니다.
  const [history, setHistory] = React.useState<{ label: string; undo: (board: Board) => Board }[]>([]);
  const nextId = React.useRef(100);
  const actions = React.useRef<KanbanBoardActions>(null);

  const apply = (next: Partial<Board>, label: string, undo: (board: Board) => Board, detail = "") => {
    setBoard((current) => ({ ...current, ...next }));
    setHistory((items) => [...items.slice(-19), { label, undo }]);
    setNotice(`${label}${detail && ` ${detail}`}`);
  };
  const undoLast = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setBoard(last.undo);
    setHistory((items) => items.slice(0, -1));
    setNotice(`실행 취소: ${last.label}`);
  };
  const applyChanges = (next: Task[], changes: KanbanBoardChange<Task>[], label: string, detail?: string) =>
    apply({ tasks: next }, label, (current) => ({ ...current, tasks: undoKanbanBoardChanges(current.tasks, changes) }), detail);
  const titleOf = (columnId: string) => columns.find(({ id }) => id === columnId)?.title ?? "";
  const nameOf = (id: string | null) => assignees.find((person) => person.id === id)?.name ?? "담당자 없음";

  // 필터와 묶기는 함수가 바뀔 때만 다시 계산합니다.
  const filtering = Object.entries(filter).some(([key, value]) => value !== noFilter[key as keyof Filter]);
  const filterCard = React.useMemo(
    () => (filtering ? (task: Task) => matches(task, filter, today) : undefined),
    [filter, filtering, today],
  );
  const shown = filterCard ? tasks.filter(filterCard).length : tasks.length;

  const finishBulk = (result: KanbanBoardBulkResult<Task>, done: string) => {
    const refused = refusalText(result);
    if (result.changes.length) {
      applyChanges(result.cards, result.changes, `${result.changes.length}장을 ${done}`, refused);
      // 바꾸지 못한 카드는 선택한 채로 두어 이유를 확인하고 다시 고를 수 있게 합니다.
      setSelected(result.refused.map(({ card }) => card.id));
    } else setNotice(refused || "바꿀 카드가 없습니다.");
  };

  /* 상세 화면 */
  const [draft, setDraft] = React.useState<Task>();
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState("");
  const returnTo = React.useRef<{ cardIds: string[]; columnId: string } | null>(null);
  const openTask = (task: Task) => {
    returnTo.current = { cardIds: [task.id], columnId: task.columnId };
    setDraft(task);
    setError("");
    setOpen(true);
  };
  // 상태를 바꾸거나 삭제하면 열었던 버튼이 사라집니다. 옮긴 카드나 다음 카드로 포커스를 돌려줍니다.
  React.useEffect(() => {
    const target = returnTo.current;
    if (open || !target) return;
    returnTo.current = null;
    if (!target.cardIds.some((id) => actions.current?.focusCard(id))) actions.current?.focusColumn(target.columnId);
  }, [open]);

  const saveTask = () => {
    const before = tasks.find(({ id }) => id === draft?.id);
    if (!draft || !before) return;
    const title = draft.title.trim();
    if (!title) return;
    const edited = { ...draft, title, columnId: before.columnId };
    let next = tasks.map((task) => (task === before ? edited : task));
    if (draft.columnId !== before.columnId) {
      const result = moveKanbanBoardCards(next, { cardIds: [draft.id], toColumnId: draft.columnId }, { columns, validateMove: checkMove });
      if (result.refused.length) {
        setError(refusalText(result).replace(`‘${title}’: `, ""));
        return;
      }
      next = result.cards;
    }
    const index = tasks.filter(({ columnId }) => columnId === before.columnId).indexOf(before);
    apply({ tasks: next }, `‘${title}’ 카드를 수정했습니다.`, (current) => ({
      ...current,
      tasks: moveKanbanBoardCard(current.tasks, { cardId: before.id, toColumnId: before.columnId, toIndex: index })
        .map((task) => (task.id === before.id ? before : task)),
    }));
    returnTo.current = { cardIds: [draft.id], columnId: draft.columnId };
    setOpen(false);
  };

  const deleteTask = () => {
    const task = tasks.find(({ id }) => id === draft?.id);
    if (!task) return;
    const siblings = tasks.filter(({ columnId }) => columnId === task.columnId);
    const index = siblings.indexOf(task);
    apply({ tasks: tasks.filter((other) => other !== task) }, `‘${task.title}’ 카드를 삭제했습니다.`, (current) => ({
      ...current,
      tasks: moveKanbanBoardCard([...current.tasks, task], { cardId: task.id, toColumnId: task.columnId, toIndex: index }),
    }));
    setSelected((ids) => ids.filter((id) => id !== task.id));
    returnTo.current = {
      cardIds: [siblings[index + 1], siblings[index - 1]].flatMap((other) => (other ? [other.id] : [])),
      columnId: task.columnId,
    };
    setOpen(false);
  };
  const edit = (change: Partial<Task>) => setDraft((task) => task && { ...task, ...change });
  const locked = !!draft?.disabled;

  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <FilterBar
        label="업무 조회 조건"
        actions={
          <Button variant="outline" color="secondary" disabled={!filtering} onClick={() => setFilter(noFilter)}>
            조건 지우기
          </Button>
        }
      >
        <TextField label="검색" type="search" placeholder="제목이나 라벨" value={filter.text}
          onChange={(event) => setFilter({ ...filter, text: event.target.value })} />
        <Select label="담당자" value={filter.assignee} onValueChange={(assignee) => setFilter({ ...filter, assignee })}
          options={[{ value: all, label: "전체" }, ...assignees.map(({ id, name }) => ({ value: id, label: name })), { value: "none", label: "담당자 없음" }]} />
        <Select label="상태" value={filter.status} onValueChange={(status) => setFilter({ ...filter, status })}
          options={[{ value: all, label: "전체" }, ...columns.map(({ id, title }) => ({ value: id, label: title }))]} />
        <Select label="마감" value={filter.due} onValueChange={(due) => setFilter({ ...filter, due })}
          options={[{ value: all, label: "전체" }, { value: "overdue", label: "기한 지남" }, { value: "today", label: "오늘 마감" }, { value: "soon", label: "3일 안에 마감" }]} />
        <Select label="우선순위" value={filter.priority} onValueChange={(priority) => setFilter({ ...filter, priority })}
          options={[{ value: all, label: "전체" }, ...priorities]} />
        <Select label="정렬" value={sort} onValueChange={setSort} options={choices(sorts)} />
        <Select label="가로 묶기" value={group} onValueChange={setGroup} options={choices(groups)} />
      </FilterBar>

      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
        <Button size="sm" variant="outline" color="secondary" aria-pressed={selecting}
          onClick={() => {
            setSelecting(!selecting);
            setSelected([]);
          }}>
          여러 장 선택
        </Button>
        {selecting && (
          <>
            <Text role="status">{selected.length}장 선택</Text>
            <DropdownMenu label="선택한 카드 옮기기"
              trigger={<Button size="sm" variant="outline" color="secondary" disabled={!selected.length}><ArrowRightIcon />상태 바꾸기</Button>}
              onSelect={(toColumnId) =>
                finishBulk(
                  moveKanbanBoardCards(tasks, { cardIds: selected, toColumnId }, { columns, validateMove: checkMove }),
                  `‘${titleOf(toColumnId)}’ 열로 옮겼습니다.`,
                )}>
              {columns.map(({ id, title }) => <DropdownMenuItem key={id} value={id}>{title}</DropdownMenuItem>)}
            </DropdownMenu>
            <DropdownMenu label="선택한 카드의 담당자 바꾸기"
              trigger={<Button size="sm" variant="outline" color="secondary" disabled={!selected.length}><UserIcon />담당자 바꾸기</Button>}
              onSelect={(id) => {
                const assigneeId = id === "none" ? null : id;
                finishBulk(assignKanbanBoardCards(tasks, { cardIds: selected, assigneeId }), `${nameOf(assigneeId)}(으)로 바꿨습니다.`);
              }}>
              {assignees.map(({ id, name }) => <DropdownMenuItem key={id} value={id}>{name}</DropdownMenuItem>)}
              <DropdownMenuItem value="none">담당자 없음</DropdownMenuItem>
            </DropdownMenu>
          </>
        )}
        <Button size="sm" variant="ghost" color="secondary" aria-disabled={!history.length || undefined} onClick={undoLast}>
          <UndoIcon />실행 취소
        </Button>
        <Text role="status">{notice}{filtering && ` 조건에 맞는 카드 ${shown}장.`}</Text>
      </Box>

      <KanbanBoard
        actionsRef={actions}
        label="업무 보드"
        columns={columns}
        onColumnsChange={(next, change) => {
          const label = {
            add: `‘${change.column.title}’ 열을 추가했습니다.`,
            rename: `‘${change.column.title}’ 열의 이름을 바꿨습니다.`,
            move: `‘${change.column.title}’ 열의 순서를 바꿨습니다.`,
            remove: `‘${change.column.title}’ 열을 삭제했습니다.`,
          }[change.type];
          apply({ columns: next }, label, (current) => ({ ...current, columns }));
        }}
        collapsible
        cards={tasks}
        onCardsChange={(next, change) =>
          applyChanges(next, [change], change.type === "assignee"
            ? `‘${change.card.title}’의 담당자를 ${nameOf(change.toAssigneeId)}(으)로 바꿨습니다.`
            : `‘${change.card.title}’ 카드를 옮겼습니다.`)}
        onCardAdd={({ title, columnId, laneId }) => {
          const base: Task = {
            id: `T-${nextId.current++}`, columnId, title, assigneeId: null, priority: "medium",
            projectId: projects[0].value, labels: [], due: null, createdAt: today, checklist: [], description: "",
          };
          const task = (laneId && groups[group].lanes?.setLaneId?.(base, laneId)) || base;
          apply({ tasks: [...tasks, task] }, `‘${title}’ 카드를 추가했습니다.`,
            (current) => ({ ...current, tasks: current.tasks.filter(({ id }) => id !== task.id) }),
            filterCard && !filterCard(task) ? "현재 조건에 맞지 않아 보이지 않습니다." : "");
        }}
        onCardOpen={openTask}
        assignees={assignees}
        validateMove={checkMove}
        filterCard={filterCard}
        compareCards={sorts[sort].compare}
        swimlanes={groups[group].lanes}
        selectable={selecting}
        selectedCardIds={selected}
        onSelectedCardIdsChange={setSelected}
        renderCard={(task) => (task.priority !== "medium" || task.labels.length ? <TaskLabels task={task} /> : null)}
        renderCardFooter={(task) => (task.due || task.checklist.length ? <TaskFacts task={task} today={today} /> : null)}
      />

      <Drawer open={open} onOpenChange={setOpen} closeOnBackdrop={false}>
        <DrawerTitle>{locked ? "업무 상세" : "업무 수정"}</DrawerTitle>
        <DrawerContent>
          {draft && (
            <Box display="grid" gap="var(--ids-space-04)">
              {locked && <Text>승인을 마친 업무라 수정할 수 없습니다.</Text>}
              <TextField label="제목" required readOnly={locked} value={draft.title}
                error={draft.title.trim() ? undefined : "제목을 입력하세요."}
                onChange={(event) => edit({ title: event.target.value })} />
              <Select label="상태" readOnly={locked} value={draft.columnId} error={error}
                onValueChange={(columnId) => {
                  edit({ columnId });
                  setError("");
                }}
                options={columns.map(({ id, title }) => ({ value: id, label: title }))} />
              <Select label="담당자" readOnly={locked} value={draft.assigneeId ?? ""} emptyOptionLabel="담당자 없음"
                onValueChange={(id) => edit({ assigneeId: id || null })}
                options={assignees.map(({ id, name }) => ({ value: id, label: name }))} />
              <Select label="우선순위" readOnly={locked} value={draft.priority} options={priorities}
                onValueChange={(priority) => edit({ priority: priority as Priority })} />
              <DatePicker label="마감일" readOnly={locked} value={draft.due} onValueChange={(due) => edit({ due })} />
              {draft.checklist.length > 0 && (
                <Box role="group" aria-label="체크리스트" display="grid" gap="var(--ids-space-01)">
                  <Text weight="medium">체크리스트</Text>
                  {draft.checklist.map((item, index) => (
                    <Checkbox key={item.text} label={item.text} checked={item.done} disabled={locked}
                      onChange={(event) => edit({
                        checklist: draft.checklist.map((other, at) => (at === index ? { ...other, done: event.target.checked } : other)),
                      })} />
                  ))}
                </Box>
              )}
              <TextArea label="설명" readOnly={locked} rows={3} value={draft.description}
                onChange={(event) => edit({ description: event.target.value })} />
            </Box>
          )}
        </DrawerContent>
        <DrawerActions>
          {!locked && (
            <Button variant="ghost" color="danger" style={{ marginInlineEnd: "auto" }} onClick={deleteTask}>
              <TrashIcon />삭제
            </Button>
          )}
          <Button variant="outline" color="secondary" onClick={() => setOpen(false)}>{locked ? "닫기" : "취소"}</Button>
          {!locked && <Button onClick={saveTask}>저장</Button>}
        </DrawerActions>
      </Drawer>
    </Box>
  );
}
