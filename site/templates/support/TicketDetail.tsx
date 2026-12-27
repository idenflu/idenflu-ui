import * as React from "react";
import { Alert, Button, Chip, DescriptionList, DescriptionListItem, Heading, Segmented, TextArea, useToast } from "@idenflu/idf-ui-react";
import { useFocusFallback } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { SupportApi } from "./api";
import type { Desk, Entry, Ticket } from "./data";
import { actions, agentName, canReply, draftKey, statuses, type Drafts, type WriteKind } from "./rules";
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

export function TicketDetail({ api, me, ticket, desk, drafts, onDraftChange, onChange, onOpen, onBack }: {
  api: SupportApi;
  me: string;
  ticket: Ticket;
  desk: Desk;
  drafts: Drafts;
  onDraftChange: (key: string, text: string) => void;
  onChange: (desk: Desk) => void;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const toast = useToast();
  const heading = React.useRef<HTMLHeadingElement>(null);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const [chosen, setChosen] = React.useState<WriteKind>("reply");
  const [transferring, setTransferring] = React.useState(false);
  const [pending, setPending] = React.useState<"write" | "state" | null>(null);
  const [issue, setIssue] = React.useState("");
  /** 실패한 요청의 안내를 누른 버튼 가까이에 표시합니다. */
  const [failure, setFailure] = React.useState<{ from: "write" | "state"; message: string } | null>(null);
  const keepField = useFocusFallback(field);
  const keepHeading = useFocusFallback(heading, transferring);
  React.useEffect(() => heading.current?.focus(), []);

  const mine = ticket.assignee === me, done = ticket.status === "done", replies = canReply(ticket, me);
  const kind: WriteKind = replies ? chosen : "memo";
  const text = drafts[draftKey(me, ticket, kind)] ?? "";
  const customer = desk.customers.find((item) => item.id === ticket.customer);
  const others = desk.tickets.filter((item) => item.customer === ticket.customer && item.id !== ticket.id);

  const save = async (from: "write" | "state", request: () => Promise<Desk>, message: string) => {
    setPending(from);
    setFailure(null);
    try {
      onChange(await request());
      toast.show({ severity: "success", message });
      return true;
    } catch (error) {
      setFailure({ from, message: messageOf(error) });
      return false;
    } finally {
      setPending(null);
    }
  };
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!text.trim()) {
      setIssue(kind === "reply" ? "답변 내용을 입력해주세요." : "메모 내용을 입력해주세요.");
      field.current?.focus();
      return;
    }
    if (await save("write", () => api.write(me, ticket.id, kind, text.trim()), kind === "reply" ? "답변을 보냈습니다." : "메모를 남겼습니다.")) {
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
  const changeState = async (request: () => Promise<Desk>, message: string) => {
    if (await save("state", request, message)) keepHeading();
  };

  return (
    <>
      <div className="app-page-head">
        <div>
          <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{ticket.title}</Heading>
          <p className="app-note">{ticket.id} · {ticket.channel} · {customer?.name} · {customer?.company}</p>
        </div>
        <Button variant="outline" color="secondary" onClick={onBack}>목록으로</Button>
      </div>
      <section className="app-stack sup-state" aria-label="처리 상태">
        <div className="app-section-head">
          <div className="app-row">
            <Chip size="sm" color={statuses[ticket.status].color}>{statuses[ticket.status].label}</Chip>
            <span>{ticket.assignee ? `담당 ${agentName(ticket.assignee)}` : "담당자 없음"}</span>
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
        {failure?.from === "state" && <Alert severity="danger" role="alert">{failure.message}</Alert>}
      </section>
      <div className="sup-detail">
        <div className="app-stack">
          <section className="app-stack" aria-labelledby="sup-history">
            <Heading as="h2" size="sm" id="sup-history">상담 내역</Heading>
            <ol className="sup-history">
              {ticket.entries.map((entry, index) => <HistoryEntry key={index} entry={entry} customer={customer?.name ?? "고객"} />)}
            </ol>
          </section>
          <form noValidate className="app-stack sup-write" aria-label={replies ? "답변과 메모 작성" : "메모 작성"} onSubmit={(event) => void send(event)}>
            {replies
              ? <Segmented label="작성할 내용" size="sm" options={[{ value: "reply", label: "고객 답변", disabled: !!pending }, { value: "memo", label: "내부 메모", disabled: !!pending }]} value={kind}
                  onValueChange={(value) => { setChosen(value as WriteKind); setIssue(""); setFailure(null); }} />
              : <p className="app-note">{done ? "완료한 상담입니다. 담당자가 다시 열면 고객에게 답할 수 있습니다." : ticket.assignee ? `고객에게는 담당자인 ${agentName(ticket.assignee)}님이 답합니다.` : "상담을 맡으면 고객에게 답할 수 있습니다."}</p>}
            <TextArea ref={field} label={kind === "reply" ? "고객 답변" : "내부 메모"} hideLabel={replies} rows={4} maxLength={1000} value={text} error={issue} readOnly={pending === "write"}
              helperText={kind === "reply" ? `${customer?.name}님에게 보냅니다. 보낸 뒤 상태가 ‘회신 대기’로 바뀝니다.` : "담당자에게만 보이며 고객에게는 보내지 않습니다."}
              onChange={(event) => { onDraftChange(draftKey(me, ticket, kind), event.target.value); setIssue(""); }} />
            {failure?.from === "write" && <Alert severity="danger" role="alert">{failure.message} 입력한 내용은 그대로 있습니다.</Alert>}
            <Button className="sup-send" type="submit" loading={pending === "write"} disabled={!!pending}>{kind === "reply" ? "답변 보내기" : "메모 남기기"}</Button>
          </form>
        </div>
        <div className="app-stack sup-side">
          <section className="app-stack" aria-labelledby="sup-customer">
            <Heading as="h2" size="sm" id="sup-customer">고객 정보</Heading>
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
            <Heading as="h2" size="sm" id="sup-others">이 고객의 다른 상담 {others.length}건</Heading>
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
          setFailure(null);
          toast.show({ severity: "success", message: `${agentName(transfer.to)}님에게 이관했습니다.` });
          keepHeading();
        }} />
    </>
  );
}
