import * as React from "react";
import { Alert, Box, Button, FilterBar, Grid, MultiSelect, Select, TextField, type FilterBarFilter } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { PropsPlayground, type PlaygroundControl } from "../../../components/PropsPlayground";

export type FilterBarPlaygroundValues = {
  /** submit applies the fields with 검색; live applies them while they change. */
  apply: "submit" | "live";
  result: "success" | "error";
  /** auto puts the fields into the bar; grid arranges them with Grid containers of the app. */
  layout: "auto" | "grid";
  actionLayout: "auto" | "bottom" | "stretch";
  /** Passes the status field as details, which open and close. */
  details: boolean;
  /** Passes filters, which shows the applied conditions. */
  filters: boolean;
  /** Gives the statuses one group, which shows their name once. */
  group: boolean;
  /** Passes onFiltersClear. */
  clear: boolean;
  /** Adds a condition with removable: false. */
  fixed: boolean;
};

export const filterBarPlaygroundDefaults: FilterBarPlaygroundValues = {
  apply: "submit",
  result: "success",
  layout: "auto",
  actionLayout: "auto",
  details: false,
  filters: true,
  group: false,
  clear: false,
  fixed: false,
};

export const filterBarPlaygroundControls: readonly PlaygroundControl<FilterBarPlaygroundValues>[] = [
  { name: "apply", label: "적용 시점", options: [{ value: "submit", label: "검색 버튼" }, { value: "live", label: "입력 즉시" }] },
  {
    name: "result",
    label: "검색 결과",
    options: [{ value: "success", label: "성공" }, { value: "error", label: "실패" }],
    belongsTo: { name: "apply", values: ["submit"] },
  },
  { name: "layout", label: "필드 배치", options: [{ value: "auto", label: "자동 배치" }, { value: "grid", label: "Grid 직접 구성" }] },
  { name: "actionLayout", options: [{ value: "auto", label: "auto" }, { value: "bottom", label: "bottom" }, { value: "stretch", label: "stretch" }] },
  { name: "details", label: "상태를 상세 조건으로" },
  { name: "filters", label: "적용한 조건 표시" },
  { name: "group", label: "같은 항목 묶기", belongsTo: { name: "filters", values: ["true"] } },
  { name: "clear", label: "전체 해제 버튼", belongsTo: { name: "filters", values: ["true"] } },
  { name: "fixed", label: "해제할 수 없는 조건", belongsTo: { name: "filters", values: ["true"] } },
];

// The copied code writes the same data.
const teams = [
  { value: "all", label: "전체 팀" },
  { value: "design", label: "디자인팀" },
  { value: "platform", label: "플랫폼팀" },
];
const states = [
  { value: "active", label: "진행 중" },
  { value: "review", label: "검토 중" },
  { value: "done", label: "완료" },
];
const projects = [
  { name: "디자인 시스템 개편", team: "design", state: "done" },
  { name: "브랜드 가이드 정비", team: "design", state: "active" },
  { name: "파트너 포털 구축", team: "platform", state: "active" },
  { name: "결제 시스템 이전", team: "platform", state: "review" },
];
type Criteria = { keyword: string; team: string; states: string[] };
const everything: Criteria = { keyword: "", team: "all", states: [] };
const initial: Criteria = { keyword: "", team: "platform", states: ["active", "review"] };

