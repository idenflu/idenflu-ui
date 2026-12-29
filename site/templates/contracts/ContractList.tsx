import * as React from "react";
import { Button, DataGrid, Heading, useToast, type DataGridColumn } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { won } from "../shared/format";
import { useFocusFallback, useLast } from "../shared/hooks";
import type { ContractsApi } from "./api";
import { contractTypes, partners, type Contract } from "./data";
import { totalsOf } from "./rules";

const partnerOf = (contract: Contract) => partners.find((partner) => partner.value === contract.partner)?.label;
const titleOf = (contract: Contract) => contract.title || "이름 없는 계약";

export function ContractList({ api, drafts, contracts, onChange, onOpen, focusTitle }: {
  api: ContractsApi;
  drafts: boolean;
  contracts: Contract[];
  onChange: (contracts: Contract[]) => void;
  onOpen: (contract?: Contract) => void;
  focusTitle: boolean;
}) {
  const toast = useToast();
  const [removing, setRemoving] = React.useState<Contract | null>(null);
  const removed = useLast(removing);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, removing !== null);
  React.useEffect(() => {
    if (!focusTitle) return;
    // 등록하면 메뉴도 함께 바뀌어 AppFrame이 본문에 포커스를 둡니다. 그 뒤에 목록 제목으로 옮깁니다.
    const frame = requestAnimationFrame(() => {
      const { activeElement, body } = document;
      if (!activeElement || activeElement === body || activeElement.matches("main, dialog:not([open]) *")) heading.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [focusTitle]);
  const rows = contracts.filter((contract) => (contract.status === "draft") === drafts);

  const columns: DataGridColumn<Contract>[] = [
    {
      id: "title", header: "계약", accessor: titleOf, searchAccessor: (row) => `${titleOf(row)} ${row.id} ${partnerOf(row) ?? ""}`, card: "title", minWidth: 220, flex: 2,
      cell: (row) => (
        <span>
          <button type="button" className="app-text-button" onClick={() => onOpen(row)}>{titleOf(row)}</button>
          <span className="app-sub">{row.id}</span>
        </span>
      ),
    },
    {
      id: "type", header: "유형", accessor: (row) => row.type, sortAccessor: (row) => contractTypes[row.type], exportAccessor: (row) => contractTypes[row.type], width: 130,
      filter: "select", filterOptions: Object.entries(contractTypes).map(([value, label]) => ({ value, label })), cell: (row) => contractTypes[row.type],
    },
    { id: "partner", header: "거래처", accessor: partnerOf, minWidth: 130, flex: 1, cell: (row) => partnerOf(row) ?? "미정" },
    { id: "period", header: "계약 기간", accessor: (row) => row.startsOn, minWidth: 230, flex: 1, cell: (row) => `${row.startsOn ?? "미정"} ~ ${row.endsOn ?? "미정"}` },
    { id: "total", header: "합계", accessor: (row) => totalsOf(row).total, align: "end", minWidth: 130, flex: 1, cell: (row) => won(totalsOf(row).total) },
    {
      id: "updatedAt", header: "마지막 저장", accessor: (row) => row.updatedAt, minWidth: 160, flex: 1,
      cell: (row) => <span>{row.updatedAt}<span className="app-sub">{row.updatedBy}</span></span>,
    },
    ...(drafts ? [{
      id: "remove", header: "작업", accessor: () => "", card: "action", width: 90, sortable: false, exportable: false,
      cell: (row) => <Button size="sm" variant="ghost" color="danger" aria-label={`${titleOf(row)} 초안 삭제`} onClick={() => setRemoving(row)}>삭제</Button>,
    } satisfies DataGridColumn<Contract>] : []),
  ];
  return (
    <section className="app-stack" aria-labelledby="con-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="con-title" ref={heading} tabIndex={-1}>{drafts ? "초안" : "등록한 계약"} {rows.length}건</Heading>
        <Button onClick={() => onOpen()}><PlusIcon />새 계약</Button>
      </div>
      <DataGrid label={drafts ? "초안" : "계약"} rows={rows} columns={columns} getRowId={(row) => row.id} getRowLabel={titleOf} searchLabel="계약, 번호나 거래처 검색"
        defaultSort={{ columnId: "updatedAt", direction: "desc" }} cardBreakpoint={760} showDensityToggle={false} pagination={false}
        exportable={!drafts} exportFileName="계약"
        emptyMessage={drafts ? "작성 중인 계약이 없습니다. 새 계약을 쓰기 시작하면 자동으로 저장해 여기에 표시합니다." : "등록한 계약이 없습니다. 새 계약을 눌러 처음 계약을 등록하세요."} />
      <ConfirmAction open={removing !== null} onClose={() => setRemoving(null)} title="초안을 삭제할까요?" confirmLabel="삭제" destructive
        onConfirm={async () => {
          if (!removed) return;
          onChange(await api.removeDraft(removed.id));
          toast.show({ severity: "success", message: `‘${titleOf(removed)}’ 초안을 삭제했습니다.` });
          keepFocus();
        }}>
        {removed && `‘${titleOf(removed)}’에 입력한 내용이 사라지며 되돌릴 수 없습니다.`}
      </ConfirmAction>
    </section>
  );
}
