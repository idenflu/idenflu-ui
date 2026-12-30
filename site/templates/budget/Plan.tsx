import * as React from "react";
import {
  Button, Drawer, DrawerContent, DrawerTitle, Heading, IconButton, Segmented, Select, TreeGrid, useToast, type TreeGridColumn,
} from "@idenflu/idf-ui-react";
import { ArrowUpIcon, XIcon } from "@idenflu/idf-ui-react/icons";
import { manwon, won } from "../shared/format";
import { useFocusFallback, useMedia } from "../shared/hooks";
import { AllocateDrawer } from "./AllocateDrawer";
import type { BudgetApi } from "./api";
import { ExpenseDialog } from "./ExpenseDialog";
import { UnitDetail } from "./UnitDetail";
import { childrenOf, filterRows, leftText, nearRate, parentsOf, rateText, rowOf, teamsOf, unitOf, type Budget, type Filter, type Row } from "./rules";

export type PlanState = { filter: Filter; expanded: string[]; selected: string };
export const initialPlan: PlanState = { filter: "all", expanded: ["all", "product", "marketing", "support"], selected: "all" };

function RateValue({ row }: { row: Row }) {
  if (row.rate === null || row.rate < nearRate) return <>{rateText(row)}</>;
  const label = `집행률 ${nearRate}% 이상`;
  return (
    <strong className="bud-near">
      <span role="img" aria-label={label} title={label}><ArrowUpIcon size={14} /></span>
      {rateText(row)}
    </strong>
  );
}

function Rate({ row }: { row: Row }) {
  return (
    <span className="bud-rate">
      <span><RateValue row={row} /></span>
      <span className="bud-meter" aria-hidden="true"><span style={{ width: `${Math.min(100, row.rate ?? 0)}%` }} /></span>
    </span>
  );
}