function FilterBarState({ values }: { values: FilterBarPlaygroundValues }) {
  const live = values.apply === "live", fails = values.result === "error";
  const [draft, setDraft] = React.useState(initial);
  const [searched, setSearched] = React.useState(initial);
  const [status, setStatus] = React.useState<"idle" | "loading" | "error">("idle");
  const search = (next: Criteria) => {
    setStatus("loading");
    window.setTimeout(() => {
      if (!fails) setSearched(next);
      setStatus(fails ? "error" : "idle");
    }, 600);
  };
  const applied = live ? draft : searched;
  const change = (next: Partial<Criteria>) => {
    setDraft({ ...draft, ...next });
    if (!live) search({ ...applied, ...next });
  };
  const filters: FilterBarFilter[] = [
    ...(values.fixed ? [{ id: "scope", label: "조회 범위", value: "내 프로젝트", removable: false }] : []),
    ...(applied.keyword ? [{ id: "keyword", label: "프로젝트명", value: applied.keyword }] : []),
    ...(applied.team !== "all" ? [{ id: "team", label: "담당 팀", value: teams.find((team) => team.value === applied.team)!.label }] : []),
    ...states.filter((state) => applied.states.includes(state.value))
      .map(({ value, label }) => ({ id: value, label: "상태", value: label, ...(values.group && { group: "state" }) })),
  ];
  const remove = ({ id }: FilterBarFilter) => {
    if (id === "keyword") change({ keyword: "" });
    else if (id === "team") change({ team: "all" });
    else change({ states: applied.states.filter((state) => state !== id) });
  };
  const found = projects.filter((project) =>
    project.name.includes(applied.keyword) &&
    (applied.team === "all" || project.team === applied.team) &&
    (!applied.states.length || applied.states.includes(project.state)));
  const reset = <Button variant="outline" color="secondary" onClick={() => change(everything)}>초기화</Button>;
  const keywordField = <TextField label="프로젝트명" type="search" value={draft.keyword} onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} />;
  const teamField = <Select label="담당 팀" options={teams} value={draft.team} onValueChange={(team) => setDraft({ ...draft, team })} />;
  const stateField = <MultiSelect label="상태" options={states} value={draft.states} onValueChange={(states) => setDraft({ ...draft, states })} />;
  const grid = values.layout === "grid";
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <FilterBar
        label="진행 프로젝트 검색"
        {...(!live && { onSubmit: () => search(draft) })}
        actions={live ? reset : <>{reset}<Button type="submit" loading={status === "loading"}>검색</Button></>}
        actionLayout={values.actionLayout}
        details={values.details && (grid ? <Grid container columns={12} gap="space-03"><Grid size={12}>{stateField}</Grid></Grid> : stateField)}
        {...(values.filters && {
          filters,
          filtersLabel: "적용한 조건",
          onFilterRemove: remove,
        })}
        {...(values.filters && values.clear && { onFiltersClear: () => change(everything) })}
      >
        {grid ? (
          <Grid container columns={12} gap="space-03">
            <Grid size={{ xs: 12, sm: 6 }}>{keywordField}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{teamField}</Grid>
            {!values.details && <Grid size={12}>{stateField}</Grid>}
          </Grid>
        ) : (
          <>
            {keywordField}
            {teamField}
            {!values.details && stateField}
          </>
        )}
      </FilterBar>
      {status === "error" && <Alert severity="danger">검색하지 못해 이전 결과를 표시합니다. 다시 검색해 주세요.</Alert>}
      <span role="status">{status === "loading" ? "검색하고 있습니다." : "결과 " + found.length + "건"}</span>
      <ul>
        {found.map((project) => <li key={project.name}>{project.name}</li>)}
      </ul>
    </Box>
  );
}

/** The preview. filterBarPlaygroundCode writes the same component for the same values. */
export function FilterBarPlaygroundExample({ values }: { values: FilterBarPlaygroundValues }) {
  // Another way of applying starts over; the other settings keep the conditions.
  return <FilterBarState key={`${values.apply}-${values.result}`} values={values} />;
}

const fieldLines = {
  keyword: '<TextField label="프로젝트명" type="search" value={draft.keyword} onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} />',
  team: '<Select label="담당 팀" options={teams} value={draft.team} onValueChange={(team) => setDraft({ ...draft, team })} />',
  state: '<MultiSelect label="상태" options={states} value={draft.states} onValueChange={(states) => setDraft({ ...draft, states })} />',
};
const indent = (lines: string[], spaces: number) => lines.map((line) => " ".repeat(spaces) + line);

