import * as React from "react";
import {
  Alert, AlertTitle, Box, Button, ConfirmDialog, FileUpload, Progress, Switch,
} from "@idenflu/idf-ui-react";

type FileStatus = "saved" | "ready" | "uploading" | "failed" | "canceled";
type Attachment = {
  id: string; status: FileStatus;
  progress: number; attempts: number; speed: number; file: File;
};
type Excluded = { name: string; reason: string };

const allowedExtensions = [".pdf", ".png", ".jpg", ".jpeg", ".txt"];
const maxFileBytes = 5 * 1024 * 1024;
const maxFiles = 6;
const textFile = (name: string, text: string) =>
  new File([text + "\n"], name, { type: "text/plain;charset=utf-8" });

function initialFiles(): Attachment[] {
  return [
    textFile("요구사항 정의서.txt", "첨부 자료는 파일별로 취소하고 다시 전송할 수 있어야 합니다."),
    textFile("화면 설계.txt", "전송 목록과 저장된 파일을 구분하고 항목마다 가능한 동작을 표시합니다."),
  ].map((file, index) => ({
    id: `saved-${index + 1}`, file, status: "saved", progress: 100, attempts: 0, speed: 0,
  }));
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Checks one file against the rules and the files already listed. An empty string accepts it. */
function excludeReason(file: File, listed: readonly Attachment[]) {
  const name = file.name.toLowerCase();
  if (!allowedExtensions.some((extension) => name.endsWith(extension))) return "PDF, PNG, JPG, TXT 형식만 첨부할 수 있습니다.";
  if (file.size > maxFileBytes) return `파일당 5MB까지 첨부할 수 있습니다. 이 파일은 ${formatSize(file.size)}입니다.`;
  // Same name means the same attachment. Delete the listed one first to upload a new version.
  if (listed.some((item) => item.file.name === file.name)) return "같은 이름의 파일이 이미 목록에 있습니다.";
  if (listed.length >= maxFiles) return `파일은 최대 ${maxFiles}개까지 첨부할 수 있습니다.`;
  return "";
}

/** Local files for trying every rule at once. Nothing is sent anywhere. */
function sampleFiles() {
  return [
    textFile("회의록.txt", "첨부 자료 검토 회의 — 파일 이름과 크기 제한을 확인했습니다."),
    textFile("전송 실패 재현.txt", "첫 번째 전송이 중단된 뒤 다시 시도한 파일입니다."),
    textFile("현장 사진.txt", "촬영 목록 — 출입구, 안내 데스크, 회의실"),
    new File([new Uint8Array(maxFileBytes + 1)], "용량 초과.txt"),
    new File(["예제"], "지원하지 않는 형식.csv"),
    initialFiles()[0].file,
  ];
}

function statusText(item: Attachment) {
  switch (item.status) {
    case "saved": return "저장됨";
    case "ready": return "전송 대기";
    case "uploading": return `전송 중 ${item.progress}%`;
    case "failed": return "전송 실패 · 연결이 끊겨 전송하지 못했습니다";
    case "canceled": return "전송 취소됨";
  }
}

// 실제 앱에서는 서버에 삭제를 요청하는 코드로 바꿉니다.
const requestDelete = (fail: boolean) =>
  new Promise<void>((resolve, reject) => {
    setTimeout(() => (fail ? reject(new Error("delete failed")) : resolve()), 800);
  });

function download(item: Attachment) {
  const url = URL.createObjectURL(item.file);
  const link = document.createElement("a");
  link.href = url;
  link.download = item.file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function FilesDemo() {
  const [items, setItems] = React.useState<readonly Attachment[]>(initialFiles);
  const [excluded, setExcluded] = React.useState<readonly Excluded[]>([]);
  const [notice, setNotice] = React.useState("");
  // The file is kept after closing, so its name stays while the dialog fades out.
  const [deleting, setDeleting] = React.useState<Attachment | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deletePending, setDeletePending] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState("");
  const [failDelete, setFailDelete] = React.useState(false);
  const nextId = React.useRef(1);
  const container = React.useRef<HTMLDivElement>(null);
  const picker = React.useRef<HTMLInputElement>(null);
  const focusAfter = React.useRef<string | null>(null);
  const headingId = React.useId();

  const saved = items.filter((item) => item.status === "saved");
  const queue = items.filter((item) => item.status !== "saved");
  const ready = queue.filter((item) => item.status === "ready");
  const uploading = queue.some((item) => item.status === "uploading");
  const failed = queue.filter((item) => item.status === "failed").length;

  // One timer moves every running upload. Cancelling or failing one file leaves the others running.
  React.useEffect(() => {
    if (!uploading) return;
    const timer = setInterval(() => {
      setItems((list) => list.map((item) => {
        if (item.status !== "uploading") return item;
        const progress = Math.min(100, item.progress + item.speed);
        // A file with 실패 in its name loses the connection at 60% on its first attempt only.
        if (item.file.name.includes("실패") && item.attempts === 1 && progress >= 60) return { ...item, status: "failed", progress: 60 };
        return progress === 100 ? { ...item, status: "saved", progress } : { ...item, progress };
      }));
    }, 200);
    return () => clearInterval(timer);
  }, [uploading]);
  // A row's buttons change with its state. Focus the row's first button, or the picker when it is gone.
  React.useEffect(() => {
    const id = focusAfter.current;
    if (id == null) return;
    focusAfter.current = null;
    const row = id ? container.current?.querySelector<HTMLElement>(`[data-file-id="${id}"]`) : null;
    (row?.querySelector<HTMLElement>("button") ?? picker.current)?.focus();
  });

  const add = (picked: readonly File[]) => {
    const next = [...items];
    const skipped: Excluded[] = [];
    for (const file of picked) {
      const reason = excludeReason(file, next);
      if (reason) skipped.push({ name: file.name, reason });
      else next.push({ id: `file-${nextId.current}`, status: "ready", progress: 0, attempts: 0, speed: [12, 8, 6][nextId.current++ % 3], file });
    }
    setItems(next);
    setExcluded(skipped);
    setNotice(`${next.length - items.length}개를 전송 목록에 추가했습니다.${skipped.length ? ` ${skipped.length}개는 제외했습니다.` : ""}`);
  };
  const patch = (id: string, change: Partial<Attachment>) =>
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));
  const startAll = () =>
    setItems((list) => list.map((item) => (item.status === "ready" ? { ...item, status: "uploading", progress: 0, attempts: item.attempts + 1 } : item)));
  const cancel = (item: Attachment) => { focusAfter.current = item.id; patch(item.id, { status: "canceled" }); };
  const retry = (item: Attachment) => { focusAfter.current = item.id; patch(item.id, { status: "uploading", progress: 0, attempts: item.attempts + 1 }); };
  /** Removes a row and focuses the next row in the same list, or the previous one. */
  const removeRow = (item: Attachment, list: readonly Attachment[]) => {
    const index = list.findIndex((entry) => entry.id === item.id);
    focusAfter.current = (list[index + 1] ?? list[index - 1])?.id ?? "";
    setItems((current) => current.filter((entry) => entry.id !== item.id));
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletePending(true);
    setDeleteError("");
    try {
      await requestDelete(failDelete);
      removeRow(deleting, saved);
      setNotice(`${deleting.file.name} 파일을 삭제했습니다.`);
      setConfirmOpen(false);
    } catch {
      setDeleteError("서버에 연결할 수 없어 파일을 삭제하지 못했습니다. 다시 시도해주세요.");
      setFailDelete(false);
    } finally {
      setDeletePending(false);
    }
  };

  const row = (item: Attachment, list: readonly Attachment[]) => (
    <Box as="li" key={item.id} data-file-id={item.id} display="grid" gap="var(--ids-space-02)" paddingBlock="var(--ids-space-03)"
      style={{ borderBottom: "1px solid var(--ids-border)" }}>
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-02) var(--ids-space-04)">
        <Box display="grid" minWidth={0} flex="1 1 12rem">
          <strong style={{ overflowWrap: "anywhere" }}>{item.file.name}</strong>
          <span style={{ color: item.status === "failed" ? "var(--ids-text-danger)" : "var(--ids-text-secondary)" }}>
            {formatSize(item.file.size)} · {statusText(item)}
          </span>
        </Box>
        <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
          {item.status === "saved" && <>
            <Button size="sm" variant="outline" aria-label={`${item.file.name} 다운로드`} onClick={() => download(item)}>다운로드</Button>
            <Button size="sm" variant="outline" color="danger" aria-label={`${item.file.name} 삭제`} onClick={() => { setDeleting(item); setDeleteError(""); setConfirmOpen(true); }}>삭제</Button>
          </>}
          {item.status === "uploading" && (
            <Button size="sm" variant="outline" aria-label={`${item.file.name} 전송 취소`} onClick={() => cancel(item)}>취소</Button>
          )}
          {(item.status === "failed" || item.status === "canceled") && (
            <Button size="sm" variant="outline" aria-label={`${item.file.name} 재시도`} onClick={() => retry(item)}>재시도</Button>
          )}
          {item.status !== "saved" && item.status !== "uploading" && (
            <Button size="sm" variant="ghost" aria-label={`${item.file.name} 목록에서 제거`} onClick={() => removeRow(item, list)}>제거</Button>
          )}
        </Box>
      </Box>
      {(item.status === "uploading" || item.status === "failed" || item.status === "canceled") && (
        <Progress value={item.progress} max={100} aria-label={`${item.file.name} 전송률`} color={item.status === "failed" ? "danger" : "info"} />
      )}
    </Box>
  );

  return (
    <Box ref={container} display="grid" gap="var(--ids-space-05)" minWidth={0}>
      <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
        {/* The field only picks files. The app checks each file, so one bad file does not reject the rest. */}
        <FileUpload ref={picker} label="첨부 파일 추가" multiple files={[]} onFilesChange={add}
          helperText={`PDF, PNG, JPG, TXT · 파일당 5MB · 최대 ${maxFiles}개. 같은 이름의 파일은 추가하지 않습니다.`} />
        <div><Button variant="outline" onClick={() => add(sampleFiles())}>예제 파일 추가</Button></div>
        <p role="status" style={{ margin: 0, color: "var(--ids-text-secondary)" }}>{notice}</p>
        {excluded.length > 0 && (
          <Alert severity="warning">
            <AlertTitle>{excluded.length}개 파일을 제외했습니다</AlertTitle>
            <ul style={{ margin: "var(--ids-space-01) 0 0", paddingInlineStart: "var(--ids-space-05)" }}>
              {excluded.map((entry, index) => <li key={`${entry.name}-${index}`} style={{ overflowWrap: "anywhere" }}>{entry.name} · {entry.reason}</li>)}
            </ul>
          </Alert>
        )}
      </Box>

      <Box as="section" aria-labelledby={`${headingId}-queue`} display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-02)">
          <h3 id={`${headingId}-queue`} style={{ margin: 0 }}>전송 목록 {queue.length}개</h3>
          <Button disabled={!ready.length} onClick={startAll}>전송 시작</Button>
        </Box>
        <p role="status" style={{ margin: 0, color: "var(--ids-text-secondary)" }}>
          {queue.length ? `대기 ${ready.length}개 · 전송 중 ${queue.filter((item) => item.status === "uploading").length}개 · 실패 ${failed}개` : "전송할 파일이 없습니다."}
        </p>
        {queue.length > 0 && (
          <Box as="ul" margin={0} padding={0} style={{ listStyle: "none" }} aria-label="전송 목록">
            {queue.map((item) => row(item, queue))}
          </Box>
        )}
      </Box>

      <Box as="section" aria-labelledby={`${headingId}-saved`} display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <h3 id={`${headingId}-saved`} style={{ margin: 0 }}>저장된 파일 {saved.length}개</h3>
        <Switch label="삭제 요청 실패 재현" checked={failDelete} onChange={(event) => setFailDelete(event.currentTarget.checked)} />
        {saved.length ? (
          <Box as="ul" margin={0} padding={0} style={{ listStyle: "none" }} aria-label="저장된 파일">
            {saved.map((item) => row(item, saved))}
          </Box>
        ) : <p style={{ margin: 0, color: "var(--ids-text-secondary)" }}>저장된 파일이 없습니다.</p>}
      </Box>

      <ConfirmDialog
        destructive
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="파일을 삭제할까요?"
        description={<p style={{ margin: 0, overflowWrap: "anywhere" }}>‘{deleting?.file.name}’ 파일을 첨부에서 삭제합니다. 삭제한 파일은 되돌릴 수 없습니다.</p>}
        confirmLabel="삭제"
        pendingLabel="파일을 삭제하고 있습니다."
        pending={deletePending}
        error={deleteError}
        onConfirm={confirmDelete}
      />
    </Box>
  );
}
