import * as React from "react";
import { Button, Chip, EmptyState, Heading, Segmented, useToast } from "@idenflu/idf-ui-react";
import { CalendarIcon, FileTextIcon, ShoppingCartIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useFocusFallback, useLast } from "../shared/hooks";
import type { ApprovalsApi } from "./api";
import { documentTypes, type ApprovalDocument } from "./data";
import { dutyOf, nameOf, statusOf, summaryOf, titleOf } from "./rules";

export type ListFilters = { inbox: string; mine: string };
const options = {
  inbox: [{ value: "waiting", label: "결재 대기" }, { value: "done", label: "처리 완료" }],
  mine: [
    { value: "all", label: "전체" }, { value: "draft", label: "작성 중" }, { value: "pending", label: "진행 중" },
    { value: "rejected", label: "반려" }, { value: "recalled", label: "회수" }, { value: "approved", label: "완료" },
  ],
};

export function filterDocuments(documents: ApprovalDocument[], me: string, view: keyof ListFilters, filter: string) {
  return documents.filter((item) => {
    if (view === "mine") return item.author === me && (filter === "all" || item.status === filter);
    const waiting = !!dutyOf(item, me);
    // 직접 기안한 문서의 상신 이력은 결재로 세지 않습니다. 대결자가 처리한 문서는 원래 결재권자에게도 표시합니다.
    return filter === "waiting" ? waiting : !waiting && item.author !== me && item.history.some((entry) => entry.by === me || entry.behalfOf === me);
  });
}

export function DocumentList({ api, me, view, shown, enhanced, picked, filters, onFiltersChange, returned, onReturned, onChange, onOpen }: {
  api: ApprovalsApi;
  me: string;
  view: keyof ListFilters;
  shown: ApprovalDocument[];
  enhanced: boolean;
  picked?: string;
  filters: ListFilters;
  onFiltersChange: (filters: ListFilters) => void;
  returned: { id: string | null } | null;
  onReturned: () => void;
  onChange: (documents: ApprovalDocument[]) => void;
  onOpen: (document: ApprovalDocument) => void;
}) {
  const toast = useToast();
  const [removing, setRemoving] = React.useState<ApprovalDocument | null>(null);
  const removed = useLast(removing);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const keepFocus = useFocusFallback(heading, removing !== null);
  // 보던 문서가 목록에 남아 있으면 그 문서에서, 처리해서 빠졌으면 목록 제목에서 이어서 탐색합니다.
  React.useEffect(() => {
    if (!returned) return;
    (list.current?.querySelector<HTMLElement>(`[data-document="${returned.id}"]`) ?? heading.current)?.focus();
    onReturned();
  }, [returned, onReturned]);

  const filter = filters[view];
  const label = options[view].find((item) => item.value === filter)?.label;
  const untouched = view === "mine" && filter === "all";

  return (
    <section className={enhanced ? "inbox-pane pane" : "app-stack"} aria-labelledby="apv-list-title">
      <div className={enhanced ? "inbox-title" : "app-section-head"}>
        <Heading as="h2" size="sm" id="apv-list-title" ref={heading} tabIndex={-1}>
          {enhanced ? "문서 목록" : untouched ? "기안 문서" : label} <span className={enhanced ? "count" : undefined}>{shown.length}건</span>
        </Heading>
        <Segmented label="문서 상태" size="sm" options={options[view]} value={filter} onValueChange={(value) => onFiltersChange({ ...filters, [view]: value })} />
      </div>
      {shown.length === 0 ? (
        <EmptyState titleAs="p" title={untouched ? "기안한 문서가 없습니다" : `${label} 문서가 없습니다`}
          description={view === "mine"
            ? untouched ? "새 기안을 눌러 첫 문서를 작성하세요." : "다른 상태를 고르거나 새 기안을 작성하세요."
            : filter === "waiting" ? "내 차례가 된 문서가 여기에 나타납니다." : "승인하거나 반려한 문서가 여기에 쌓입니다."} />
      ) : (
        <ul className={enhanced ? "inbox-items" : "apv-list"} ref={list}>
          {shown.map((item) => {
            const status = statusOf(item), duty = view === "inbox" ? dutyOf(item, me) : undefined;
            if (enhanced) {
              const Icon = { expense: FileTextIcon, leave: CalendarIcon, purchase: ShoppingCartIcon }[item.type];
              return (
                <li key={item.id}>
                  <button type="button" data-document={item.id} aria-current={picked === item.id || undefined} onClick={() => onOpen(item)}>
                    <span className="doc-meta">
                      <span className={`doc-type ${item.type}`}><Icon />{documentTypes[item.type]}{duty && duty !== me && " · 대결"}</span>
                      <span>{item.updatedAt.slice(5).replace("-", ".")}</span>
                    </span>
                    <strong>{titleOf(item)}</strong>
                    <span className="app-hidden">{item.id} · {status.label}</span>
                    <span className="doc-foot"><span>{nameOf(item.author)}</span><span>{summaryOf(item)}</span></span>
                  </button>
                </li>
              );
            }
            return (
              <li key={item.id}>
                <div className="apv-list-main">
                  <button type="button" className="app-text-button" data-document={item.id} onClick={() => onOpen(item)}>{titleOf(item)}</button>
                  <span className="app-sub">{documentTypes[item.type]} · {item.id} · {view === "inbox" && `${nameOf(item.author)} · `}{item.updatedAt}</span>
                </div>
                <span className="app-number">{summaryOf(item)}</span>
                <span className="apv-list-state">
                  {duty && duty !== me && <Chip size="sm" variant="outline">대결</Chip>}
                  <Chip size="sm" color={status.color}>{status.label}</Chip>
                  {item.status === "draft" && <Button size="sm" variant="ghost" color="danger" aria-label={`${titleOf(item)} 삭제`} onClick={() => setRemoving(item)}>삭제</Button>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <ConfirmAction open={removing !== null} onClose={() => setRemoving(null)} title="작성 중인 문서를 삭제할까요?" confirmLabel="삭제" destructive
        onConfirm={async () => {
          if (!removed) return;
          onChange(await api.removeDraft(me, removed.id));
          toast.show({ severity: "success", message: `‘${titleOf(removed)}’ 문서를 삭제했습니다.` });
          keepFocus();
        }}>
        {removed && `‘${titleOf(removed)}’에 입력한 내용이 사라지며 되돌릴 수 없습니다.`}
      </ConfirmAction>
    </section>
  );
}
