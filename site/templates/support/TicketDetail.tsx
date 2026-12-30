import * as React from "react";
import {
  Alert, Button, Chip, DescriptionList, DescriptionListItem, DropdownMenu, DropdownMenuItem, Heading, Segmented, TextArea, useToast,
} from "@idenflu/idf-ui-react";
import { useFocusFallback } from "../shared/hooks";
import type { SupportApi } from "./api";
import { phrases, replyHours, type Desk, type Entry, type Ticket } from "./data";
import {
  actions, agentName, blankOf, canReply, deadlineOf, draftKey, insertPhrase, maxLength, statuses, type Drafts, type RequestKind, type Requests, type WriteKind,
} from "./rules";
import { DeadlineChip } from "./TicketList";
import { TransferDialog } from "./TransferDialog";

function HistoryEntry({ entry, customer }: { entry: Entry; customer: string }) {
  const spoken = entry.kind === "message" || entry.kind === "reply" || entry.kind === "memo";
  return (
    <li data-kind={spoken ? entry.kind : "event"}>
      <div className="sup-entry-head">
        <strong>{entry.by ? agentName(entry.by) : customer} {actions[entry.kind]}</strong>
        <span className="app-sub app-number">{entry.at}</span>
      </div>
      {entry.to && <p>{agentName(entry.to)}님에게 이관 · {entry.reason}</p>}
      {entry.text && <p>{entry.text}</p>}
    </li>
  );
}

