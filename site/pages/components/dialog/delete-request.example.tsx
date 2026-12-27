import * as React from "react";
import {
  Alert, Box, Button, Caption, Checkbox, CheckboxGroup, Dialog, DialogActions, DialogContent, DialogTitle, Switch, Text,
} from "@idenflu/idf-ui-react";

const projects = [
  { id: "logistics", name: "물류 센터 개선" },
  { id: "app", name: "모바일 앱 개편" },
  { id: "report", name: "분기 보고서" },
  { id: "guide", name: "운영 안내서" },
];
const allIds = projects.map((project) => project.id);

// 실제 앱에서는 서버에 삭제를 요청하는 코드로 바꿉니다.
const requestDelete = (fail: boolean) =>
  new Promise<void>((resolve, reject) => {
    setTimeout(() => (fail ? reject(new Error("delete failed")) : resolve()), 1500);
  });

export function DeleteProjectsExample() {
  const [remaining, setRemaining] = React.useState(allIds);
  const [selected, setSelected] = React.useState(["logistics", "app", "report"]);
  const [failNext, setFailNext] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [result, setResult] = React.useState("");
  const deleting = React.useRef(false);
  const cancelButton = React.useRef<HTMLButtonElement>(null);
  const resultText = React.useRef<HTMLParagraphElement>(null);
  const descriptionId = React.useId();
  // 창을 열 때의 선택입니다. 삭제한 뒤 선택을 비워도 창이 사라질 때까지 내용이 그대로 보입니다.
  const [targets, setTargets] = React.useState<typeof projects>([]);

  // 삭제가 끝나면 삭제 버튼을 누를 수 없으므로, 목록 앞의 결과 문구로 포커스를 옮깁니다.
  React.useEffect(() => {
    if (result) resultText.current?.focus();
  }, [result]);

  async function deleteSelected() {
    // 버튼이 로딩으로 바뀌기 전에 다시 눌러도 삭제는 한 번만 요청합니다.
    if (deleting.current) return;
    deleting.current = true;
    setPending(true);
    setFailed(false);
    try {
      await requestDelete(failNext);
      const next = remaining.filter((id) => !selected.includes(id));
      setRemaining(next);
      setSelected([]);
      setResult(`프로젝트 ${targets.length}건을 삭제했습니다. ${next.length}건이 남아 있습니다.`);
      setOpen(false);
    } catch {
      // 창과 선택을 그대로 두고 같은 창에서 다시 시도하게 합니다.
      setFailed(true);
      setFailNext(false);
    } finally {
      deleting.current = false;
      setPending(false);
    }
  }

  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <Switch
        label="첫 요청 실패시키기"
        checked={failNext}
        onChange={(event) => setFailNext(event.currentTarget.checked)}
      />
      <Text as="p" ref={resultText} tabIndex={-1}>
        {result || "삭제할 프로젝트를 선택하세요."}
      </Text>
      {remaining.length > 0 && (
        <CheckboxGroup label="프로젝트" value={selected} onValueChange={setSelected}>
          {projects.filter((project) => remaining.includes(project.id)).map((project) => (
            <Checkbox key={project.id} value={project.id} label={project.name} />
          ))}
        </CheckboxGroup>
      )}
      <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        <Button
          variant="outline"
          color="danger"
          disabled={selected.length === 0}
          onClick={() => {
            setTargets(projects.filter((project) => selected.includes(project.id)));
            setFailed(false);
            setOpen(true);
          }}
        >
          선택한 프로젝트 삭제
        </Button>
        {remaining.length < projects.length && (
          <Button
            variant="ghost"
            color="secondary"
            onClick={() => {
              setRemaining(allIds);
              setResult("프로젝트를 모두 다시 추가했습니다.");
            }}
          >
            예시 되돌리기
          </Button>
        )}
      </Box>
      {/* DialogTitle은 창의 이름으로 자동 연결됩니다. 요청 중에는 Escape로 닫지 않습니다. */}
      <Dialog
        size="sm"
        open={open}
        onOpenChange={(next) => {
          if (!pending) setOpen(next);
        }}
        initialFocusRef={cancelButton}
        aria-describedby={descriptionId}
      >
        <DialogTitle>
          {targets.length === 1
            ? `‘${targets[0].name}’ 프로젝트를 삭제할까요?`
            : `프로젝트 ${targets.length}건을 삭제할까요?`}
        </DialogTitle>
        <DialogContent>
          <Box display="grid" gap="var(--ids-space-03)">
            <Text as="p" id={descriptionId}>
              연결된 일정과 첨부 파일도 함께 삭제되며 되돌릴 수 없습니다.
            </Text>
            {targets.length > 1 && (
              <Caption as="p">{targets.map((project) => project.name).join(", ")}</Caption>
            )}
            {failed && (
              <Alert severity="danger" role="alert">
                서버에 연결할 수 없어 프로젝트 {targets.length}건을 삭제하지 못했습니다. 다시 시도해주세요.
              </Alert>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Caption role="status" style={{ marginInlineEnd: "auto" }}>
            {pending ? "삭제하고 있습니다." : ""}
          </Caption>
          <Button
            ref={cancelButton}
            variant="outline"
            color="secondary"
            disabled={pending}
            onClick={() => setOpen(false)}
          >
            취소
          </Button>
          <Button color="danger" loading={pending} onClick={deleteSelected}>
            {failed ? "다시 시도" : "삭제"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
