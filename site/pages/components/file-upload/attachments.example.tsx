import * as React from "react";
import { Alert, Box, Button, FileUpload, Switch, Text, type FileUploadAttachment } from "@idenflu/idf-ui-react";

// 서버에서 받은 첨부입니다. 파일명이 같아도 id로 구분하고, 크기를 모르면 size를 생략합니다.
const stored: FileUploadAttachment[] = [
  { id: "file-1", name: "계약서.pdf", size: 248_000, description: "11월 3일 올림" },
  { id: "file-2", name: "계약서.pdf", size: 312_000, description: "11월 5일 올림" },
  { id: "file-3", name: "현장 사진.png", description: "크기 정보 없음" },
];

// 실제 앱에서는 새 파일과 삭제할 첨부 ID를 서버에 보내는 코드로 바꿉니다.
const requestSave = (reject: boolean) =>
  new Promise<void>((resolve, fail) => {
    setTimeout(() => (reject ? fail(new Error("delete rejected")) : resolve()), 1200);
  });

export function AttachmentEditExample() {
  const [saved, setSaved] = React.useState(stored);
  const [deletedIds, setDeletedIds] = React.useState<string[]>([]);
  const [files, setFiles] = React.useState<File[]>([]);
  const [reject, setReject] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [rejections, setRejections] = React.useState(0);
  const input = React.useRef<HTMLInputElement>(null);
  const saveButton = React.useRef<HTMLButtonElement>(null);
  const nextId = React.useRef(stored.length + 1);

  // 삭제할 첨부는 저장하기 전까지 화면에서만 뺍니다. saved는 서버의 상태 그대로입니다.
  const attachments = saved.filter((item) => !deletedIds.includes(item.id));
  const changed = deletedIds.length > 0 || files.length > 0;

  // FileUpload는 포커스가 파일 입력에 있을 때 되돌린 첨부의 삭제 버튼으로 옮깁니다.
  const restore = () => {
    input.current?.focus();
    setDeletedIds([]);
  };

  // 저장이 끝나 파일 입력을 다시 쓸 수 있게 된 뒤에 되돌립니다.
  React.useEffect(() => {
    if (!rejections) return;
    // 저장하는 동안 다른 곳으로 옮긴 포커스는 그대로 둡니다.
    const active = document.activeElement;
    if (!active || active === document.body || active === saveButton.current) restore();
    else setDeletedIds([]);
  }, [rejections]);

  function cancel() {
    restore();
    setFiles([]);
    setError("");
    setNotice("변경을 취소했습니다. 저장된 첨부를 다시 표시합니다.");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !changed) return;
    // 파일 입력의 FormData에는 새 파일만 들어갑니다. 삭제할 첨부는 ID로 따로 보냅니다.
    const added = new FormData(event.currentTarget).getAll("attachments") as File[];
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await requestSave(reject && deletedIds.length > 0);
      const uploaded = added
        .filter((file) => file.name)
        .map((file) => ({ id: `file-${nextId.current++}`, name: file.name, size: file.size }));
      setNotice(`새 파일 ${uploaded.length}개를 저장하고 첨부 ${deletedIds.length}개를 삭제했습니다.`);
      setSaved([...attachments, ...uploaded]);
      setDeletedIds([]);
      setFiles([]);
    } catch {
      setError("서버가 첨부 삭제를 거부해 저장하지 않았습니다. 삭제하려던 첨부를 목록에 되돌렸고 새 파일은 그대로 두었습니다.");
      setReject(false);
      setRejections((count) => count + 1);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box as="form" onSubmit={save} display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <Switch label="삭제 요청 거부 재현" checked={reject} onChange={(event) => setReject(event.currentTarget.checked)} />
      <FileUpload
        ref={input}
        label="계약 첨부"
        name="attachments"
        multiple
        append
        invalidFileBehavior="keep"
        accept=".pdf,.png,.jpg,.jpeg,.txt"
        maxFiles={5}
        maxTotalSizeBytes={2 * 1024 * 1024}
        helperText="저장된 첨부를 포함해 5개, 합계 2MB까지 첨부할 수 있습니다. 크기를 알 수 없는 첨부는 합계에서 제외하고 서버가 다시 확인합니다."
        attachments={attachments}
        onAttachmentRemove={(item) => {
          setDeletedIds((ids) => [...ids, item.id]);
          setNotice(`${item.name} 파일을 저장할 때 삭제합니다.`);
        }}
        files={files}
        onFilesChange={setFiles}
        disabled={saving}
      />
      {error && <Alert severity="danger" role="alert">{error}</Alert>}
      <Text as="p" role="status">
        {notice || (changed ? `새 파일 ${files.length}개, 삭제 예정 ${deletedIds.length}개` : "바꾼 내용이 없습니다.")}
      </Text>
      <Box display="flex" flexWrap="wrap" justifyContent="flex-end" gap="var(--ids-space-02)">
        <Button variant="outline" color="secondary" disabled={saving} onClick={cancel}>변경 취소</Button>
        <Button ref={saveButton} type="submit" loading={saving}>저장</Button>
      </Box>
    </Box>
  );
}
