import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Grid, Segmented, Select, TextArea, TextField,
} from "@idenflu/idf-ui-react";

type ProjectDraft = { name: string; slug: string; team: string; description: string };
type DraftKey = keyof ProjectDraft;
type RequiredKey = "name" | "slug";
type DraftErrors = Partial<Record<RequiredKey, string>>;
type SaveOutcome = "success" | "failure";
type SaveStatus = "idle" | "saving" | "saved" | "failed";

const initialDraft: ProjectDraft = { name: "", slug: "", team: "design", description: "" };
const draftLabels: Record<DraftKey, string> = { name: "프로젝트명", slug: "프로젝트 주소", team: "담당 팀", description: "설명" };
const requiredKeys: readonly RequiredKey[] = ["name", "slug"];
const teamOptions = [
  { value: "design", label: "프로덕트 디자인" },
  { value: "platform", label: "플랫폼 개발" },
  { value: "brand", label: "브랜드 디자인" },
];
const saveOutcomes = [
  { value: "success", label: "저장 성공" },
  { value: "failure", label: "저장 실패" },
];

function validateDraft(draft: ProjectDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (!draft.name.trim()) errors.name = "프로젝트 이름을 입력해주세요.";
  const slug = draft.slug.trim();
  if (!slug) errors.slug = "프로젝트 주소를 입력해주세요.";
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.slug = "영문 소문자, 숫자와 하이픈으로 입력해주세요.";
  return errors;
}

// Compare every field with the saved values; restoring a value by hand clears the change.
const changedKeys = (draft: ProjectDraft, saved: ProjectDraft) =>
  (Object.keys(draft) as DraftKey[]).filter((key) => draft[key] !== saved[key]);

/** Stands in for the API. It answers after a delay with the outcome chosen above the example. */
function saveProject(draft: ProjectDraft, outcome: SaveOutcome, signal: AbortSignal) {
  return new Promise<ProjectDraft>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (outcome === "success") resolve(draft);
      else reject(new Error("일시적인 서버 오류입니다."));
    }, 800);
    signal.addEventListener("abort", () => { clearTimeout(timer); reject(new Error("요청 취소")); }, { once: true });
  });
}

