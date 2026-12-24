import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Chip, Button, Grid, List, ListItem, TextArea, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../../components/Section";
import { textValue } from "../shared";

type Notice = { title: string; body: string };
type SaveNotice = (notice: Notice, signal: AbortSignal) => Promise<void>;
type SaveStatus = "idle" | "saving" | "saved" | "failed";
type SaveRequest = { id: number; title: string; state: "pending" | "success" | "error"; respond: (ok: boolean) => void };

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
    <form noValidate className="react-pattern-form" aria-busy={saving || undefined} onSubmit={submit} onReset={reset} onInput={edited}>
      <TextField ref={title} label="공지 제목" name="title" required defaultValue="정기 점검 안내" readOnly={saving} error={titleError || undefined} />
      <TextArea label="공지 내용" name="body" rows={3} defaultValue="12월 27일 오전 2시부터 4시까지 서비스를 점검합니다." readOnly={saving} />
      {status === "failed" && (
        <Alert severity="danger" role="alert">
          <AlertTitle>공지를 저장하지 못했습니다</AlertTitle>
          <AlertDescription>입력한 내용은 그대로 두었습니다. 다시 저장해주세요.</AlertDescription>
        </Alert>
      )}
      <div className="form-pattern-actions">
        <Button type="submit" loading={saving}>공지 저장</Button>
        <Button type="reset" variant="outline">초기화</Button>
      </div>
      <p className="form-pattern-result" role="status" style={saving ? { color: "var(--ids-text-secondary)" } : undefined}>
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
    <div className="site-stack">
      <h3 className="site-example-title" style={{ margin: 0 }}>모의 서버</h3>
      <p className="component-helper">서버가 받은 저장 요청 {requests.length}건</p>
      {requests.length > 0 && (
        <List ref={list} tabIndex={-1} aria-label="모의 서버 저장 요청">
          {requests.map((request) => (
            <ListItem key={request.id}>
              <span>
                저장 요청 {request.id} · {request.title}
              </span>
              {request.state === "pending" ? (
                <span className="site-row">
                  <Button size="sm" variant="outline" aria-label={`저장 요청 ${request.id} 성공 응답`} onClick={() => answer(request, true)}>
                    성공 응답
                  </Button>
                  <Button size="sm" variant="outline" color="danger" aria-label={`저장 요청 ${request.id} 실패 응답`} onClick={() => answer(request, false)}>
                    실패 응답
                  </Button>
                </span>
              ) : (
                <Chip color={request.state === "success" ? "success" : "danger"}>{request.state === "success" ? "성공 응답 보냄" : "실패 응답 보냄"}</Chip>
              )}
            </ListItem>
          ))}
        </List>
      )}
    </div>
  );
}

/** Duplicate submissions, a failed save and late responses, with the server answers chosen by hand. */
export function SavePendingDemo() {
  const server = useMockSaveServer();
  const [open, setOpen] = React.useState(true);
  return (
    <Section
      id="form-save-pending"
      numbered={false}
      title="저장 중 상태와 중복 제출"
      description="공지 저장을 두 번 누르거나 Enter를 연달아 눌러도 저장 요청은 한 번만 보냅니다. 저장하는 동안 입력은 읽기 전용이 되고, 모의 서버의 응답으로 실패 뒤 재시도와 늦은 응답을 확인합니다."
    >
      <Grid container columns={{ xs: 1, md: 2 }} gap={24} alignItems="start">
        <div className="site-stack">
          <div>
            <Button size="sm" variant="outline" onClick={() => setOpen((value) => !value)}>
              {open ? "저장 화면 닫기" : "저장 화면 열기"}
            </Button>
          </div>
          {open ? (
            <NoticeForm save={server.saveNotice} />
          ) : (
            <p className="component-helper">저장 화면을 닫았습니다. 다른 화면으로 이동한 경우처럼 대기 중인 저장의 응답은 반영하지 않습니다.</p>
          )}
        </div>
        <SaveServerQueue requests={server.requests} />
      </Grid>
      <ul className="site-stack">
        <li>앱은 처리 중인 요청을 ref에 기억해 버튼이 다시 렌더링되기 전에 들어온 두 번째 클릭이나 Enter를 무시합니다. 초기화하거나 화면을 떠나면 요청을 취소해 늦은 응답이 화면을 바꾸지 않게 합니다.</li>
        <li>Button의 loading은 스피너와 aria-busy를 표시하고 버튼을 비활성화합니다. 저장하는 동안 입력은 비활성 대신 읽기 전용으로 바꿔 포커스와 보낸 값을 유지합니다.</li>
        <li>서버는 네트워크 재시도나 다른 탭에서 같은 저장이 다시 도착해도 한 번만 처리하도록 요청 키(Idempotency-Key)나 고유 제약으로 중복을 막습니다.</li>
      </ul>
    </Section>
  );
}
