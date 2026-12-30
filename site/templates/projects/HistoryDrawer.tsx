import * as React from "react";
import {
  Alert, Box, Button, Caption, Checkbox, CheckboxGroup, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, DrawerActions, DrawerContent, DrawerTitle,
  EmptyState, Spinner, Timeline,
} from "@idenflu/idf-ui-react";
import type { PlanChange } from "./api";
import { type PlanPatch, type PlanTask, type PlanUser } from "./data";
import { editableFields, pickFields, planItems, sameItem, type PlanItem } from "./rules";

const historyTime = (at: string) => new Date(at).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
const historyPage = 20;

/** 이 기록 전의 값으로 돌릴 수 있는 항목입니다. 지금 값과 같거나 권한이 없는 항목은 뺍니다. */
export const restorableItems = (change: PlanChange, task: PlanTask | undefined, user: PlanUser) => {
  if (!task) return [];
  const allowed = editableFields(task, user);
  return planItems.filter(({ key, fields }) => change.items.includes(key) && fields.every((name) => allowed.includes(name)) && !sameItem(fields, change.from, task));
};

export function PlanHistoryDrawer({ open, taskId, tasks, user, load, onShowAll, onRestore, onClose }: {
  open: boolean;
  /** null이면 프로젝트 전체의 이력입니다. */
  taskId: string | null;
  tasks: readonly PlanTask[]; user: PlanUser;
  load: () => Promise<PlanChange[]>;
  onShowAll: () => void;
  onRestore: (task: PlanTask, patch: PlanPatch) => void;
  onClose: () => void;
}) {
  const [state, setState] = React.useState<{ entries: PlanChange[] | null; failed: boolean }>({ entries: null, failed: false });
  const [reload, setReload] = React.useState(0);
  const [count, setCount] = React.useState(historyPage);
  const [restoring, setRestoring] = React.useState<PlanChange | null>(null);
  const [picked, setPicked] = React.useState<string[]>([]);
  const latestLoad = React.useRef(load);
  React.useEffect(() => { latestLoad.current = load; });
  // 다른 편집자의 저장이 도착해도 열어 둔 이력을 최신으로 맞춥니다.
  const versions = tasks.map(({ id, version }) => `${id}:${version}`).join();
  React.useEffect(() => {
    if (!open) return;
    let current = true;
    setState((previous) => ({ ...previous, failed: false }));
    latestLoad.current().then(
      (entries) => { if (current) setState({ entries, failed: false }); },
      () => { if (current) setState((previous) => ({ ...previous, failed: true })); },
    );
    return () => { current = false; };
  }, [open, versions, reload]);
  React.useEffect(() => { if (open) setCount(historyPage); }, [open, taskId]);

  const byId = new Map(tasks.map((task) => [task.id, task]));
  const entries = state.entries?.filter((entry) => !taskId || entry.taskId === taskId);
  const target = restoring ? byId.get(restoring.taskId) : undefined;
  const options = restoring ? restorableItems(restoring, target, user) : [];
  const taskTitle = taskId ? byId.get(taskId)?.title : undefined;
  return (
    <>
      <Drawer open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
        <DrawerTitle>{taskTitle ? `‘${taskTitle}’ 변경 이력` : "변경 이력"}</DrawerTitle>
        <DrawerContent>
          <Box display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
            {state.failed ? <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={() => setReload((value) => value + 1)}>다시 시도</Button>}>변경 이력을 불러오지 못했습니다.</Alert>
              : !entries ? <Box display="flex" gap="var(--ids-space-02)" alignItems="center"><Spinner size="sm" /><Caption role="status">변경 이력을 불러오는 중입니다.</Caption></Box>
              : !entries.length ? <EmptyState size="sm" title="변경 이력이 없습니다" description="작업을 저장하면 바꾼 사람과 바뀌기 전의 값을 여기에서 확인합니다." />
              : (
                <Timeline aria-label="변경 이력" items={entries.slice(0, count).map((entry) => ({
                  id: entry.id, title: byId.get(entry.taskId)?.title ?? entry.title, time: historyTime(entry.at), dateTime: entry.at, actor: entry.by, status: entry.via,
                  color: entry.via === "다른 편집자" ? "warning" as const : "neutral" as const,
                  description: <>{planItems.filter(({ key }) => entry.items.includes(key)).map(({ key, label, text }) => (
                    <span key={key} style={{ display: "block", overflowWrap: "anywhere" }}>{label}: {text(entry.from)} → {text(entry.to)}</span>
                  ))}</>,
                  action: restorableItems(entry, byId.get(entry.taskId), user).length > 0 && (
                    <Button size="sm" variant="outline" color="secondary" aria-label={`${byId.get(entry.taskId)?.title} ${historyTime(entry.at)} 이전 값으로 복구`}
                      onClick={() => { setRestoring(entry); setPicked(restorableItems(entry, byId.get(entry.taskId), user).map(({ key }) => key)); }}>이전 값으로 복구</Button>
                  ),
                }))} />
              )}
            {entries && entries.length > count && <Button variant="outline" color="secondary" onClick={() => setCount(count + historyPage)}>이전 기록 더 보기</Button>}
          </Box>
        </DrawerContent>
        <DrawerActions>
          {taskId && <Button variant="ghost" color="secondary" onClick={onShowAll}>전체 작업 이력</Button>}
          <Button variant="outline" color="secondary" onClick={onClose}>닫기</Button>
        </DrawerActions>
      </Drawer>
      <Dialog open={!!restoring && options.length > 0} size="sm" onOpenChange={(next) => { if (!next) setRestoring(null); }}>
        <DialogTitle>이전 값으로 복구</DialogTitle>
        <DialogContent>
          <CheckboxGroup label="복구할 항목" helperText="고르지 않은 항목은 지금 값을 유지합니다." value={picked} onValueChange={setPicked}>
            {restoring && target && options.map(({ key, label, text }) => (
              <Checkbox key={key} value={key} label={<span style={{ overflowWrap: "anywhere" }}>{label}: {text(target)} → {text(restoring.from)}</span>} />
            ))}
          </CheckboxGroup>
        </DialogContent>
        <DialogActions>
          <Button variant="outline" color="secondary" onClick={() => setRestoring(null)}>취소</Button>
          <Button disabled={!options.some(({ key }) => picked.includes(key))} onClick={() => {
            if (!restoring || !target) return;
            onRestore(target, pickFields(restoring.from, options.filter(({ key }) => picked.includes(key as PlanItem)).flatMap(({ fields }) => fields)));
            setRestoring(null);
            onClose();
          }}>고른 항목 복구</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
