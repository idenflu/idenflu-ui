import * as React from "react";
import {
  Button,
  FilterBar,
  MultiSelect,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TextField,
  type FilterBarFilter,
} from "@idenflu/idf-ui-react";
import { RotateIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import {
  defaultCriteria,
  filterProjects,
  optionLabel,
  sameCriteria,
  statusOptions,
  teamOptions,
  type ProjectCriteria,
} from "./sample-data";

const statusPrefix = "status:";

/** Conditions of the last successful query, as FilterBar summary items. */
export function appliedProjectFilters(criteria: ProjectCriteria): FilterBarFilter[] {
  return [
    ...(criteria.keyword
      ? [{ id: "keyword", label: "검색어", value: criteria.keyword }]
      : []),
    ...(criteria.team !== "all"
      ? [{ id: "team", label: "담당 팀", value: optionLabel(teamOptions, criteria.team) }]
      : []),
    ...statusOptions
      .filter((option) => criteria.statuses.includes(option.value))
      .map((option) => ({
        id: `${statusPrefix}${option.value}`,
        label: "상태",
        value: option.label,
      })),
  ];
}

export function SubmitFilterDemo() {
  const [keyword, setKeyword] = React.useState(defaultCriteria.keyword);
  const [team, setTeam] = React.useState(defaultCriteria.team);
  const [statuses, setStatuses] = React.useState<string[]>(defaultCriteria.statuses);
  const [applied, setApplied] = React.useState<ProjectCriteria>(defaultCriteria);
  // The conditions being queried; null when no query is running.
  const [pending, setPending] = React.useState<ProjectCriteria | null>(null);
  const [queries, setQueries] = React.useState(0);
  const timer = React.useRef<number | null>(null);
  React.useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    []
  );

  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setPending(null);
  };
  // A new query replaces the running one. The summary changes only when the query succeeds.
  const query = (next: ProjectCriteria) => {
    cancel();
    setPending(next);
    setQueries((count) => count + 1);
    timer.current = window.setTimeout(() => {
      cancel();
      setApplied(next);
    }, 600);
  };
  const fields = { keyword: keyword.trim(), team, statuses };
  const search = () => {
    if (!pending) query(fields);
  };
  // Removing a condition queries the other applied conditions, not the fields being edited.
  // It continues from the running query, so removals in a row add up.
  const remove = (filter: FilterBarFilter) => {
    const status = filter.id.startsWith(statusPrefix)
      ? filter.id.slice(statusPrefix.length)
      : null;
    const latest = pending ?? applied;
    const removes = (key: "keyword" | "team") =>
      filter.id === key && latest[key] === applied[key];
    const next = {
      keyword: removes("keyword") ? "" : latest.keyword,
      team: removes("team") ? "all" : latest.team,
      statuses: latest.statuses.filter((value) => value !== status),
    };
    if (!sameCriteria(next, latest)) query(next);
    if (filter.id === "keyword" && keyword.trim() === applied.keyword) setKeyword("");
    if (filter.id === "team" && team === applied.team) setTeam("all");
    if (status) setStatuses((current) => current.filter((value) => value !== status));
  };
  // The screen decides the defaults. Results that already use them are not queried again.
  const reset = () => {
    cancel();
    setKeyword(defaultCriteria.keyword);
    setTeam(defaultCriteria.team);
    setStatuses(defaultCriteria.statuses);
    if (!sameCriteria(applied, defaultCriteria)) query(defaultCriteria);
  };

  const rows = filterProjects(applied);
  // While a query runs, only fields changed after it started are unapplied.
  const edited = !sameCriteria(fields, pending ?? applied);
  return (
    <Section
      id="filter-bar-submit"
      title="조회한 조건 표시"
      description="조건을 편집한 뒤 Enter나 검색으로 적용합니다. 결과와 적용된 조건은 조회가 끝난 뒤에만 바뀝니다. 상태 필드에서 ×를 누르면 선택만 지우고, 적용된 조건의 ×를 누르면 해당 조건을 빼고 다시 조회합니다. ×를 잇달아 누르면 앞선 해제까지 모아 마지막 조건만 조회합니다. 편집한 값이 조회한 조건과 다르면 아직 적용되지 않았다고 안내합니다. 입력 즉시 결과가 바뀌는 화면에는 이 안내가 필요하지 않습니다."
    >
      <ExampleFrame language="tsx" label="조회한 조건을 표시하는 FilterBar 코드" code={submitFilterUsage}>
        <style>{".project-filter-status { --ids-text-muted: var(--ids-text); }"}</style>
        <FilterBar
          classNames={{ fields: "project-filter-fields", actions: "project-filter-actions" }}
          label="프로젝트 검색"
          onSubmit={search}
          filters={appliedProjectFilters(applied)}
          filtersLabel="적용된 조건"
          onFilterRemove={remove}
          actions={
            <>
              <Button variant="outline" color="secondary" onClick={reset}>
                <RotateIcon />
                초기화
              </Button>
              <Button type="submit" loading={pending !== null}>
                <SearchIcon />
                검색
              </Button>
            </>
          }
        >
          <TextField
            label="프로젝트명"
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="이름 또는 ID"
            autoComplete="off"
          />
          <Select label="담당 팀" value={team} onValueChange={setTeam} options={teamOptions} />
          <MultiSelect
            classNames={{ trigger: "project-filter-status" }}
            label="상태"
            value={statuses}
            onValueChange={setStatuses}
            options={statusOptions}
            placeholder="전체 상태"
            presentation="inline"
            clearable={statuses.length > 0}
          />
        </FilterBar>
        <p className="component-helper" role="status">
          {pending ? "조회 중… · " : ""}조회 {queries}회{pending ? "" : ` · 결과 ${rows.length}건`}
          {edited && " · 변경한 조건이 아직 적용되지 않았습니다."}
        </p>
        <ProjectResults rows={rows} label="조회한 프로젝트" />
      </ExampleFrame>
    </Section>
  );
}

