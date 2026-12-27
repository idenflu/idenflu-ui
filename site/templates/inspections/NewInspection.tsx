import { DatePicker, Radio, RadioGroup, Select, TextField, useToast } from "@idenflu/idf-ui-react";
import { dateOf } from "../shared/format";
import type { InspectionsApi } from "./api";
import { kinds, people, products, type Inspection, type InspectionInput } from "./data";
import { FormDialog } from "./FormDialog";
import { checkInspection, titleOf } from "./rules";

export function NewInspection({ api, open, onClose, onSaved }: {
  api: InspectionsApi;
  open: boolean;
  onClose: () => void;
  onSaved: (inspections: Inspection[]) => void;
}) {
  const toast = useToast();
  const initial: InspectionInput = { product: "", lot: "", kind: kinds[0].value, inspector: "", plannedOn: dateOf(new Date()) };
  return (
    <FormDialog open={open} title="검사 등록" submitLabel="등록" initial={initial} check={checkInspection} onClose={onClose}
      onSubmit={async (input) => {
        const next = await api.create(input);
        toast.show({ severity: "success", message: `‘${titleOf({ ...input, lot: input.lot.trim() })}’ 검사를 등록했습니다.` });
        onSaved(next);
      }}>
      {({ input, issues, pending, change }) => (
        <>
          <Select label="제품" required options={products} value={input.product} error={issues.product} readOnly={pending} helperText="제품에 맞는 검사 항목을 불러옵니다." onValueChange={(product) => change({ product })} />
          <TextField label="로트 번호" required maxLength={30} autoComplete="off" value={input.lot} error={issues.lot} readOnly={pending} onChange={(event) => change({ lot: event.target.value })} />
          <RadioGroup label="검사 종류" required orientation="horizontal" value={input.kind} disabled={pending} onValueChange={(kind) => change({ kind })}>
            {kinds.map((kind) => <Radio key={kind.value} {...kind} />)}
          </RadioGroup>
          <div className="app-fields qc-pair">
            <Select label="검사자" required options={people} value={input.inspector} error={issues.inspector} readOnly={pending} onValueChange={(inspector) => change({ inspector })} />
            <DatePicker label="검사 예정일" required value={input.plannedOn} error={issues.plannedOn} readOnly={pending} onValueChange={(plannedOn) => change({ plannedOn })} />
          </div>
        </>
      )}
    </FormDialog>
  );
}