export function TicketDetail({ api, me, ticket, desk, asOf, beside, focusOnOpen, heading, drafts, onDraftChange, request, onSave, onFailureClear, onChange, onOpen, onBack }: {
  api: SupportApi;
  me: string;
  ticket: Ticket;
  desk: Desk;
  asOf: string;
  /** 목록 옆에 열려 있습니다. 목록이 함께 보이므로 돌아가는 버튼을 두지 않습니다. */
  beside: boolean;
  focusOnOpen: boolean;
  heading: React.RefObject<HTMLHeadingElement | null>;
  drafts: Drafts;
  onDraftChange: (key: string, text: string) => void;
  request: Requests[string];
  /** 저장하면 true를 반환합니다. 실패한 이유는 request로 돌아옵니다. */
  onSave: (ticket: Ticket, kind: RequestKind, request: () => Promise<Desk>, message: string) => Promise<boolean>;
  onFailureClear: () => void;
  onChange: (desk: Desk) => void;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const toast = useToast();
  const field = React.useRef<HTMLTextAreaElement>(null);
  const [chosen, setChosen] = React.useState<WriteKind>("reply");
  const [transferring, setTransferring] = React.useState(false);
  const [issue, setIssue] = React.useState("");
  /** 예문을 넣거나 채울 자리를 찾은 뒤 고를 범위입니다. */
  const [selection, setSelection] = React.useState<{ start: number; end: number } | null>(null);
  const keepField = useFocusFallback(field);
  const keepHeading = useFocusFallback(heading, transferring);
  const focusFirst = React.useRef(focusOnOpen);
  React.useEffect(() => { if (focusFirst.current) heading.current?.focus(); }, [heading]);
  React.useEffect(() => {
    if (!selection) return;
    // 메뉴가 닫히며 여는 버튼에 포커스를 돌려준 뒤에 옮깁니다.
    const timer = setTimeout(() => {
      field.current?.focus();
      field.current?.setSelectionRange(selection.start, selection.end);
    });
    return () => clearTimeout(timer);
  }, [selection]);

  const { pending, failure } = request;
  const mine = ticket.assignee === me, done = ticket.status === "done", replies = canReply(ticket, me);
  const kind: WriteKind = replies ? chosen : "memo";
  const text = drafts[draftKey(me, ticket, kind)] ?? "";
  const customer = desk.customers.find((item) => item.id === ticket.customer);
  const others = desk.tickets.filter((item) => item.customer === ticket.customer && item.id !== ticket.id);
  const deadline = deadlineOf(ticket, customer, asOf);

  const insert = (id: string) => {
    const at = field.current?.selectionEnd ?? text.length;
    const next = insertPhrase(text, at, id, customer?.name ?? "고객");
    if (!next) {
      setIssue(`${maxLength.toLocaleString("ko-KR")}자를 넘어 예문을 넣지 않았습니다. 내용을 줄인 뒤 다시 골라주세요.`);
      setSelection({ start: at, end: at });
      return;
    }
    onDraftChange(draftKey(me, ticket, "reply"), next.text);
    setIssue("");
    setSelection({ start: next.caret, end: next.caret });
  };
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const report = (message: string) => {
      setIssue(message);
      field.current?.focus();
    };
    if (!text.trim()) return report(kind === "reply" ? "답변 내용을 입력해주세요." : "메모 내용을 입력해주세요.");
    const blank = kind === "reply" ? blankOf(text) : undefined;
    if (blank) {
      const start = text.indexOf(blank);
      setIssue(`${blank} 부분을 실제 내용으로 바꿔주세요.`);
      return setSelection({ start, end: start + blank.length });
    }
    if (await onSave(ticket, kind, () => api.write(me, ticket.id, kind, text.trim()), kind === "reply" ? "답변을 보냈습니다." : "메모를 남겼습니다.")) {
      onDraftChange(draftKey(me, ticket, kind), "");
      keepField();
    }
  };
  /** 완료하거나 이관하면 답변할 수 없으므로 쓰던 답변을 먼저 정리하게 합니다. */
  const withoutReply = (next: () => void) => {
    if (!replies || !drafts[draftKey(me, ticket, "reply")]?.trim()) return next();
    setChosen("reply");
    setIssue("작성 중인 답변을 먼저 보내거나 지워주세요.");
    // 메모를 쓰고 있었다면 답변 내용으로 바뀐 뒤에 옮깁니다.
    requestAnimationFrame(() => field.current?.focus());
  };
  const changeState = async (change: () => Promise<Desk>, message: string) => {
    if (await onSave(ticket, "state", change, message)) keepHeading();
  };

  return (
    <div className="app-stack sup-ticket">
      <div className="app-page-head">
        <div>
          <Heading as={beside ? "h2" : "h1"} size={beside ? "md" : "lg"} ref={heading} tabIndex={-1}>{ticket.title}</Heading>
          <p className="app-note">{ticket.id} · {ticket.channel} · {customer?.name} · {customer?.company}</p>
        </div>
        {!beside && <Button variant="outline" color="secondary" onClick={onBack}>목록으로</Button>}
      </div>
      <section className="app-stack sup-state" aria-label="처리 상태">
        <div className="app-section-head">
          <div className="app-row">
            <Chip size="sm" color={statuses[ticket.status].color}>{statuses[ticket.status].label}</Chip>
            <span>{ticket.assignee ? `담당 ${agentName(ticket.assignee)}` : "담당자 없음"}</span>
            {deadline ? <DeadlineChip deadline={deadline} /> : ticket.status === "waiting" && <span className="app-sub">답변을 보내 기한을 세지 않습니다</span>}
          </div>
          <div className="app-row">
            {!ticket.assignee && (
              <Button size="sm" loading={pending === "state"} disabled={!!pending} onClick={() => void changeState(() => api.take(me, ticket.id), "상담을 맡았습니다.")}>상담 맡기</Button>
            )}
            {mine && !done && <Button size="sm" variant="outline" color="secondary" disabled={!!pending} onClick={() => withoutReply(() => setTransferring(true))}>이관</Button>}
            {mine && (
              <Button size="sm" variant="outline" color={done ? "secondary" : "primary"} loading={pending === "state"} disabled={!!pending}
                onClick={() => withoutReply(() => void changeState(() => api.setDone(me, ticket.id, !done), done ? "상담을 다시 열었습니다." : "상담을 완료했습니다."))}>
                {done ? "다시 열기" : "상담 완료"}
              </Button>
            )}
          </div>
        </div>
        {deadline && <p className="app-sub app-number">{asOf} 기준 · {customer?.plan} 요금제는 문의 후 {replyHours[customer!.plan]}시간 안에 답합니다.</p>}
        {failure?.kind === "state" && <Alert severity="danger" role="alert">{failure.message}</Alert>}
      </section>
      <div className="sup-detail">
        <div className="app-stack">
          <section className="app-stack" aria-labelledby="sup-history">
            <Heading as={beside ? "h3" : "h2"} size="sm" id="sup-history">상담 내역</Heading>
            <ol className="sup-history">
              {ticket.entries.map((entry, index) => <HistoryEntry key={index} entry={entry} customer={customer?.name ?? "고객"} />)}
            </ol>
          </section>
          <form noValidate className="app-stack sup-write" aria-label={replies ? "답변과 메모 작성" : "메모 작성"} onSubmit={(event) => void send(event)}>
            {replies
              ? <Segmented label="작성할 내용" size="sm" options={[{ value: "reply", label: "고객 답변", disabled: !!pending }, { value: "memo", label: "내부 메모", disabled: !!pending }]} value={kind}
                  onValueChange={(value) => { setChosen(value as WriteKind); setIssue(""); }} />
              : <p className="app-note">{done ? "완료한 상담입니다. 담당자가 다시 열면 고객에게 답할 수 있습니다." : ticket.assignee ? `고객에게는 담당자인 ${agentName(ticket.assignee)}님이 답합니다.` : "상담을 맡으면 고객에게 답할 수 있습니다."}</p>}
            {kind === "reply" && (
              <div>
                <DropdownMenu label="답변 예문" onSelect={insert}
                  trigger={<Button size="sm" variant="outline" color="secondary" disabled={!!pending}>답변 예문 넣기</Button>}>
                  {phrases.map((phrase) => <DropdownMenuItem key={phrase.id} value={phrase.id}>{phrase.title}</DropdownMenuItem>)}
                </DropdownMenu>
              </div>
            )}
            <TextArea ref={field} label={kind === "reply" ? "고객 답변" : "내부 메모"} hideLabel={replies} rows={4} maxLength={maxLength} value={text} error={issue} readOnly={pending === kind}
              helperText={kind === "reply" ? `${customer?.name}님에게 보냅니다. 보낸 뒤 상태가 ‘회신 대기’로 바뀝니다.` : "담당자에게만 보이며 고객에게는 보내지 않습니다."}
              onChange={(event) => { onDraftChange(draftKey(me, ticket, kind), event.target.value); setIssue(""); if (failure?.kind === kind) onFailureClear(); }} />
            {failure?.kind === kind && <Alert severity="danger" role="alert">{failure.message} 입력한 내용은 그대로 있습니다.</Alert>}
            <Button className="sup-send" type="submit" loading={pending === kind} disabled={!!pending}>{kind === "reply" ? "답변 보내기" : "메모 남기기"}</Button>
          </form>
        </div>
        <div className="app-stack sup-side">
          <section className="app-stack" aria-labelledby="sup-customer">
            <Heading as={beside ? "h3" : "h2"} size="sm" id="sup-customer">고객 정보</Heading>
            <DescriptionList labelPosition="left">
              <DescriptionListItem label="이름">{customer?.name}</DescriptionListItem>
              <DescriptionListItem label="회사">{customer?.company}</DescriptionListItem>
              <DescriptionListItem label="요금제">{customer?.plan}</DescriptionListItem>
              <DescriptionListItem label="연락처"><span className="app-number">{customer?.phone}</span></DescriptionListItem>
              <DescriptionListItem label="이메일">{customer?.email}</DescriptionListItem>
              {customer?.note && <DescriptionListItem label="참고">{customer.note}</DescriptionListItem>}
            </DescriptionList>
          </section>
          <section className="app-stack" aria-labelledby="sup-others">
            <Heading as={beside ? "h3" : "h2"} size="sm" id="sup-others">이 고객의 다른 상담 {others.length}건</Heading>
            {others.length === 0 ? <p className="app-note">다른 상담이 없습니다.</p> : (
              <ul className="sup-others">
                {others.map((item) => (
                  <li key={item.id}>
                    <div>
                      <button type="button" className="app-text-button" onClick={() => onOpen(item.id)}>{item.title}</button>
                      <span className="app-sub">{agentName(item.assignee)} · {item.updatedAt}</span>
                    </div>
                    <Chip size="sm" color={statuses[item.status].color}>{statuses[item.status].label}</Chip>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
      <TransferDialog open={transferring} me={me} tickets={desk.tickets} onClose={() => setTransferring(false)}
        onTransfer={async (transfer) => {
          onChange(await api.transfer(me, ticket.id, transfer));
          setTransferring(false);
          onFailureClear();
          toast.show({ severity: "success", message: `${agentName(transfer.to)}님에게 이관했습니다.` });
          keepHeading();
        }} />
    </div>
  );
}
