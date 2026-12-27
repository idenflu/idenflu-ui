import * as React from "react";
import {
  Box,
  KanbanBoard,
  type KanbanBoardAssignee,
  type KanbanBoardCard,
  type KanbanBoardColumn,
  type KanbanBoardSwimlanes,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { PropsPlayground, type PlaygroundControl } from "../../../components/PropsPlayground";

export type KanbanBoardPlaygroundValues = {
  /** Set on the column in progress; the board itself has no such prop. */
  limit: "none" | "3" | "2";
  colors: boolean;
  assignees: boolean;
  onCardAdd: boolean;
  onColumnsChange: boolean;
  collapsible: boolean;
  selectable: boolean;
  compareCards: boolean;
  swimlanes: boolean;
  virtualized: boolean;
  columnNavigation: boolean;
  readOnly: boolean;
};

// Everything is off unless the app asks for it, except the buttons for overflowing columns.
export const kanbanBoardPlaygroundDefaults: KanbanBoardPlaygroundValues = {
  limit: "none",
  colors: false,
  assignees: false,
  onCardAdd: false,
  onColumnsChange: false,
  collapsible: false,
  selectable: false,
  compareCards: false,
  swimlanes: false,
  virtualized: false,
  columnNavigation: true,
  readOnly: false,
};

export const kanbanBoardPlaygroundControls: readonly PlaygroundControl<KanbanBoardPlaygroundValues>[] = [
  {
    name: "limit",
    label: "‘진행 중’ 최대 수",
    options: [
      { value: "none", label: "없음" },
      { value: "3", label: "3장" },
      { value: "2", label: "2장" },
    ],
  },
  { name: "colors", label: "열 상태 색" },
  { name: "assignees", label: "담당자" },
  { name: "onCardAdd", label: "카드 추가" },
  { name: "onColumnsChange", label: "열 편집" },
  { name: "collapsible", label: "열 접기" },
  { name: "selectable", label: "카드 선택" },
  { name: "compareCards", label: "제목순 정렬" },
  { name: "swimlanes", label: "담당 팀별 묶기" },
  { name: "virtualized" },
  { name: "columnNavigation", label: "열 바로가기" },
  { name: "readOnly" },
];

interface Task extends KanbanBoardCard {
  team: string;
}

// The copied code writes the same cards, columns and people.
const cards: Task[] = [
  { id: "T-1", title: "입고 수량 확인", columnId: "todo", team: "입고", assigneeId: "kim" },
  { id: "T-2", title: "파손 상품 사진 등록", columnId: "todo", team: "입고" },
  { id: "T-3", title: "송장 재출력", columnId: "todo", team: "출고" },
  { id: "T-4", title: "반품 검수", columnId: "doing", team: "입고", assigneeId: "park" },
  { id: "T-5", title: "포장 자재 보충", columnId: "doing", team: "출고", assigneeId: "kim" },
  { id: "T-6", title: "야간 출고 마감", columnId: "done", team: "출고", assigneeId: "park" },
];
const people: KanbanBoardAssignee[] = [
  { id: "kim", name: "김서연" },
  { id: "park", name: "박준호" },
];
const states = [
  { id: "todo", title: "할 일", color: "neutral" },
  { id: "doing", title: "진행 중", color: "info" },
  { id: "done", title: "완료", color: "success" },
] satisfies KanbanBoardColumn[];
const teams = ["입고", "출고"];

const columnsOf = ({ colors, limit }: KanbanBoardPlaygroundValues): KanbanBoardColumn[] =>
  states.map(({ id, title, color }) => ({
    id,
    title,
    ...(colors && { color }),
    ...(id === "doing" && limit !== "none" && { limit: Number(limit) }),
  }));

const byTitle = (a: Task, b: Task) => a.title.localeCompare(b.title, "ko");
const byTeam: KanbanBoardSwimlanes<Task> = {
  lanes: teams.map((team) => ({ id: team, title: team })),
  getLaneId: (card) => card.team,
  setLaneId: (card, team) => ({ ...card, team }),
};

/** The preview. kanbanBoardPlaygroundCode writes the same component for the same values. */
export function KanbanBoardPlaygroundExample({ values }: { values: KanbanBoardPlaygroundValues }) {
  const initialColumns = columnsOf(values);
  const [tasks, setTasks] = React.useState(cards);
  const [columns, setColumns] = React.useState(initialColumns);
  return (
    <Box width="100%" minWidth={0}>
      <KanbanBoard
        label="작업 보드"
        columns={columns}
        cards={tasks}
        onCardsChange={setTasks}
        assignees={values.assignees ? people : undefined}
        onCardAdd={
          values.onCardAdd
            ? ({ title, columnId, laneId }) =>
                setTasks((current) => [
                  ...current,
                  { id: `T-${current.length + 1}`, title, columnId, team: laneId ?? "입고" },
                ])
            : undefined
        }
        onColumnsChange={values.onColumnsChange ? setColumns : undefined}
        collapsible={values.collapsible}
        selectable={values.selectable}
        compareCards={values.compareCards ? byTitle : undefined}
        swimlanes={values.swimlanes ? byTeam : undefined}
        virtualized={values.virtualized}
        columnNavigation={values.columnNavigation}
        readOnly={values.readOnly}
      />
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function kanbanBoardPlaygroundCode(values: KanbanBoardPlaygroundValues) {
  const editable = values.onColumnsChange;
  const column = ({ id, title, color, limit }: KanbanBoardColumn) =>
    `  { id: '${id}', title: '${title}'${color ? `, color: '${color}'` : ""}${limit ? `, limit: ${limit}` : ""} },`;
  const card = ({ id, title, columnId, team, assigneeId }: Task) =>
    `  { id: '${id}', title: '${title}', columnId: '${columnId}', team: '${team}'${assigneeId ? `, assigneeId: '${assigneeId}'` : ""} },`;
  const types = [
    ...(values.assignees ? ["type KanbanBoardAssignee"] : []),
    "type KanbanBoardCard",
    "type KanbanBoardColumn",
    ...(values.swimlanes ? ["type KanbanBoardSwimlanes"] : []),
  ];
  return [
    "import { useState } from 'react';",
    `import { Box, KanbanBoard, ${types.join(", ")} } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "interface Task extends KanbanBoardCard {",
    "  team: string;",
    "}",
    "",
    `const ${editable ? "initialColumns" : "columns"}: KanbanBoardColumn[] = [`,
    ...columnsOf(values).map(column),
    "];",
    "",
    "const initialTasks: Task[] = [",
    ...cards.map(card),
    "];",
    "",
    ...(values.assignees
      ? [
          "const people: KanbanBoardAssignee[] = [",
          ...people.map(({ id, name }) => `  { id: '${id}', name: '${name}' },`),
          "];",
          "",
        ]
      : []),
    ...(values.compareCards
      ? ["const byTitle = (a: Task, b: Task) => a.title.localeCompare(b.title, 'ko');", ""]
      : []),
    ...(values.swimlanes
      ? [
          "const byTeam: KanbanBoardSwimlanes<Task> = {",
          `  lanes: [${teams.map((team) => `{ id: '${team}', title: '${team}' }`).join(", ")}],`,
          "  getLaneId: (card) => card.team,",
          "  setLaneId: (card, team) => ({ ...card, team }),",
          "};",
          "",
        ]
      : []),
    "export function KanbanBoardExample() {",
    "  const [tasks, setTasks] = useState(initialTasks);",
    ...(editable ? ["  const [columns, setColumns] = useState(initialColumns);"] : []),
    "  return (",
    '    <Box width="100%" minWidth={0}>',
    "      <KanbanBoard",
    '        label="작업 보드"',
    "        columns={columns}",
    "        cards={tasks}",
    "        onCardsChange={setTasks}",
    ...(values.assignees ? ["        assignees={people}"] : []),
    ...(values.onCardAdd
      ? [
          `        onCardAdd={({ title, columnId${values.swimlanes ? ", laneId" : ""} }) =>`,
          "          setTasks((current) => [",
          "            ...current,",
          `            { id: \`T-\${current.length + 1}\`, title, columnId, team: ${values.swimlanes ? "laneId ?? '입고'" : "'입고'"} },`,
          "          ])}",
        ]
      : []),
    ...(editable ? ["        onColumnsChange={setColumns}"] : []),
    ...(values.collapsible ? ["        collapsible"] : []),
    ...(values.selectable ? ["        selectable"] : []),
    ...(values.compareCards ? ["        compareCards={byTitle}"] : []),
    ...(values.swimlanes ? ["        swimlanes={byTeam}"] : []),
    ...(values.virtualized ? ["        virtualized"] : []),
    ...(values.columnNavigation ? [] : ["        columnNavigation={false}"]),
    ...(values.readOnly ? ["        readOnly"] : []),
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function KanbanBoardPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="kanban-board-playground"
      numbered={false}
      title="조합 편집기"
      description="필요한 기능만 켜서 보드의 모양과 코드를 확인합니다. ‘진행 중’의 최대 수를 2장으로 바꾸면 가득 찬 열이 어떻게 보이는지, 열 편집을 켜면 열의 메뉴와 ‘열 추가’를 볼 수 있습니다."
    >
      <PropsPlayground
        label="KanbanBoard"
        minPreviewWidth={280}
        controls={kanbanBoardPlaygroundControls}
        defaults={kanbanBoardPlaygroundDefaults}
        code={kanbanBoardPlaygroundCode}
      >
        {(values) => (
          // The columns are state of the preview, so new columns start it again.
          <KanbanBoardPlaygroundExample key={`${values.limit} ${values.colors}`} values={values} />
        )}
      </PropsPlayground>
    </Section>
  );
}
