import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Box, Button, Chip, Grid, List, ListItem, TextArea, TextField } from "@idenflu/idf-ui-react";

type Notice = { title: string; body: string };
type SaveNotice = (notice: Notice, signal: AbortSignal) => Promise<void>;
type SaveStatus = "idle" | "saving" | "saved" | "failed";
type SaveRequest = { id: number; title: string; state: "pending" | "success" | "error"; respond: (ok: boolean) => void };

const textValue = (data: FormData, key: string) => String(data.get(key) ?? "").trim();

/**
 * Holds each save until the reader answers it and keeps every request that arrives. Like a
 * request the server has already received, it still answers after the screen stops waiting.
 */
function useMockSaveServer() {
  const [requests, setRequests] = React.useState<readonly SaveRequest[]>([]);
  const nextId = React.useRef(1);
  const saveNotice = React.useCallback<SaveNotice>(
    (notice) =>
      new Promise((resolve, reject) => {
        const id = nextId.current++;
        const respond = (ok: boolean) => {
          setRequests((list) => list.map((request): SaveRequest => (request.id === id ? { ...request, state: ok ? "success" : "error" } : request)));
          if (ok) resolve();
          else reject(new Error("공지를 저장하지 못했습니다."));
        };
        setRequests((list) => [...list, { id, title: notice.title, state: "pending", respond }]);
      }),
    []
  );
  return { requests, saveNotice };
}

/** The app side: one save at a time, applied only while this screen still waits for it. */
function NoticeForm({ save }: { save: SaveNotice }) {
  const [status, setStatus] = React.useState<SaveStatus>("idle");
  const [titleError, setTitleError] = React.useState("");
  const title = React.useRef<HTMLInputElement>(null);
  const pending = React.useRef<AbortController | null>(null);
  // Leaving the screen stops waiting, so a late response cannot update it.
  React.useEffect(() => () => pending.current?.abort(), []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // A second click or Enter can arrive before the loading button renders. The ref ignores it.
    if (pending.current) return;
    const data = new FormData(event.currentTarget);
    const notice = { title: textValue(data, "title"), body: textValue(data, "body") };
    if (!notice.title) {
      setTitleError("공지 제목을 입력해주세요.");
      title.current?.focus();
      return;
    }
    const request = new AbortController();
    pending.current = request;
    setStatus("saving");
    try {
      await save(notice, request.signal);
      if (!request.signal.aborted) setStatus("saved");
    } catch {
      // The fields keep their values, so saving again retries the same notice.
      if (!request.signal.aborted) setStatus("failed");
    } finally {
      if (pending.current === request) pending.current = null;
    }
  };
  const reset = () => {
    pending.current?.abort();
    pending.current = null;
    setStatus("idle");
    setTitleError("");
  };
  const edited = (event: React.FormEvent<HTMLFormElement>) => {
    if (status === "saved") setStatus("idle");
    if (titleError && textValue(new FormData(event.currentTarget), "title")) setTitleError("");
  };
  // While saving, the fields are read-only rather than disabled: they keep focus and still match what was sent.
  const saving = status === "saving";

  return (
    <form noValidate aria-busy={saving || undefined} onSubmit={submit} onReset={reset} onInput={edited}
      style={{ display: "grid", gap: "var(--ids-space-05)", minWidth: 0 }}>
      <TextField ref={title} label="공지 제목" name="title" required defaultValue="정기 점검 안내" readOnly={saving} error={titleError || undefined} />
      <TextArea label="공지 내용" name="body" rows={3} defaultValue="12월 27일 오전 2시부터 4시까지 서비스를 점검합니다." readOnly={saving} />
      {status === "failed" && (
        <Alert severity="danger" role="alert">
          <AlertTitle>공지를 저장하지 못했습니다</AlertTitle>
          <AlertDescription>입력한 내용은 그대로 두었습니다. 다시 저장해주세요.</AlertDescription>
        </Alert>
      )}
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
        <Button type="submit" loading={saving}>공지 저장</Button>
        <Button type="reset" variant="outline">초기화</Button>
      </Box>
      <p role="status" style={{ margin: 0, color: saving ? "var(--ids-text-secondary)" : "var(--ids-success)" }}>
        {saving ? "공지를 저장하는 중입니다." : status === "saved" ? "공지를 저장했습니다." : ""}
      </p>
    </form>
  );
}

function SaveServerQueue({ requests }: { requests: readonly SaveRequest[] }) {
  const list = React.useRef<HTMLUListElement>(null);
  const answer = (request: SaveRequest, ok: boolean) => {
    request.respond(ok);
    // The answered row loses its buttons. Keep keyboard focus in the queue.
    requestAnimationFrame(() => (list.current?.querySelector("button") ?? list.current)?.focus());
  };
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0} style={{ alignContent: "start" }}>
      <h3 style={{ margin: 0 }}>모의 서버</h3>
      <p style={{ margin: 0, color: "var(--ids-text-secondary)" }}>서버가 받은 저장 요청 {requests.length}건</p>
      {requests.length > 0 && (
        <List ref={list} tabIndex={-1} aria-label="모의 서버 저장 요청">
          {requests.map((request) => (
            <ListItem key={request.id}>
              <span>
                저장 요청 {request.id} · {request.title}
              </span>
              {request.state === "pending" ? (
                <Box as="span" display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
                  <Button size="sm" variant="outline" aria-label={`저장 요청 ${request.id} 성공 응답`} onClick={() => answer(request, true)}>
                    성공 응답
                  </Button>
                  <Button size="sm" variant="outline" color="danger" aria-label={`저장 요청 ${request.id} 실패 응답`} onClick={() => answer(request, false)}>
                    실패 응답
                  </Button>
                </Box>
              ) : (
                <Chip color={request.state === "success" ? "success" : "danger"}>{request.state === "success" ? "성공 응답 보냄" : "실패 응답 보냄"}</Chip>
              )}
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
}

/** Duplicate submissions, a failed save and late responses, with the server answers chosen by hand. */
export function SavePendingExample() {
  const server = useMockSaveServer();
  const [open, setOpen] = React.useState(true);
  return (
    <Grid container columns={{ xs: 1, md: 2 }} gap={24} alignItems="start">
      <Box display="grid" gap="var(--ids-space-05)" minWidth={0}>
        <div>
          <Button size="sm" variant="outline" onClick={() => setOpen((value) => !value)}>
            {open ? "저장 화면 닫기" : "저장 화면 열기"}
          </Button>
        </div>
        {open ? (
          <NoticeForm save={server.saveNotice} />
        ) : (
          <p style={{ margin: 0, color: "var(--ids-text-secondary)" }}>저장 화면을 닫았습니다. 다른 화면으로 이동한 경우처럼 대기 중인 저장의 응답은 반영하지 않습니다.</p>
        )}
      </Box>
      <SaveServerQueue requests={server.requests} />
    </Grid>
  );
}