export function SaveFormDemo() {
  const [outcome, setOutcome] = React.useState<SaveOutcome>("success");
  const [requests, setRequests] = React.useState(0);
  const [screen, setScreen] = React.useState<"form" | "list">("form");
  // saved is the comparison baseline: the initial values, then whatever the server accepted.
  const [saved, setSaved] = React.useState<ProjectDraft>(initialDraft);
  const [hasSaved, setHasSaved] = React.useState(false);
  const [draft, setDraft] = React.useState<ProjectDraft>(initialDraft);
  const [errors, setErrors] = React.useState<DraftErrors>({});
  const [status, setStatus] = React.useState<SaveStatus>("idle");
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const pending = React.useRef<AbortController | null>(null);
  const attempted = React.useRef(false);
  const lastFocus = React.useRef<HTMLElement | null>(null);
  const restoreFocus = React.useRef(false);
  const screenChanged = React.useRef(false);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepEditingButton = React.useRef<HTMLButtonElement>(null);
  const fieldRefs = { name: React.useRef<HTMLInputElement>(null), slug: React.useRef<HTMLInputElement>(null) };
  const ids = { name: React.useId(), slug: React.useId() };
  const formTitleId = React.useId();
  const summaryTitleId = React.useId();
  const dialogTitleId = React.useId();

  const changes = changedKeys(draft, saved);
  const dirty = changes.length > 0;
  const saving = status === "saving";
  const summary = requiredKeys.filter((key) => errors[key]);

  // Leaving the example cancels a save that is still waiting for its answer.
  React.useEffect(() => () => pending.current?.abort(), []);
  // A new screen starts at its heading. The first render keeps the reader's focus.
  React.useEffect(() => {
    if (!screenChanged.current) return;
    screenChanged.current = false;
    heading.current?.focus();
  }, [screen]);
  // Keep writing: the dialog returns focus to the button that opened it, then focus goes back to the field.
  React.useEffect(() => {
    if (confirmLeave || !restoreFocus.current) return;
    restoreFocus.current = false;
    const target = lastFocus.current?.isConnected ? lastFocus.current : fieldRefs.name.current;
    target?.focus();
  }, [confirmLeave]);

  const update = (key: DraftKey, value: string) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (status === "saved" || status === "failed") setStatus("idle");
    if (attempted.current) setErrors(validateDraft(next));
  };
  const focusField = (key: RequiredKey) => fieldRefs[key].current?.focus();
  const goTo = (next: "form" | "list") => {
    screenChanged.current = true;
    setScreen(next);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // A second click or Enter can arrive before the loading button renders. The ref ignores it.
    if (pending.current) return;
    attempted.current = true;
    const issues = validateDraft(draft);
    setErrors(issues);
    const first = requiredKeys.find((key) => issues[key]);
    if (first) { setStatus("idle"); focusField(first); return; }
    const request = new AbortController();
    pending.current = request;
    const sent = { ...draft, name: draft.name.trim(), slug: draft.slug.trim(), description: draft.description.trim() };
    setStatus("saving");
    setRequests((count) => count + 1);
    try {
      const accepted = await saveProject(sent, outcome, request.signal);
      if (request.signal.aborted) return;
      // The accepted values become the new baseline, so the change mark and the leave check clear.
      setSaved(accepted);
      setDraft(accepted);
      setHasSaved(true);
      attempted.current = false;
      setStatus("saved");
    } catch {
      // The fields keep the draft, so saving again retries the same values.
      if (!request.signal.aborted) setStatus("failed");
    } finally {
      if (pending.current === request) pending.current = null;
    }
  };

  const leave = () => {
    if (pending.current) return;
    if (dirty) { setConfirmLeave(true); return; }
    attempted.current = false;
    setErrors({});
    setStatus("idle");
    goTo("list");
  };
  // The work position is the last field, not the button that asked to leave.
  const rememberField = (event: React.FocusEvent<HTMLFormElement>) => {
    const target = event.target as HTMLElement;
    if (!(target instanceof HTMLButtonElement) || target.getAttribute("role") === "combobox") lastFocus.current = target;
  };
  const keepEditing = () => {
    restoreFocus.current = true;
    setConfirmLeave(false);
  };
  const discard = () => {
    attempted.current = false;
    setDraft(saved);
    setErrors({});
    setStatus("idle");
    setConfirmLeave(false);
    goTo("list");
  };

  return (
    <Box display="grid" gap="var(--ids-space-05)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="end" gap="var(--ids-space-03) var(--ids-space-06)">
        <Segmented label="다음 저장 응답" value={outcome} options={saveOutcomes} onValueChange={(value) => setOutcome(value as SaveOutcome)} />
        <p style={{ margin: 0, color: "var(--ids-text-secondary)" }}>서버가 받은 저장 요청 {requests}건</p>
      </Box>

      <Box display="grid" gap="var(--ids-space-05)" padding="var(--ids-space-05)"
        border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)" minWidth={0}>
        <Box as="nav" aria-label="예제 화면" display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
          <Button size="sm" disabled={saving} variant={screen === "list" ? "default" : "ghost"} aria-current={screen === "list" ? "page" : undefined}
            onClick={() => (screen === "form" ? leave() : undefined)}>
            프로젝트 목록
          </Button>
          <Button size="sm" variant={screen === "form" ? "default" : "ghost"} aria-current={screen === "form" ? "page" : undefined}
            onClick={() => (screen === "list" ? goTo("form") : undefined)}>
            {hasSaved ? "프로젝트 수정" : "프로젝트 등록"}
          </Button>
        </Box>

        {screen === "list" ? (
          <Box display="grid" gap="var(--ids-space-03)">
            <h3 ref={heading} tabIndex={-1} style={{ margin: 0 }}>프로젝트 목록</h3>
            <p style={{ margin: 0 }}>
              {hasSaved ? `저장된 프로젝트: ${saved.name} (${saved.slug})` : "아직 저장한 프로젝트가 없습니다. 폐기한 초안은 남지 않습니다."}
            </p>
            <div><Button variant="outline" onClick={() => goTo("form")}>{hasSaved ? "프로젝트 수정 열기" : "프로젝트 등록 열기"}</Button></div>
          </Box>
        ) : (
          <form noValidate aria-labelledby={formTitleId} aria-busy={saving || undefined} onSubmit={submit} onFocus={rememberField}
            style={{ display: "grid", gap: "var(--ids-space-05)", minWidth: 0 }}>
            <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-03)">
              <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
                <h3 ref={heading} id={formTitleId} tabIndex={-1} style={{ margin: 0 }}>{hasSaved ? "프로젝트 수정" : "프로젝트 등록"}</h3>
                {dirty && <Chip color="warning">저장하지 않은 변경</Chip>}
              </Box>
              <Button type="button" variant="outline" size="sm" disabled={saving} onClick={leave}>닫기</Button>
            </Box>
            <p role="status" style={{ margin: 0, color: "var(--ids-text-secondary)" }}>
              {dirty ? `변경한 항목: ${changes.map((key) => draftLabels[key]).join(", ")}` : hasSaved ? "저장한 내용과 같습니다." : "변경한 항목이 없습니다."}
            </p>

            {summary.length > 0 && (
              <Alert severity="danger" role="region" aria-labelledby={summaryTitleId}>
                <AlertTitle id={summaryTitleId}>{summary.length}개 항목을 확인해주세요</AlertTitle>
                <ul style={{ margin: "var(--ids-space-01) 0 0", paddingInlineStart: "var(--ids-space-05)" }}>
                  {summary.map((key) => (
                    <li key={key}>
                      <a href={`#${ids[key]}`} onClick={(event) => { event.preventDefault(); focusField(key); }}>{draftLabels[key]}</a> · {errors[key]}
                    </li>
                  ))}
                </ul>
              </Alert>
            )}

            <Grid container columns={{ xs: 1, sm: 2 }} gap="space-05">
              <TextField ref={fieldRefs.name} id={ids.name} label="프로젝트명" required maxLength={60} value={draft.name} readOnly={saving}
                error={errors.name} onChange={(event) => update("name", event.target.value)} />
              <TextField ref={fieldRefs.slug} id={ids.slug} label="프로젝트 주소" required value={draft.slug} readOnly={saving}
                helperText="영문 소문자, 숫자와 하이픈" error={errors.slug} onChange={(event) => update("slug", event.target.value)} />
              <Select label="담당 팀" options={teamOptions} value={draft.team} readOnly={saving} onValueChange={(value) => update("team", value)} />
              <Grid size="full">
                <TextArea label="설명" rows={3} maxLength={300} value={draft.description} readOnly={saving}
                  onChange={(event) => update("description", event.target.value)} />
              </Grid>
            </Grid>

            {status === "failed" && (
              <Alert severity="danger" role="alert">
                <AlertTitle>저장하지 못했습니다</AlertTitle>
                <AlertDescription>입력한 내용은 그대로 두었습니다. 다시 저장하면 같은 내용으로 재시도합니다.</AlertDescription>
              </Alert>
            )}
            <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
              <Button type="submit" loading={saving}>저장</Button>
              <p role="status" style={{ margin: 0, color: status === "saved" ? "var(--ids-success)" : "var(--ids-text-secondary)" }}>
                {saving ? "저장하는 중입니다." : status === "saved" ? "저장했습니다. 이후 변경은 저장한 내용과 비교합니다." : ""}
              </p>
            </Box>
          </form>
        )}
      </Box>

      <Dialog open={confirmLeave} onOpenChange={(open) => { if (!open) keepEditing(); }} initialFocusRef={keepEditingButton} aria-labelledby={dialogTitleId}>
        <DialogTitle id={dialogTitleId}>저장하지 않은 변경이 있습니다</DialogTitle>
        <DialogContent>
          <p style={{ margin: 0 }}>
            {changes.map((key) => draftLabels[key]).join(", ")} 항목을 변경했습니다. 변경을 폐기하면 마지막으로 저장한 내용으로 돌아갑니다.
          </p>
        </DialogContent>
        <DialogActions>
          <Button variant="outline" color="danger" onClick={discard}>변경 폐기</Button>
          <Button ref={keepEditingButton} onClick={keepEditing}>계속 작성</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
