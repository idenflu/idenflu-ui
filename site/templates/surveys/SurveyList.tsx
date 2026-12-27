import * as React from "react";
import { Alert, Button, Chip, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, EmptyState, Heading, IconButton, Segmented, useToast } from "@idenflu/idf-ui-react";
import { MoreHorizontalIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { number } from "../shared/format";
import { useFocusFallback, useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { SurveysApi } from "./api";
import type { Survey } from "./data";
import { statuses, titleOf } from "./rules";

const filters = [{ value: "all", label: "전체" }, ...Object.entries(statuses).map(([value, { label }]) => ({ value, label }))];

export function SurveyList({ api, surveys, filter, onFilterChange, returned, onReturned, onChange, onEdit, onOpen }: {
  api: SurveysApi;
  surveys: Survey[];
  filter: string;
  onFilterChange: (filter: string) => void;
  returned: { id: string | null } | null;
  onReturned: () => void;
  onChange: (surveys: Survey[]) => void;
  onEdit: (id: string) => void;
  onOpen: (target: "respond" | "results", id: string) => void;
}) {
  const toast = useToast();
  /** 확인을 받을 작업입니다. 마감하면 응답 중인 사람이 제출할 수 없고, 삭제하면 되돌릴 수 없습니다. */
  const [asking, setAsking] = React.useState<{ action: "close" | "remove"; survey: Survey } | null>(null);
  const asked = useLast(asking);
  const [pending, setPending] = React.useState(false);
  const [failure, setFailure] = React.useState<{ message: string; retry: () => void } | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const keepFocus = useFocusFallback(heading, asking !== null);
  // 편집하던 설문에서, 저장하지 않아 목록에 없으면 목록 제목에서 이어서 탐색합니다.
  React.useEffect(() => {
    if (!returned) return;
    (list.current?.querySelector<HTMLElement>(`[data-survey="${returned.id}"]`) ?? heading.current)?.focus();
    onReturned();
  }, [returned, onReturned]);

  /** 확인이 필요 없는 요청입니다. 실패하면 목록 위에 이유와 다시 시도할 버튼을 표시합니다. */
  const run = async (work: () => Promise<void>) => {
    if (pending) return;
    setPending(true);
    setFailure(null);
    try {
      await work();
    } catch (error) {
      setFailure({ message: messageOf(error), retry: () => void run(work) });
    } finally {
      setPending(false);
    }
  };
  const act = (action: string, survey: Survey) => {
    if (action === "edit") onEdit(survey.id);
    else if (action === "respond" || action === "results") onOpen(action, survey.id);
    else if (action === "close" || action === "remove") setAsking({ action, survey });
    else if (action === "duplicate") void run(async () => {
      const next = await api.duplicate(survey.id);
      onChange(next.surveys);
      onEdit(next.id);
      toast.show({ severity: "success", message: "문항과 조건을 복제했습니다. 응답은 옮기지 않습니다." });
    });
    else void run(async () => {
      onChange(await api.setStatus(survey.id, "open"));
      toast.show({ severity: "success", message: `‘${titleOf(survey)}’ 응답을 다시 받습니다.` });
      keepFocus();
    });
  };

  const shown = surveys.filter((survey) => filter === "all" || survey.status === filter);
  const label = filters.find((item) => item.value === filter)?.label;
  return (
    <section className="app-stack" aria-labelledby="srv-list-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="srv-list-title" ref={heading} tabIndex={-1}>{filter === "all" ? "설문" : label} {shown.length}건</Heading>
        <Segmented label="설문 상태" size="sm" options={filters} value={filter} onValueChange={onFilterChange} />
      </div>
      {failure && <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={failure.retry}>다시 시도</Button>}>{failure.message}</Alert>}
      {shown.length === 0 ? (
        <EmptyState titleAs="p" title={filter === "all" ? "만든 설문이 없습니다" : `${label} 설문이 없습니다`}
          description={filter === "all" ? "새 설문을 눌러 첫 문항을 작성하세요." : "다른 상태를 고르거나 새 설문을 만드세요."} />
      ) : (
        <ul className="srv-list" ref={list} aria-busy={pending}>
          {shown.map((survey) => {
            const draft = survey.status === "draft";
            return (
              <li key={survey.id}>
                <div className="srv-list-main">
                  <button type="button" className="app-text-button" data-survey={survey.id} onClick={() => act(draft ? "edit" : "results", survey)}>{titleOf(survey)}</button>
                  <span className="app-sub">{survey.id} · 문항 {survey.questions.length}개 · {survey.updatedAt}</span>
                </div>
                <span className="app-number">{draft ? "게시 전" : `응답 ${number(survey.responses)}명`}</span>
                <Chip size="sm" color={statuses[survey.status].color}>{statuses[survey.status].label}</Chip>
                <DropdownMenu label={`${titleOf(survey)} 작업`} placement="bottom-end" onSelect={(action) => act(action, survey)}
                  trigger={<IconButton size="sm" variant="ghost" color="secondary" label={`${titleOf(survey)} 작업`} disabled={pending}><MoreHorizontalIcon /></IconButton>}>
                  {draft ? <DropdownMenuItem value="edit">편집</DropdownMenuItem> : <DropdownMenuItem value="results">결과 보기</DropdownMenuItem>}
                  {survey.status === "open" && <DropdownMenuItem value="respond">응답하기</DropdownMenuItem>}
                  <DropdownMenuItem value="duplicate">복제</DropdownMenuItem>
                  <DropdownMenuDivider />
                  {survey.status === "open" && <DropdownMenuItem value="close">마감</DropdownMenuItem>}
                  {survey.status === "closed" && <DropdownMenuItem value="reopen">응답 다시 받기</DropdownMenuItem>}
                  {draft && <DropdownMenuItem value="remove" color="danger">삭제</DropdownMenuItem>}
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      )}
      <ConfirmAction open={asking !== null} onClose={() => setAsking(null)} destructive={asked?.action === "remove"}
        title={asked?.action === "remove" ? "작성 중인 설문을 삭제할까요?" : "설문을 마감할까요?"} confirmLabel={asked?.action === "remove" ? "삭제" : "마감"}
        onConfirm={async () => {
          if (!asked) return;
          const { action, survey } = asked;
          onChange(await (action === "remove" ? api.removeDraft(survey.id) : api.setStatus(survey.id, "closed")));
          toast.show({ severity: "success", message: `‘${titleOf(survey)}’ 설문을 ${action === "remove" ? "삭제" : "마감"}했습니다.` });
          keepFocus();
        }}>
        {asked && (asked.action === "remove"
          ? `‘${titleOf(asked.survey)}’의 문항이 모두 사라지며 되돌릴 수 없습니다.`
          : `‘${titleOf(asked.survey)}’에 답하고 있는 사람도 제출할 수 없습니다. 필요하면 나중에 응답을 다시 받을 수 있습니다.`)}
      </ConfirmAction>
    </section>
  );
}