/** The fields as they stand in the bar, or in one Grid container with the size of each. */
function arrange(fields: [name: keyof typeof fieldLines, size: string][], grid: boolean) {
  if (!grid) return fields.map(([name]) => fieldLines[name]);
  return [
    '<Grid container columns={12} gap="space-03">',
    ...fields.flatMap(([name, size]) => [`  <Grid size={${size}}>`, `    ${fieldLines[name]}`, "  </Grid>"]),
    "</Grid>",
  ];
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function filterBarPlaygroundCode(values: FilterBarPlaygroundValues) {
  const live = values.apply === "live", fails = values.result === "error", { filters, details } = values;
  const applied = live ? "draft" : "applied", grid = values.layout === "grid";
  const half = "{ xs: 12, sm: 6 }";
  return [
    "import { useState } from 'react';",
    `import { ${fails ? "Alert, " : ""}Box, Button, FilterBar, ${grid ? "Grid, " : ""}MultiSelect, Select, TextField${filters ? ", type FilterBarFilter" : ""} } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "const teams = [",
    ...teams.map(({ value, label }) => `  { value: '${value}', label: '${label}' },`),
    "];",
    "const states = [",
    ...states.map(({ value, label }) => `  { value: '${value}', label: '${label}' },`),
    "];",
    "const projects = [",
    ...projects.map(({ name, team, state }) => `  { name: '${name}', team: '${team}', state: '${state}' },`),
    "];",
    "",
    "type Criteria = { keyword: string; team: string; states: string[] };",
    `const everything: Criteria = { keyword: '${everything.keyword}', team: '${everything.team}', states: [] };`,
    "",
    "export function FilterBarExample() {",
    ...(live
      ? [
          "  // 필드 값을 그대로 조건으로 사용합니다.",
          `  const [draft, setDraft] = useState<Criteria>({ keyword: '${initial.keyword}', team: '${initial.team}', states: [${initial.states.map((state) => `'${state}'`).join(", ")}] });`,
          "  const change = (next: Partial<Criteria>) => setDraft({ ...draft, ...next });",
        ]
      : [
          "  // draft는 입력 중인 값, applied는 마지막으로 검색에 성공한 조건입니다.",
          `  const [draft, setDraft] = useState<Criteria>({ keyword: '${initial.keyword}', team: '${initial.team}', states: [${initial.states.map((state) => `'${state}'`).join(", ")}] });`,
          `  const [applied${fails ? "" : ", setApplied"}] = useState(draft);`,
          `  const [status, setStatus] = useState<'idle' | 'loading'${fails ? " | 'error'" : ""}>('idle');`,
          ...(fails
            ? ["  // 서버 요청을 대신하며 항상 실패합니다. 성공한 조건만 applied에 저장하세요."]
            : ["  // 서버 요청을 대신합니다."]),
          `  const search = (${fails ? "_next" : "next"}: Criteria) => {`,
          "    setStatus('loading');",
          "    window.setTimeout(() => {",
          ...(fails ? ["      setStatus('error');"] : ["      setApplied(next);", "      setStatus('idle');"]),
          "    }, 600);",
          "  };",
          "  const change = (next: Partial<Criteria>) => {",
          "    setDraft({ ...draft, ...next });",
          "    search({ ...applied, ...next });",
          "  };",
        ]),
    ...(filters
      ? [
          "  const filters: FilterBarFilter[] = [",
          ...(values.fixed ? ["    { id: 'scope', label: '조회 범위', value: '내 프로젝트', removable: false },"] : []),
          `    ...(${applied}.keyword ? [{ id: 'keyword', label: '프로젝트명', value: ${applied}.keyword }] : []),`,
          `    ...(${applied}.team !== 'all' ? [{ id: 'team', label: '담당 팀', value: teams.find((team) => team.value === ${applied}.team)!.label }] : []),`,
          `    ...states.filter((state) => ${applied}.states.includes(state.value))`,
          `      .map(({ value, label }) => ({ id: value, label: '상태', value: label${values.group ? ", group: 'state'" : ""} })),`,
          "  ];",
          "  const remove = ({ id }: FilterBarFilter) => {",
          "    if (id === 'keyword') change({ keyword: '' });",
          "    else if (id === 'team') change({ team: 'all' });",
          `    else change({ states: ${applied}.states.filter((state) => state !== id) });`,
          "  };",
        ]
      : []),
    "  const found = projects.filter((project) =>",
    `    project.name.includes(${applied}.keyword) &&`,
    `    (${applied}.team === 'all' || project.team === ${applied}.team) &&`,
    `    (!${applied}.states.length || ${applied}.states.includes(project.state)));`,
    "",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>',
    "      <FilterBar",
    '        label="진행 프로젝트 검색"',
    ...(live
      ? ['        actions={<Button variant="outline" color="secondary" onClick={() => change(everything)}>초기화</Button>}']
      : [
          "        onSubmit={() => search(draft)}",
          "        actions={<>",
          '          <Button variant="outline" color="secondary" onClick={() => change(everything)}>초기화</Button>',
          "          <Button type=\"submit\" loading={status === 'loading'}>검색</Button>",
          "        </>}",
        ]),
    ...(values.actionLayout === "auto" ? [] : [`        actionLayout="${values.actionLayout}"`]),
    ...(details ? ["        details={", ...indent(arrange([["state", "12"]], grid), 10), "        }"] : []),
    ...(filters
      ? [
          "        filters={filters}",
          '        filtersLabel="적용한 조건"',
          "        onFilterRemove={remove}",
          ...(values.clear ? ["        onFiltersClear={() => change(everything)}"] : []),
        ]
      : []),
    "      >",
    ...indent(arrange([["keyword", half], ["team", half], ...(details ? [] : [["state", "12"] as ["state", string]])], grid), 8),
    "      </FilterBar>",
    ...(fails ? ["      {status === 'error' && <Alert severity=\"danger\">검색하지 못해 이전 결과를 표시합니다. 다시 검색해 주세요.</Alert>}"] : []),
    live
      ? "      <span role=\"status\">{'결과 ' + found.length + '건'}</span>"
      : "      <span role=\"status\">{status === 'loading' ? '검색하고 있습니다.' : '결과 ' + found.length + '건'}</span>",
    "      <ul>",
    "        {found.map((project) => <li key={project.name}>{project.name}</li>)}",
    "      </ul>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function FilterBarPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="filter-bar-playground"
      numbered={false}
      title="조합 편집기"
      description="조건을 검색 버튼으로 적용할지, 입력하는 즉시 적용할지 고릅니다. 검색 결과를 ‘실패’로 바꾸면 입력한 조건은 그대로 두고 이전 결과와 오류를 함께 표시합니다. 필드 배치, 버튼 배치와 상세 조건을 함께 바꿔 비교하세요. 적용한 조건의 X 버튼을 누르면 그 조건을 빼고 다시 검색합니다."
    >
      <PropsPlayground
        label="FilterBar"
        minPreviewWidth={224}
        controls={filterBarPlaygroundControls}
        defaults={filterBarPlaygroundDefaults}
        code={filterBarPlaygroundCode}
      >
        {(values) => <FilterBarPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
