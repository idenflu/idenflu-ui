import * as React from "react";
import {
  Alert, Box, Button, Caption, ConfirmDialog, DateRangePicker, Drawer, DrawerActions, DrawerContent, DrawerTitle, NumberField, Select, TextArea, TextField,
} from "@idenflu/idf-ui-react";
import { planPeople, planPhases, planStatuses, type PlanField, type PlanStatus, type PlanTask, type PlanUser } from "./data";
import { changedPatch, editableFields, ownerName, planOptions, planValues, settlePatch, unfinishedBefore, type PlanValues } from "./rules";

export const emptyPlanValues: PlanValues = { title: "", phase: "plan", status: "todo", owner: null, start: null, end: null, progress: 0, note: "" };

/** task가 null이면 새 작업을 등록합니다. 여는 동안 key를 바꾸지 않아야 입력이 유지됩니다. */
export function PlanTaskDrawer({ task, latest, tasks, user, saving, failure, onSave, onReload, onHistory, onClose }: {
  /** 편집을 시작한 작업입니다. 다른 편집자가 저장해도 바꾸지 않아야 충돌을 찾습니다. */
  task: PlanTask | null;
  /** 지금 서버의 작업입니다. */
  latest: PlanTask | null;
  tasks: readonly PlanTask[]; user: PlanUser; saving: boolean; failure: string;
  onSave: (values: PlanValues) => void;
  onReload: () => void;
  onHistory: () => void;
  onClose: () => void;
}) {
  const start = task ? planValues(task) : emptyPlanValues;
  const [values, setValues] = React.useState(start);
  const [errors, setErrors] = React.useState<{ title?: string; period?: string }>({});
  const [leaving, setLeaving] = React.useState(false);
  const titleInput = React.useRef<HTMLInputElement>(null), startInput = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  const allowed = task ? editableFields(task, user) : editableFields({ owner: null }, { ...user, role: "manager" });
  const locked = (name: PlanField) => saving || !allowed.includes(name);
  const dirty = Object.keys(changedPatch(start, values)).length > 0;
  const outdated = !!task && !!latest && latest.version !== task.version;
  const change = (patch: Partial<PlanValues>) => {
    setValues((current) => ({ ...current, ...(("status" in patch || "progress" in patch) ? settlePatch(current, patch) : patch) } as PlanValues));
    setErrors((current) => ({ title: "title" in patch ? undefined : current.title, period: "start" in patch ? undefined : current.period }));
  };
  const close = () => { if (saving) return; if (dirty) setLeaving(true); else onClose(); };
  React.useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next = {
      title: values.title.trim() ? undefined : "작업 이름을 입력하세요.",
      period: values.start && values.end && values.end < values.start ? "종료일은 시작일보다 빠를 수 없습니다." : undefined,
    };
    setErrors(next);
    // 읽을 수 없는 날짜와 범위를 벗어난 숫자는 필드가 직접 이유를 표시합니다.
    const invalid = (event.currentTarget as HTMLFormElement).querySelector<HTMLElement>("input:invalid, textarea:invalid");
    if (next.title) titleInput.current?.focus();
    else if (next.period) startInput.current?.focus();
    else if (invalid) invalid.focus();
    else onSave({ ...values, title: values.title.trim() });
  };
  const waiting = task ? unfinishedBefore(task, tasks) : [];
  const before = task ? tasks.filter(({ id }) => task.dependsOn.includes(id)) : [];
  return (
    <>
      <Drawer open closeOnBackdrop={!dirty} onOpenChange={(open) => { if (!open) close(); }}>
        <DrawerTitle>{task ? task.title : "작업 추가"}</DrawerTitle>
        <DrawerContent>
          <Box as="form" id={formId} noValidate onSubmit={submit} display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
            {task && !allowed.length && <Alert severity="info">읽기만 할 수 있습니다. 변경이 필요하면 {task.owner ? `담당자 ${ownerName(task.owner)} 님` : "프로젝트 관리자"}에게 요청하세요.</Alert>}
            {task && allowed.length > 0 && !allowed.includes("title") && <Caption as="p" style={{ margin: 0 }}>담당자는 상태, 진행률과 메모를 바꿀 수 있습니다.</Caption>}
            {outdated && (
              <Alert severity="warning" role="status" action={<Button size="sm" variant="outline" color="secondary" disabled={saving} onClick={onReload}>최신 값 불러오기</Button>}>
                다른 편집자가 이 작업을 바꿨습니다. {dirty ? "입력한 내용은 그대로 있으며, 저장할 때 비교합니다." : "최신 값을 불러와 이어서 확인하세요."}
              </Alert>
            )}
            {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
            <TextField ref={titleInput} label="작업 이름" required={!locked("title")} readOnly={locked("title")} value={values.title} error={errors.title} onChange={(event) => change({ title: event.target.value })} />
            <Select label="단계" readOnly={locked("phase")} options={planOptions(planPhases)} value={values.phase} onValueChange={(phase) => change({ phase })} />
            <Select label="담당자" readOnly={locked("owner")} options={planOptions(planPeople)} emptyOptionLabel="담당자 없음" value={values.owner ?? ""} onValueChange={(owner) => change({ owner: owner || null })} />
            <Select label="상태" readOnly={locked("status")} value={values.status} onValueChange={(status) => change({ status: status as PlanStatus })}
              options={planOptions(planStatuses).map((option) => ({ ...option, disabled: option.value === "done" && values.status !== "done" && waiting.length > 0 }))}
              helperText={waiting.length ? `완료하려면 먼저 끝나야 합니다: ${waiting.map(({ title }) => title).join(", ")}` : "완료로 바꾸면 진행률이 100%, 할 일로 바꾸면 0%가 됩니다."} />
            <NumberField label="진행률" unit="%" min="0" max={waiting.length ? "99" : "100"} step="5" decimals={0} readOnly={locked("progress")} value={String(values.progress)}
              onValueChange={(progress) => { if (progress !== null) change({ progress: Number(progress) }); }} />
            <DateRangePicker ref={startInput} label="기간" readOnly={locked("start")} value={[values.start, values.end]} error={errors.period} onValueChange={([from, to]) => change({ start: from, end: to })} />
            <TextArea label="메모" rows={3} readOnly={locked("note")} value={values.note} onChange={(event) => change({ note: event.target.value })} />
            {before.length > 0 && <Caption as="p" style={{ margin: 0 }}>선행 작업: {before.map(({ title, status }) => `${title}(${planStatuses[status]})`).join(", ")}</Caption>}
          </Box>
        </DrawerContent>
        <DrawerActions>
          {task && <Button variant="ghost" color="secondary" disabled={saving || dirty} style={{ marginInlineEnd: "auto" }} onClick={onHistory}>변경 이력</Button>}
          <Button variant="outline" color="secondary" disabled={saving} onClick={close}>{allowed.length ? "취소" : "닫기"}</Button>
          {allowed.length > 0 && <Button type="submit" form={formId} loading={saving} disabled={!dirty}>{task ? "저장" : "추가"}</Button>}
        </DrawerActions>
      </Drawer>
      <ConfirmDialog open={leaving} title="입력한 내용을 버릴까요?" description="저장하지 않은 변경이 있습니다." confirmLabel="변경 버리기" cancelLabel="계속 수정" destructive
        onConfirm={() => { setLeaving(false); onClose(); }} onOpenChange={(open) => { if (!open) setLeaving(false); }} />
    </>
  );
}