export function ProjectResults({
  rows,
  label,
}: {
  rows: ReturnType<typeof filterProjects>;
  label: string;
}) {
  return (
    <TableContainer label={label}>
      <Table size="sm">
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
            <TableHeaderCell scope="col">담당 팀</TableHeaderCell>
            <TableHeaderCell scope="col">상태</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length ? (
            rows.map((project) => (
              <TableRow key={project.id}>
                <TableHeaderCell scope="row">{project.name}</TableHeaderCell>
                <TableCell>{optionLabel(teamOptions, project.team)}</TableCell>
                <TableCell>{optionLabel(statusOptions, project.status)}</TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={3}>조건에 맞는 프로젝트가 없습니다.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export const submitFilterUsage = `import { useEffect, useRef, useState } from 'react';
import { Button, FilterBar, MultiSelect, Select, TextField,
         type FilterBarFilter } from '@idenflu/idf-ui-react';
import { RotateIcon, SearchIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

type Criteria = { keyword: string; team: string; statuses: string[] };
const defaults: Criteria = { keyword: '', team: 'all', statuses: [] };
const teams = [{ value: 'all', label: '전체 팀' }, { value: 'product', label: '프로덕트 디자인' },
               { value: 'platform', label: '플랫폼 개발' }];
const statuses = [{ value: 'active', label: '진행 중' }, { value: 'review', label: '검토 중' },
                  { value: 'done', label: '완료' }];
const label = (options: { value: string; label: string }[], value: string) =>
  options.find(option => option.value === value)?.label ?? value;
const same = (a: Criteria, b: Criteria) => a.keyword === b.keyword && a.team === b.team &&
  a.statuses.length === b.statuses.length && a.statuses.every(value => b.statuses.includes(value));

// fetchProjects updates the results. Pass the signal to fetch so that a replaced request never does.
export function ProjectSearch({ fetchProjects }: {
  fetchProjects: (criteria: Criteria, signal: AbortSignal) => Promise<void>;
}) {
  // Fields hold the conditions being edited; applied holds the last successful query.
  const [keyword, setKeyword] = useState(defaults.keyword);
  const [team, setTeam] = useState(defaults.team);
  const [selected, setSelected] = useState<string[]>(defaults.statuses);
  const [applied, setApplied] = useState<Criteria>(defaults);
  // The conditions being queried; null when no query is running.
  const [pending, setPending] = useState<Criteria | null>(null);
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  // A new query replaces the running one; the summary changes only when it succeeds.
  const query = (next: Criteria) => {
    request.current?.abort();
    const { signal } = request.current = new AbortController();
    setPending(next);
    setFailed(false);
    const finish = (succeeded: boolean) => {
      if (signal.aborted) return;
      if (succeeded) setApplied(next);
      setFailed(!succeeded);
      setPending(null);
    };
    fetchProjects(next, signal).then(() => finish(true), () => finish(false));
  };
  const fields: Criteria = { keyword: keyword.trim(), team, statuses: selected };
  // While a query runs, only fields changed after it started are unapplied.
  const edited = !same(fields, pending ?? applied);
  // Continues from the running query, so removals in a row add up.
  const remove = (filter: FilterBarFilter) => {
    const status = filter.id.startsWith('status:') ? filter.id.slice(7) : null;
    const latest = pending ?? applied;
    const removes = (key: 'keyword' | 'team') => filter.id === key && latest[key] === applied[key];
    const next = {
      keyword: removes('keyword') ? '' : latest.keyword,
      team: removes('team') ? 'all' : latest.team,
      statuses: latest.statuses.filter(value => value !== status),
    };
    if (!same(next, latest)) query(next);
    if (filter.id === 'keyword' && keyword.trim() === applied.keyword) setKeyword('');
    if (filter.id === 'team' && team === applied.team) setTeam('all');
    if (status) setSelected(current => current.filter(value => value !== status));
  };
  // Defaults come from the screen; results that already use them are not queried again.
  const reset = () => {
    request.current?.abort();
    setPending(null);
    setFailed(false);
    setKeyword(defaults.keyword);
    setTeam(defaults.team);
    setSelected(defaults.statuses);
    if (!same(applied, defaults)) query(defaults);
  };
  const filters: FilterBarFilter[] = [
    ...(applied.keyword ? [{ id: 'keyword', label: '검색어', value: applied.keyword }] : []),
    ...(applied.team !== 'all' ? [{ id: 'team', label: '담당 팀', value: label(teams, applied.team) }] : []),
    ...applied.statuses.map(value => ({ id: 'status:' + value, label: '상태', value: label(statuses, value) })),
  ];

  return (
    <>
      <style>{".project-filter-status { --ids-text-muted: var(--ids-text); }"}</style>
      <FilterBar label="프로젝트 검색"
                 classNames={{ fields: "project-filter-fields", actions: "project-filter-actions" }}
                 onSubmit={() => { if (!pending) query(fields); }}
                 filters={filters} filtersLabel="적용된 조건" onFilterRemove={remove}
                 actions={<>
                   <Button variant="outline" color="secondary" onClick={reset}><RotateIcon />초기화</Button>
                   <Button type="submit" loading={pending !== null}><SearchIcon />검색</Button>
                 </>}>
        <TextField label="프로젝트명" type="search" value={keyword}
                   onChange={event => setKeyword(event.target.value)} />
        <Select label="담당 팀" value={team} onValueChange={setTeam} options={teams} />
        <MultiSelect classNames={{ trigger: "project-filter-status" }} label="상태" value={selected} onValueChange={setSelected}
                     options={statuses} placeholder="전체 상태"
                     presentation="inline" clearable={selected.length > 0} />
      </FilterBar>
      <p role="status">
        {pending ? '조회 중… ' : failed ? '조회하지 못했습니다. 마지막 결과를 유지합니다. ' : ''}
        {edited && '변경한 조건이 아직 적용되지 않았습니다.'}
      </p>
    </>
  );
}`;
