import * as React from "react";
import {
  Alert, Button, Chip, DateTimePicker, Heading, Radio, RadioGroup, RichTextEditor, Segmented, Select, TextField, Timeline, useToast,
} from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useAfterPress, useFocusFallback } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { CmsApi, Saved } from "./api";
import { categories, emptyPost, type Post, type PostInput } from "./data";
import { ReaderView } from "./ReaderView";
import { checkPost, checkSchedule, showTime, statuses, titleOf, type Issues } from "./rules";

type Work = "draft" | "publish" | "schedule" | "cancel";
const failures: Record<Work, string> = { draft: "초안을 저장하지", publish: "게시하지", schedule: "예약하지", cancel: "예약을 취소하지" };

export function PostEditor({ api, post, now, onBack, onSaved, onDirtyChange }: {
  api: CmsApi;
  /** 아직 저장하지 않은 새 글이면 undefined입니다. */
  post: Post | undefined;
  now: string;
  onBack: () => void;
  onSaved: (saved: Saved) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const toast = useToast();
  const afterPress = useAfterPress();
  const heading = React.useRef<HTMLHeadingElement>(null);
  const fields = React.useRef<HTMLDivElement>(null);
  const [first, setFirst] = React.useState<PostInput>(() => (post ? { title: post.title, category: post.category, body: post.body } : emptyPost()));
  const [input, setInput] = React.useState(first);
  const [mode, setMode] = React.useState<"now" | "later">(post?.status === "scheduled" ? "later" : "now");
  const [at, setAt] = React.useState<string | null>(post?.scheduledAt ?? null);
  const [tab, setTab] = React.useState<"write" | "read">("write");
  const [issues, setIssues] = React.useState<Issues>({});
  const [reported, setReported] = React.useState(0);
  const [uploading, setUploading] = React.useState(false);
  const [pending, setPending] = React.useState<Work | null>(null);
  const [failure, setFailure] = React.useState<{ work: Work; message: string } | null>(null);
  const [confirming, setConfirming] = React.useState<"publish" | "cancel" | null>(null);
  // 확인 창이 열려 있는 동안에는 뒤의 제목이 포커스를 받지 못합니다. 창을 닫은 뒤 누른 버튼이 없으면 제목으로 옮깁니다.
  const keepFocus = useFocusFallback(heading, confirming !== null);
  const status = post?.status ?? "draft", published = status === "published";
  const dirty = !published && (JSON.stringify(input) !== JSON.stringify(first) || (status === "scheduled" && at !== post!.scheduledAt));

  React.useLayoutEffect(() => onDirtyChange(dirty || uploading), [dirty, uploading, onDirtyChange]);
  // 처음 열었을 때와 초안, 예약, 게시 사이를 옮긴 뒤에는 상태가 적힌 제목에서 이어 갑니다.
  React.useEffect(() => heading.current?.focus(), [status]);
  React.useEffect(() => {
    if (reported) fields.current?.querySelector<HTMLElement>('[aria-invalid="true"]:is(input, textarea, button, [role="textbox"], [contenteditable])')?.focus();
  }, [reported]);

  const change = (next: Partial<PostInput>) => {
    setInput((current) => ({ ...current, ...next }));
    setIssues((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in next))));
  };
  const report = (found: Issues) => {
    afterPress.cancel();
    setTab("write");
    setIssues(found);
    setReported((count) => count + 1);
  };
  /** 게시하거나 예약할 수 있으면 true입니다. 아니면 고칠 곳으로 이동합니다. */
  const ready = (later: boolean) => {
    // 일시로 읽을 수 없는 입력은 필드가 이유를 표시하고 앞서 확정한 값을 유지하므로 그대로 저장하면 안 됩니다.
    const unread = later && [...(fields.current?.querySelectorAll("input") ?? [])].find((field) => field.value !== "" && field.validity.customError);
    if (unread) {
      unread.focus();
      return false;
    }
    const found = { ...checkPost(input), ...(later && checkSchedule(at, now)) };
    if (Object.keys(found).length) report(found);
    return !Object.keys(found).length;
  };
  const request = (work: Work) => {
    const id = post?.id ?? null, version = post?.version ?? 0;
    if (work === "draft") return api.saveDraft(id, version, input);
    if (work === "publish") return api.publish(id, version, input);
    return work === "schedule" ? api.schedule(id, version, input, at) : api.cancelSchedule(id!, version);
  };
  const messages: Record<Work, string> = { draft: "초안을 저장했습니다.", publish: "공지를 게시했습니다.", schedule: status === "scheduled" ? "예약을 변경했습니다." : "게시를 예약했습니다.", cancel: "예약을 취소하고 초안으로 돌렸습니다." };
  const send = async (work: Work) => {
    const saved = await request(work);
    // 예약 취소는 서버의 예약만 지웁니다. 아직 저장하지 않은 수정은 화면에 그대로 둡니다.
    if (work !== "cancel") setFirst(input);
    if (work === "cancel") {
      setAt(null);
      setMode("now");
    }
    onSaved(saved);
    keepFocus();
    toast.show({ severity: "success", message: messages[work] });
  };
  /** 실패해도 작성한 내용은 그대로이고, 같은 작업만 다시 보냅니다. */
  const run = async (work: "draft" | "schedule") => {
    setPending(work);
    setFailure(null);
    try {
      await send(work);
    } catch (error) {
      if (error instanceof Rejection && error.field) report({ [error.field]: error.message });
      else setFailure({ work, message: messageOf(error) });
    } finally {
      setPending(null);
    }
  };
  const busy = pending !== null, blocked = busy || uploading;
  const submit = () => {
    if (mode === "later") return ready(true) && void run("schedule");
    if (ready(false)) setConfirming("publish");
  };

  return (
    <>
      <div className="app-page-head">
        <div>
          <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{post ? titleOf(post) : "새 공지"}</Heading>
          <p className="app-row cms-state">
            <Chip size="sm" color={statuses[status].color}>{statuses[status].label}</Chip>
            <span>{published ? `${showTime(post!.publishedAt!)} 게시` : status === "scheduled" ? `${showTime(post!.scheduledAt!)} 게시 예정` : post ? `${showTime(post.updatedAt)} 저장` : "아직 저장하지 않음"}</span>
          </p>
        </div>
        <Button variant="outline" color="secondary" disabled={busy} onClick={onBack}>목록으로</Button>
      </div>
      <div className="cms-layout" ref={fields}>
        {published ? <ReaderView post={post!} date={post!.publishedAt!} /> : (
          <div className="app-stack">
            <Segmented label="화면" size="sm" value={tab} onValueChange={(value) => setTab(value as "write" | "read")} options={[{ value: "write", label: "작성" }, { value: "read", label: "독자 화면" }]} />
            {/* 미리보기를 보는 동안에도 실행 취소 기록과 올리던 이미지가 이어지도록 편집기를 지우지 않습니다. */}
            <form noValidate className="app-stack" id="cms-form" hidden={tab !== "write"} onSubmit={(event) => { event.preventDefault(); if (!blocked) submit(); }}>
              <TextField label="제목" required maxLength={80} autoComplete="off" value={input.title} error={issues.title} readOnly={busy} onChange={(event) => change({ title: event.target.value })} />
              <Select label="분류" className="cms-category" options={categories} value={input.category} readOnly={busy} onValueChange={(category) => change({ category })} />
              <RichTextEditor label="본문" required rows={10} maxImageBytes={5 * 1024 * 1024} value={input.body} error={issues.body} readOnly={busy}
                helperText="이미지는 한 장에 5MB까지 넣을 수 있습니다. 넣은 뒤 ‘이미지 편집’에서 대체 텍스트를 적습니다."
                onValueChange={(body) => change({ body })} onUploadingChange={setUploading} onImageUpload={(file, { signal }) => api.upload(file, signal)} />
            </form>
            {tab === "read" && <ReaderView post={input} date={mode === "later" && at ? at : "게시 전"} />}
          </div>
        )}
        <div className="app-stack cms-side">
          {!published && (
            <section className="app-stack" aria-labelledby="cms-publish">
              <Heading as="h2" size="sm" id="cms-publish">게시</Heading>
              <RadioGroup label="게시 시점" value={mode} disabled={busy} onValueChange={(value) => { setMode(value as "now" | "later"); setIssues(({ scheduledAt: _, ...rest }) => rest); }}>
                <Radio value="now" label="지금 게시" />
                <Radio value="later" label="예약 게시" />
              </RadioGroup>
              {mode === "later" && <DateTimePicker label="예약 시각" required value={at} error={issues.scheduledAt} readOnly={busy} helperText={`예제 시각 ${showTime(now)} 이후로 정합니다.`} onValueChange={(next) => {
                setAt(next);
                afterPress.run(() => setIssues(({ scheduledAt: _, ...rest }) => rest));
              }} />}
              {failure && (
                <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={() => void run(failure.work as "draft" | "schedule")}>다시 시도</Button>}>
                  {failures[failure.work]} 못했습니다. {failure.message} 작성한 내용은 그대로 있습니다.
                </Alert>
              )}
              {uploading && <p className="app-note" role="status">이미지를 올린 뒤 저장하거나 게시할 수 있습니다.</p>}
              <div className="app-row">
                <Button type="submit" form="cms-form" loading={pending === "schedule"} disabled={blocked && pending !== "schedule"}>{mode === "now" ? "지금 게시" : status === "scheduled" ? "예약 변경" : "예약"}</Button>
                {status === "scheduled"
                  ? <Button key="cancel" variant="outline" color="secondary" disabled={blocked} onClick={() => setConfirming("cancel")}>예약 취소</Button>
                  : <Button key="draft" variant="outline" color="secondary" loading={pending === "draft"} disabled={blocked && pending !== "draft"} onClick={() => void run("draft")}>초안 저장</Button>}
              </div>
            </section>
          )}
          {post && (
            <section className="app-stack" aria-labelledby="cms-history">
              <Heading as="h2" size="sm" id="cms-history">이력</Heading>
              <Timeline items={post.events.map(({ id, at: time, by, text }) => ({ id, time: showTime(time), actor: by, title: text }))} />
            </section>
          )}
        </div>
      </div>
      <ConfirmAction open={confirming === "publish"} onClose={() => setConfirming(null)} title="지금 게시할까요?" confirmLabel="게시" onConfirm={() => send("publish")}>
        ‘{titleOf(input)}’ 공지가 독자에게 바로 보입니다. 게시한 뒤에는 이 화면에서 고칠 수 없습니다.
      </ConfirmAction>
      <ConfirmAction open={confirming === "cancel"} onClose={() => setConfirming(null)} title="예약을 취소할까요?" confirmLabel="예약 취소" cancelLabel="돌아가기" onConfirm={() => send("cancel")}>
        {post?.scheduledAt && showTime(post.scheduledAt)}에 게시하지 않고 초안으로 돌립니다. 작성한 내용은 남습니다.
      </ConfirmAction>
    </>
  );
}
