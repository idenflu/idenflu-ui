import * as React from "react";
import { Alert, Box, Button, FilterBar, Select, TextField, type FilterBarFilter } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { PropsPlayground, type PlaygroundControl } from "../../../components/PropsPlayground";

export type FilterBarPlaygroundValues = {
  /** submit applies the fields with 검색; live applies them while they change. */
  apply: "submit" | "live";
  result: "success" | "error";
  /** Passes filters, which shows the applied conditions. */
  filters: boolean;
  /** Passes onFiltersClear. */
  clear: boolean;
  /** Adds a condition with removable: false. */
  fixed: boolean;
};

export const filterBarPlaygroundDefaults: FilterBarPlaygroundValues = {
  apply: "submit",
  result: "success",
  filters: true,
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
  { name: "filters", label: "적용한 조건 표시" },
  { name: "clear", label: "전체 해제 버튼", belongsTo: { name: "filters", values: ["true"] } },
  { name: "fixed", label: "해제할 수 없는 조건", belongsTo: { name: "filters", values: ["true"] } },
];

// The copied code writes the same data.
const teams = [
  { value: "all", label: "전체 팀" },
  { value: "design", label: "디자인팀" },
  { value: "platform", label: "플랫폼팀" },
];
const projects = [
  { name: "디자인 시스템 개편", team: "design" },
  { name: "브랜드 가이드 정비", team: "design" },
  { name: "파트너 포털 구축", team: "platform" },
  { name: "결제 시스템 이전", team: "platform" },
];
type Criteria = { keyword: string; team: string };
const everything: Criteria = { keyword: "", team: "all" };
const initial: Criteria = { keyword: "", team: "platform" };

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
  ];
  const found = projects.filter((project) => project.name.includes(applied.keyword) && (applied.team === "all" || project.team === applied.team));
  const reset = <Button variant="outline" onClick={() => change(everything)}>초기화</Button>;
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <FilterBar
        label="진행 프로젝트 검색"
        {...(!live && { onSubmit: () => search(draft) })}
        actions={live ? reset : <>{reset}<Button type="submit" loading={status === "loading"}>검색</Button></>}
        {...(values.filters && {
          filters,
          filtersLabel: "적용한 조건",
          onFilterRemove: (filter: FilterBarFilter) => change(filter.id === "team" ? { team: "all" } : { keyword: "" }),
        })}
        {...(values.filters && values.clear && { onFiltersClear: () => change(everything) })}
      >
        <TextField label="프로젝트명" type="search" value={draft.keyword} onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} />
        <Select label="담당 팀" options={teams} value={draft.team} onValueChange={(team) => setDraft({ ...draft, team })} />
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

// Lines are kept apart so the generator is not read as one copied module of this page.
export function filterBarPlaygroundCode(values: FilterBarPlaygroundValues) {
  const live = values.apply === "live", fails = values.result === "error", { filters } = values;
  const applied = live ? "draft" : "applied";
  return [
    "import { useState } from 'react';",
    `import { ${fails ? "Alert, " : ""}Box, Button, FilterBar, Select, TextField${filters ? ", type FilterBarFilter" : ""} } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "const teams = [",
    ...teams.map(({ value, label }) => `  { value: '${value}', label: '${label}' },`),
    "];",
    "const projects = [",
    ...projects.map(({ name, team }) => `  { name: '${name}', team: '${team}' },`),
    "];",
    "",
    "type Criteria = { keyword: string; team: string };",
    `const everything: Criteria = { keyword: '${everything.keyword}', team: '${everything.team}' };`,
    "",
    "export function FilterBarExample() {",
    ...(live
      ? [
          "  // 필드 값을 그대로 조건으로 사용합니다.",
          `  const [draft, setDraft] = useState<Criteria>({ keyword: '${initial.keyword}', team: '${initial.team}' });`,
          "  const change = (next: Partial<Criteria>) => setDraft({ ...draft, ...next });",
        ]
      : [
          "  // draft는 입력 중인 값, applied는 마지막으로 검색에 성공한 조건입니다.",
          `  const [draft, setDraft] = useState<Criteria>({ keyword: '${initial.keyword}', team: '${initial.team}' });`,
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
          "  ];",
        ]
      : []),
    `  const found = projects.filter((project) => project.name.includes(${applied}.keyword) && (${applied}.team === 'all' || project.team === ${applied}.team));`,
    "",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>',
    "      <FilterBar",
    '        label="진행 프로젝트 검색"',
    ...(live
      ? ['        actions={<Button variant="outline" onClick={() => change(everything)}>초기화</Button>}']
      : [
          "        onSubmit={() => search(draft)}",
          "        actions={<>",
          '          <Button variant="outline" onClick={() => change(everything)}>초기화</Button>',
          "          <Button type=\"submit\" loading={status === 'loading'}>검색</Button>",
          "        </>}",
        ]),
    ...(filters
      ? [
          "        filters={filters}",
          '        filtersLabel="적용한 조건"',
          "        onFilterRemove={(filter) => change(filter.id === 'team' ? { team: 'all' } : { keyword: '' })}",
          ...(values.clear ? ["        onFiltersClear={() => change(everything)}"] : []),
        ]
      : []),
    "      >",
    '        <TextField label="프로젝트명" type="search" value={draft.keyword} onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} />',
    '        <Select label="담당 팀" options={teams} value={draft.team} onValueChange={(team) => setDraft({ ...draft, team })} />',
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
      description="조건을 검색 버튼으로 적용할지, 입력하는 즉시 적용할지 고릅니다. 검색 결과를 ‘실패’로 바꾸면 입력한 조건은 그대로 두고 이전 결과와 오류를 함께 표시합니다. 적용한 조건의 X 버튼을 누르면 그 조건을 빼고 다시 검색합니다."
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
