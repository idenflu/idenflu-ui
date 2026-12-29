import * as React from "react";
import {
  Alert, Box, Button, Caption, Dialog, DialogActions, DialogContent, DialogTitle, Heading, Radio, RadioGroup,
  Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";
import { type PlanPatch, type PlanTask } from "./data";
import { pickFields, planItems, sameItem, type PlanItem, type PlanValues } from "./rules";

export type PlanConflictChoice = "mine" | "latest";
export type PlanConflict = {
  /** 편집을 시작한 작업, 내가 저장하려던 값과 서버의 최신 작업입니다. */
  base: PlanTask; mine: PlanValues; latest: PlanTask;
  via: string;
  /** 비교하는 동안 다른 편집자가 또 저장했습니다. */
  again: boolean;
};

/** 바뀐 항목만 비교합니다. 한쪽만 바꾼 항목은 그 값을 쓰고, 양쪽이 다르게 바꾼 항목만 고르게 합니다. */
export const comparePlan = (base: PlanValues, mine: PlanValues, latest: PlanValues) => planItems.flatMap((item) => {
  const byMe = !sameItem(item.fields, base, mine), byOther = !sameItem(item.fields, base, latest);
  if (!byMe && !byOther) return [];
  const changedBy = sameItem(item.fields, mine, latest) ? "same" as const : !byMe ? "latest" as const : !byOther ? "mine" as const : "both" as const;
  return [{ ...item, changedBy }];
});

/** 고른 값만 최신 작업 위에 저장합니다. 내가 건드리지 않은 항목은 다른 편집자의 값을 유지합니다. */
export function resolveConflict({ base, mine, latest }: PlanConflict, choices: Partial<Record<PlanItem, PlanConflictChoice>>): { patch: PlanPatch; missing: PlanItem[] } {
  const patch: PlanPatch = {}, missing: PlanItem[] = [];
  for (const { key, fields, changedBy } of comparePlan(base, mine, latest)) {
    if (changedBy === "both" && !choices[key]) missing.push(key);
    if ((changedBy === "both" ? choices[key] : changedBy) === "mine") Object.assign(patch, pickFields(mine, fields));
  }
  return { patch, missing };
}

const conflictReasons = { same: "두 편집자가 같은 값으로 바꿈", latest: "다른 편집자만 바꿈", mine: "나만 바꿈" };
const wrapStyle: React.CSSProperties = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" };

export function PlanConflictDialog({ conflict, saving, failure, onSave, onUseLatest, onClose }: {
  conflict: PlanConflict | null; saving: boolean; failure: string;
  onSave: (patch: PlanPatch) => void;
  onUseLatest: () => void;
  /** 내 입력을 보관한 채 창만 닫습니다. */
  onClose: () => void;
}) {
  const [choices, setChoices] = React.useState<Partial<Record<PlanItem, PlanConflictChoice>>>({});
  const [checked, setChecked] = React.useState(false);
  const area = React.useRef<HTMLDivElement>(null);
  const descriptionId = React.useId();
  const latest = conflict?.latest, previous = React.useRef(latest);
  React.useEffect(() => {
    // 같은 작업이 또 바뀌면 최신 값이 달라진 항목만 다시 고르게 합니다.
    const before = previous.current;
    previous.current = latest;
    setChecked(false);
    setChoices((current) => (latest && before && before.id === latest.id
      ? Object.fromEntries(planItems.filter(({ key, fields }) => current[key] && sameItem(fields, before, latest)).map(({ key }) => [key, current[key]]))
      : {}));
  }, [latest]);
  if (!conflict) return null;
  const { base, mine } = conflict, changes = comparePlan(base, mine, conflict.latest);
  const save = () => {
    const { patch, missing } = resolveConflict(conflict, choices);
    setChecked(true);
    if (missing.length) area.current?.querySelector<HTMLElement>(`[data-choice="${missing[0]}"] input`)?.focus();
    else onSave(patch);
  };
  return (
    <Dialog open size="lg" aria-describedby={descriptionId} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogTitle>다른 편집자가 먼저 저장했습니다</DialogTitle>
      <DialogContent>
        <Box display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
          <p id={descriptionId} style={{ margin: 0 }}>‘{base.title}’에 한 내 변경은 아직 저장하지 않았습니다. 바뀐 항목을 비교하고 저장할 값을 고르세요.</p>
          <TableContainer label="변경 내용 비교">
            <Table size="sm">
              <TableHeader><TableRow>
                {["항목", "편집 시작 값", "내 변경", "최신 값"].map((name) => <TableHeaderCell key={name} scope="col">{name}</TableHeaderCell>)}
              </TableRow></TableHeader>
              <TableBody>{changes.map(({ key, label, text }) => (
                <TableRow key={key}>
                  <TableHeaderCell scope="row">{label}</TableHeaderCell>
                  {[base, mine, conflict.latest].map((values, index) => <TableCell key={index} style={wrapStyle}>{text(values)}</TableCell>)}
                </TableRow>
              ))}</TableBody>
            </Table>
          </TableContainer>
          <Box ref={area} display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
            <Heading as="h3" size="sm">저장할 값</Heading>
            {changes.map(({ key, label, text, changedBy }) => changedBy === "both" ? (
              <div key={key} data-choice={key}>
                <RadioGroup label={label} required value={choices[key] ?? null} error={checked && !choices[key] ? "저장할 값을 고르세요." : undefined}
                  onValueChange={(choice) => setChoices({ ...choices, [key]: choice as PlanConflictChoice })}>
                  <Radio value="mine" disabled={saving} label={<span style={wrapStyle}>내 변경: {text(mine)}</span>} />
                  <Radio value="latest" disabled={saving} label={<span style={wrapStyle}>최신 값: {text(conflict.latest)}</span>} />
                </RadioGroup>
              </div>
            ) : (
              <p key={key} style={{ margin: 0, ...wrapStyle }}>
                {label}: {text(changedBy === "mine" ? mine : conflict.latest)} <Caption>({conflictReasons[changedBy]})</Caption>
              </p>
            ))}
          </Box>
          {failure ? <Alert severity="danger" role="alert">{failure} 고른 값은 그대로 있습니다.</Alert>
            : conflict.again && !saving && <Alert severity="warning" role="alert">비교하는 동안 최신 값이 또 바뀌었습니다. 달라진 항목을 다시 확인하세요.</Alert>}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="ghost" color="secondary" disabled={saving} onClick={onClose}>나중에 결정</Button>
        <Button variant="outline" color="secondary" disabled={saving} onClick={onUseLatest}>최신 값 사용</Button>
        <Button loading={saving} onClick={save}>고른 값 저장</Button>
      </DialogActions>
    </Dialog>
  );
}
