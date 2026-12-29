import * as React from "react";
import { Alert, Button, Chip, Drawer, DrawerActions, DrawerContent, DrawerTitle, IconButton, Radio, RadioGroup } from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { won } from "../shared/format";
import { useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import { VersionConflict } from "./api";
import { contractTypes, partners, staff, type Contract, type ContractValues } from "./data";
import { conflictsOf, valuesOf, type Conflict, type Field } from "./rules";

type Side = "mine" | "latest";
const labels: Record<Field, string> = {
  type: "계약 유형", title: "계약 이름", partner: "거래처", startsOn: "시작일", endsOn: "종료일", acceptance: "검수 기준", deliveryOn: "납품일",
  deliveryPlace: "납품 장소", deposit: "보증금", items: "품목", taxable: "부가가치세", attachments: "첨부 파일", manager: "담당자", approver: "승인자", memo: "메모",
};
const authors: Record<Conflict["changedBy"], string> = { me: "내가 바꿈", other: "다른 사용자가 바꿈", both: "둘 다 바꿈" };
const labelOf = (options: readonly { value: string; label: string }[], value: string) => options.find((option) => option.value === value)?.label;

function textOf(values: ContractValues, field: Field): string {
  const text = {
    type: () => contractTypes[values.type],
    partner: () => labelOf(partners, values.partner),
    manager: () => labelOf(staff, values.manager),
    approver: () => labelOf(staff, values.approver),
    deposit: () => values.deposit && won(Number(values.deposit)),
    items: () => values.items.map((item) => `${item.name || "이름 없음"} ${item.quantity ?? 0} × ${item.price === null ? "단가 없음" : won(Number(item.price))}`).join(", "),
    taxable: () => (values.taxable ? "10% 포함" : "포함 안 함"),
    attachments: () => values.attachments.map((file) => file.name).join(", "),
  } satisfies Partial<Record<Field, () => string | null | undefined>>;
  return (field in text ? text[field as keyof typeof text]() : (values[field] as string | null)) || "비어 있음";
}

/**
 * 편집 시작 값, 내 입력과 최신 값을 항목마다 비교합니다. 한쪽만 바꾼 항목은 바꾼 쪽을 미리 고르고,
 * 둘 다 바꾼 항목은 직접 고르게 합니다. 닫아도 내 입력은 바뀌지 않습니다.
 */
export function ConflictDrawer({ open, base, mine, latest, onClose, onLatestChange, onSave }: {
  open: boolean;
  base: ContractValues;
  mine: ContractValues;
  latest: Contract | null;
  onClose: () => void;
  onLatestChange: (latest: Contract) => void;
  onSave: (values: ContractValues, version: number) => Promise<void>;
}) {
  const shown = useLast(latest);
  const [choices, setChoices] = React.useState<Partial<Record<Field, Side>>>({});
  const [missing, setMissing] = React.useState(false);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const list = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (open) { setChoices({}); setMissing(false); setFailure(""); }
  }, [open]);
  const theirs = shown && valuesOf(shown);
  const conflicts = theirs ? conflictsOf(base, mine, theirs) : [];
  const sideOf = ({ field, changedBy }: Conflict) => choices[field] ?? (changedBy === "me" ? "mine" : changedBy === "other" ? "latest" : undefined);
  const undecided = conflicts.filter((conflict) => !sideOf(conflict));

  const save = async () => {
    if (!shown || !theirs) return;
    if (undecided.length) {
      setMissing(true);
      list.current?.querySelector<HTMLElement>(`[data-field="${undecided[0].field}"] input`)?.focus();
      return;
    }
    const picked = Object.fromEntries(conflicts.filter((conflict) => sideOf(conflict) === "mine").map(({ field }) => [field, mine[field]]));
    setPending(true);
    setFailure("");
    try {
      await onSave({ ...theirs, ...picked }, shown.version);
      onClose();
    } catch (error) {
      if (error instanceof VersionConflict) {
        onLatestChange(error.latest);
        setFailure("비교하는 사이 다른 사용자가 다시 저장했습니다. 바뀐 최신 값을 확인한 뒤 저장하세요.");
      } else setFailure(`${messageOf(error)} 고른 값은 그대로 있습니다.`);
    } finally {
      setPending(false);
    }
  };

  return (
    <Drawer open={open} size="lg" onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <header>
        <DrawerTitle>변경 내용 비교</DrawerTitle>
        <IconButton label="변경 내용 비교 닫기" variant="ghost" color="secondary" disabled={pending} onClick={onClose}><XIcon /></IconButton>
      </header>
      <DrawerContent>
        {shown && theirs && (
          <div className="app-stack">
            <p>{shown.updatedBy}님이 {shown.updatedAt}에 저장한 최신 값과 내 입력이 {conflicts.length}개 항목에서 다릅니다. 항목마다 저장할 값을 고르세요.</p>
            <div ref={list} className="con-conflicts">
              {conflicts.map((conflict) => {
                const { field, changedBy } = conflict, side = sideOf(conflict);
                return (
                  <div key={field} data-field={field} className="app-stack">
                    <RadioGroup label={labels[field]} value={side ?? ""} disabled={pending} error={missing && !side ? "저장할 값을 골라주세요." : undefined}
                      helperText={`편집 시작 값: ${textOf(base, field)}`} onValueChange={(value) => setChoices((current) => ({ ...current, [field]: value as Side }))}>
                      <Radio value="mine" label={`내 입력: ${textOf(mine, field)}`} />
                      <Radio value="latest" label={`최신 값: ${textOf(theirs, field)}`} />
                    </RadioGroup>
                    <Chip size="sm" color={changedBy === "both" ? "warning" : "neutral"}>{authors[changedBy]}</Chip>
                  </div>
                );
              })}
              {!conflicts.length && <p className="app-note">내 입력과 최신 값이 같습니다. 저장하면 이어서 작성할 수 있습니다.</p>}
            </div>
            {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
          </div>
        )}
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>비교 취소</Button>
        <Button loading={pending} onClick={() => void save()}>고른 값으로 저장</Button>
      </DrawerActions>
    </Drawer>
  );
}
