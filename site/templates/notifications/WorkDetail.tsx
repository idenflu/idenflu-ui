import * as React from "react";
import { Alert, Button, Chip, DescriptionList, DescriptionListItem, Heading, TextArea } from "@idenflu/idf-ui-react";
import { useFocusFallback } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { Work } from "./data";

export function WorkDetail({ work, draft, onDraftChange, focusTitle, onFinish, onComment }: {
  work: Work;
  /** 등록하지 않은 댓글입니다. 다른 화면에 다녀와도 남습니다. */
  draft: string;
  onDraftChange: (text: string) => void;
  focusTitle: boolean;
  onFinish: () => Promise<unknown>;
  onComment: (text: string) => Promise<unknown>;
}) {
  const [pending, setPending] = React.useState<"finish" | "comment" | null>(null);
  const [failure, setFailure] = React.useState<{ from: "finish" | "comment"; message: string } | null>(null);
  const [issue, setIssue] = React.useState("");
  const heading = React.useRef<HTMLHeadingElement>(null);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const keepFocus = useFocusFallback(heading);
  const focusOnOpen = React.useRef(focusTitle);
  React.useEffect(() => {
    if (focusOnOpen.current && document.hasFocus()) heading.current?.focus();
  }, []);

  const run = async (from: "finish" | "comment", action: () => Promise<unknown>) => {
    setPending(from);
    setFailure(null);
    try {
      await action();
      return true;
    } catch (error) {
      setFailure({ from, message: messageOf(error) });
      return false;
    } finally {
      setPending(null);
    }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!draft.trim()) {
      setIssue("댓글 내용을 입력해주세요.");
      field.current?.focus();
      return;
    }
    await run("comment", () => onComment(draft.trim()));
  };
  const approval = work.kind === "approval";
  return (
    <>
      <div className="app-page-head">
        <div>
          <div className="app-row">
            <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{work.title}</Heading>
            <Chip size="sm" color={work.done ? "success" : "info"}>{work.done ? "완료" : "진행 중"}</Chip>
          </div>
          <p className="app-note">{work.id}</p>
        </div>
        {!work.done && (
          <Button loading={pending === "finish"} disabled={pending !== null} onClick={async () => { if (await run("finish", onFinish)) keepFocus(); }}>
            {approval ? "승인" : "완료 처리"}
          </Button>
        )}
      </div>
      {failure?.from === "finish" && <Alert severity="danger" role="alert">{failure.message}</Alert>}
      <DescriptionList labelPosition="left">
        <DescriptionListItem label="요청자">{work.requester}</DescriptionListItem>
        <DescriptionListItem label="담당자">{work.owner}</DescriptionListItem>
        <DescriptionListItem label="마감일">{work.dueOn}</DescriptionListItem>
        <DescriptionListItem label="내용">{work.detail}</DescriptionListItem>
      </DescriptionList>
      <section className="app-stack ntf-comments" aria-labelledby="ntf-comments">
        <Heading as="h2" size="sm" id="ntf-comments">댓글 {work.comments.length}개</Heading>
        {work.comments.length > 0 && (
          <ul>
            {work.comments.map((comment) => (
              <li key={comment.id}><span className="app-sub">{comment.author} · {comment.at}</span>{comment.text}</li>
            ))}
          </ul>
        )}
        <form noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <TextArea ref={field} label="댓글" rows={3} maxLength={300} value={draft} error={issue} readOnly={pending === "comment"}
            onChange={(event) => { onDraftChange(event.target.value); setIssue(""); }} />
          {failure?.from === "comment" && <Alert severity="danger" role="alert">{failure.message} 입력한 댓글은 그대로 있습니다.</Alert>}
          <div className="app-row"><Button type="submit" variant="outline" loading={pending === "comment"} disabled={pending !== null}>댓글 등록</Button></div>
        </form>
      </section>
    </>
  );
}