export function Plan({ api, budget, state, onStateChange, onChange }: {
  api: BudgetApi; budget: Budget; state: PlanState; onStateChange: React.Dispatch<React.SetStateAction<PlanState>>; onChange: (budget: Budget) => void;
}) {
  const toast = useToast();
  const wide = useMedia("(min-width: 1081px)"), roomy = useMedia("(min-width: 721px)");
  const [detail, setDetail] = React.useState(false);
  const [editing, setEditing] = React.useState<{ kind: "allocate" | "spend"; unit: string } | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, detail || editing !== null);
  const { filter, expanded } = state;
  const change = (next: Partial<PlanState>) => onStateChange((current) => ({ ...current, ...next }));

  const roots = React.useMemo(() => childrenOf(budget.units, null).map((unit) => rowOf(budget, unit.id)), [budget]);
  const teams = roots.flatMap(teamsOf);
  const rows = filterRows(roots, filter);
  const selected = budget.units.some((unit) => unit.id === state.selected) ? state.selected : null;
  const near = teams.filter((row) => row.rate !== null && row.rate >= nearRate).length, none = teams.filter((row) => row.budget === 0).length;
  const filters = [
    { value: "all", label: `전체 팀 ${teams.length}` }, { value: "near", label: `집행률 ${nearRate}% 이상 ${near}` }, { value: "none", label: `예산 없음 ${none}` },
  ];
  // 조건을 고르면 해당하는 팀이 접힌 조직 안에 숨지 않게 상위 조직을 펼칩니다.
  const filterBy = (value: string) => change({ filter: value as Filter, expanded: [...new Set([...expanded, ...parentsOf(filterRows(roots, value as Filter))])] });

  /** 넓으면 옆에, 좁으면 창으로 고른 조직을 보여 줍니다. */
  const open = (id: string) => {
    change({ selected: id });
    if (!wide) setDetail(true);
  };

  const columns: TreeGridColumn<Row>[] = [
    {
      id: "name", header: "조직", accessor: (row) => row.name, width: roomy ? 210 : 190,
      cell: (row) => <button type="button" className="app-text-button bud-name" aria-current={wide && row.id === selected ? "true" : undefined} onClick={() => open(row.id)}>{row.name}</button>,
    },
    ...(roomy ? [
      {
        id: "budget", header: "배정액", accessor: (row: Row) => row.budget, align: "end" as const, width: 130, sortable: true,
        cell: (row: Row) => <span className="app-number">{won(row.budget)}{!!row.free && <span className="app-sub">미배분 {won(row.free)}</span>}</span>,
      },
      { id: "spent", header: "집행액", accessor: (row: Row) => row.spent, align: "end" as const, width: 120, sortable: true, cell: (row: Row) => <span className="app-number">{won(row.spent)}</span> },
    ] : []),
    {
      id: "left", header: "잔액", accessor: (row) => row.left, align: "end", width: roomy ? 126 : 98, sortable: true,
      // 좁은 화면에서는 만 원 단위로 줄입니다. 정확한 금액은 상세에 있습니다.
      cell: (row) => (roomy ? <span className="app-number">{leftText(row.left)}</span> : <span className="app-number">{row.left ? manwon(row.left) : won(0)}<span className="app-sub"><RateValue row={row} /></span></span>),
    },
    ...(roomy ? [{ id: "rate", header: "집행률", accessor: (row: Row) => row.rate, align: "end" as const, width: 120, sortable: true, cell: (row: Row) => <Rate row={row} /> }] : []),
  ];

  const edit = (kind: "allocate" | "spend") => {
    // 좁은 화면에서는 상세를 닫고 입력 화면을 엽니다. 창을 겹쳐 두지 않습니다.
    setDetail(false);
    setEditing({ kind, unit: selected! });
  };
  const finish = (next: Budget, message: string) => {
    onChange(next);
    setEditing(null);
    toast.show({ severity: "success", message });
    keepFocus();
  };
  const closeEditor = () => {
    setEditing(null);
    keepFocus();
  };
  const panel = selected && <UnitDetail budget={budget} id={selected} onAllocate={() => edit("allocate")} onSpend={() => edit("spend")} />;

  return (
    <>
      {roots.map((row) => (
        <dl key={row.id} className="bud-totals">
          {[["전체 예산", won(row.budget)], ["본부에 배정", won(row.budget - (row.free ?? 0))], ["집행액", won(row.spent)], ["잔액", leftText(row.left)], ["집행률", rateText(row)]]
            .map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="app-number">{value}</dd></div>)}
        </dl>
      ))}
      <div className="bud-layout">
        <section className="app-stack" aria-labelledby="bud-title">
          <div className="app-section-head">
            <Heading as="h2" size="sm" id="bud-title" ref={heading} tabIndex={-1}>조직별 예산</Heading>
            {roomy
              ? <Segmented label="표시할 팀" size="sm" options={filters} value={filter} onValueChange={filterBy} />
              : <div className="bud-filter"><Select label="표시할 팀" hideLabel options={filters} value={filter} onValueChange={filterBy} /></div>}
          </div>
          <div className="app-section-head">
            <p className="app-note bud-hint" role="status">
              {filter === "all" ? "상위 조직의 금액은 하위 팀을 한 번씩 더한 값입니다." : `${rows.flatMap(teamsOf).length}개 팀을 표시합니다. 상위 조직의 금액에는 숨긴 팀도 들어 있습니다.`}
            </p>
            <div className="app-row">
              <Button size="sm" variant="ghost" color="secondary" disabled={!rows.length} onClick={() => change({ expanded: parentsOf(roots) })}>모두 펼치기</Button>
              <Button size="sm" variant="ghost" color="secondary" disabled={!rows.length} onClick={() => change({ expanded: roots.map((row) => row.id) })}>본부까지 접기</Button>
            </div>
          </div>
          <TreeGrid label="조직별 예산과 집행" rows={rows} columns={columns} getRowId={(row) => row.id} getChildRows={(row) => row.children}
            expanded={expanded} onExpandedChange={(ids) => change({ expanded: [...ids] })} className="bud-tree"
            emptyMessage={roots.length ? "이 조건에 맞는 팀이 없습니다." : "예산을 편성한 조직이 없습니다."} />
        </section>
        {wide && panel && <aside className="app-panel bud-side" aria-label="선택한 조직">{panel}</aside>}
      </div>
      {!wide && (
        <Drawer open={detail && !!panel} size="md" onOpenChange={(open) => { if (!open) setDetail(false); }}>
          <header>
            <DrawerTitle>{selected ? unitOf(budget.units, selected).name : ""} 예산</DrawerTitle>
            <IconButton label="조직 상세 닫기" variant="ghost" color="secondary" onClick={() => setDetail(false)}><XIcon /></IconButton>
          </header>
          <DrawerContent>{panel}</DrawerContent>
        </Drawer>
      )}
      <AllocateDrawer api={api} budget={budget} parent={editing?.kind === "allocate" ? editing.unit : null} onClose={closeEditor}
        onSaved={(next, count) => finish(next, `조직 ${count}곳의 예산을 바꿨습니다.`)} />
      <ExpenseDialog api={api} budget={budget} unit={editing?.kind === "spend" ? editing.unit : null} onClose={closeEditor}
        onSaved={(next, name) => finish(next, `${name}의 집행을 등록했습니다.`)} />
    </>
  );
}
