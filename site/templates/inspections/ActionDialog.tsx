import { DatePicker, Select, TextArea, useToast } from "@idenflu/idf-ui-react";
import { dateOf } from "../shared/format";
import { useLast } from "../shared/hooks";
import type { InspectionsApi } from "./api";
import { people, type ActionInput, type Finding, type Inspection } from "./data";
import { FormDialog } from "./FormDialog";
import { PhotoField } from "./Photos";
import { checkAction, itemOf } from "./rules";

export function ActionDialog({ api, inspection, finding, onClose, onSaved }: {
  api: InspectionsApi;
  inspection: Inspection;
  finding: Finding | null;
  onClose: () => void;
  onSaved: (inspections: Inspection[]) => void;
}) {
  const toast = useToast();
  const shown = useLast(finding);
  const today = dateOf(new Date());
  const name = shown ? itemOf(inspection, shown.itemId).name : "";
  const initial: ActionInput = shown?.action ?? { cause: "", content: "", owner: "", doneOn: today, photos: [] };
  return (
    <FormDialog open={finding !== null} title={`${name} 시정 조치`} submitLabel="저장" initial={initial} check={(input) => checkAction(input, today)} onClose={onClose}
      onSubmit={async (input) => {
        if (!shown) return;
        const next = await api.saveAction(inspection.id, shown.id, input);
        toast.show({ severity: "success", message: `${name} 시정 조치를 저장했습니다.` });
        onSaved(next);
      }}>
      {({ input, issues, pending, change }) => (
        <>
          {shown && <p>{shown.reason}{shown.note && ` · ${shown.note}`}</p>}
          <TextArea label="원인" required rows={2} maxLength={300} value={input.cause} error={issues.cause} readOnly={pending} onChange={(event) => change({ cause: event.target.value })} />
          <TextArea label="조치 내용" required rows={3} maxLength={500} value={input.content} error={issues.content} readOnly={pending} onChange={(event) => change({ content: event.target.value })} />
          <div className="app-fields qc-pair">
            <Select label="조치한 사람" required options={people} value={input.owner} error={issues.owner} readOnly={pending} onValueChange={(owner) => change({ owner })} />
            <DatePicker label="조치일" required max={today} value={input.doneOn} error={issues.doneOn} readOnly={pending} onValueChange={(doneOn) => change({ doneOn })} />
          </div>
          <PhotoField label="조치 사진" helperText="조치한 뒤의 모습을 남깁니다." photos={input.photos} disabled={pending}
            onChange={(update) => change((current) => ({ photos: update(current.photos) }))} />
        </>
      )}
    </FormDialog>
  );
}
