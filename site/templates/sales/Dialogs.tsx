import { DatePicker, NumberField, Radio, RadioGroup, Select, TextArea, TextField } from "@idenflu/idf-ui-react";
import { dateOf, won } from "../shared/format";
import { useLast } from "../shared/hooks";
import { activityTypes, customers, lostReasons, reps, type ActivityInput, type Deal, type DealInput, type LostInput, type WonInput } from "./data";
import { FormDialog } from "./FormDialog";
import { checkActivity, checkDeal, checkLost, checkWon } from "./rules";

const repOptions = reps.map(({ id, name }) => ({ value: id, label: name }));
const money = { grouping: true, decimals: 0, min: "0", max: "100000000000", unit: "원" };

export function DealDialog({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (input: DealInput) => Promise<void> }) {
  const today = dateOf(new Date());
  const initial: DealInput = { title: "", customer: "", amount: null, expectedOn: null, assigneeId: reps[0].id };
  return (
    <FormDialog open={open} title="영업 기회 등록" submitLabel="등록" initial={initial} check={(input) => checkDeal(input, today)} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          <TextField label="기회 이름" required maxLength={60} autoComplete="off" value={input.title} error={issues.title} readOnly={pending} onChange={(event) => change({ title: event.target.value })} />
          <div className="app-fields sal-pair">
            <Select label="고객" required options={customers} value={input.customer} error={issues.customer} readOnly={pending} onValueChange={(customer) => change({ customer })} />
            <Select label="담당자" required options={repOptions} value={input.assigneeId} error={issues.assigneeId} readOnly={pending} onValueChange={(assigneeId) => change({ assigneeId })} />
            <NumberField label="예상 금액" required {...money} value={input.amount} error={issues.amount} readOnly={pending} onValueChange={(amount) => change({ amount })} />
            <DatePicker label="예상 계약일" required min={today} value={input.expectedOn} error={issues.expectedOn} readOnly={pending} onValueChange={(expectedOn) => change({ expectedOn })} />
          </div>
        </>
      )}
    </FormDialog>
  );
}

type Props<T> = { deal: Deal | null; onClose: () => void; onSubmit: (input: T) => Promise<void> };

export function WonDialog({ deal, onClose, onSubmit }: Props<WonInput>) {
  const shown = useLast(deal);
  return (
    <FormDialog<WonInput> open={deal !== null} title="수주로 마감" submitLabel="수주로 마감" initial={{ amount: String(shown?.amount ?? ""), note: "" }} check={checkWon} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          {shown && <p>‘{shown.title}’의 예상 금액 {won(shown.amount)}을 진행 중 합계에서 빼고, 확정한 계약 금액을 수주에 더합니다.</p>}
          <NumberField label="계약 금액" required {...money} value={input.amount} error={issues.amount} readOnly={pending} onValueChange={(amount) => change({ amount })} />
          <TextArea label="메모" rows={2} maxLength={200} value={input.note} readOnly={pending} onChange={(event) => change({ note: event.target.value })} />
        </>
      )}
    </FormDialog>
  );
}

export function LostDialog({ deal, onClose, onSubmit }: Props<LostInput>) {
  const shown = useLast(deal);
  return (
    <FormDialog<LostInput> open={deal !== null} title="실주로 마감" submitLabel="실주로 마감" initial={{ reason: "", note: "" }} check={checkLost} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          {shown && <p>‘{shown.title}’의 예상 금액 {won(shown.amount)}을 진행 중 합계에서 뺍니다. 약속한 후속 활동도 지웁니다.</p>}
          <Select label="실주 사유" required options={lostReasons} value={input.reason} error={issues.reason} readOnly={pending} onValueChange={(reason) => change({ reason })} />
          <TextArea label="메모" rows={2} maxLength={200} value={input.note} readOnly={pending} onChange={(event) => change({ note: event.target.value })} />
        </>
      )}
    </FormDialog>
  );
}

export function ActivityDialog({ deal, open, closed, onClose, onSubmit }: { deal: Deal; open: boolean; closed: boolean; onClose: () => void; onSubmit: (input: ActivityInput) => Promise<void> }) {
  const today = dateOf(new Date());
  return (
    <FormDialog<ActivityInput> open={open} title="활동 기록" submitLabel="기록" initial={{ type: activityTypes[0].value, content: "", nextOn: null, nextText: "" }} check={(input) => checkActivity(input, today)} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          {deal.next && <p>기록하면 예정된 활동 ‘{deal.next.text}’을 마친 것으로 처리합니다.</p>}
          <RadioGroup label="활동 종류" required orientation="horizontal" value={input.type} disabled={pending} onValueChange={(type) => change({ type })}>
            {activityTypes.map((type) => <Radio key={type.value} {...type} />)}
          </RadioGroup>
          <TextArea label="활동 내용" required rows={3} maxLength={300} value={input.content} error={issues.content} readOnly={pending} onChange={(event) => change({ content: event.target.value })} />
          {!closed && (
            <div className="app-fields sal-pair">
              <DatePicker label="다음 활동일" min={today} value={input.nextOn} error={issues.nextOn} readOnly={pending} onValueChange={(nextOn) => change({ nextOn })} />
              <TextField label="다음에 할 일" maxLength={60} autoComplete="off" value={input.nextText} error={issues.nextText} readOnly={pending} onChange={(event) => change({ nextText: event.target.value })} />
            </div>
          )}
        </>
      )}
    </FormDialog>
  );
}
