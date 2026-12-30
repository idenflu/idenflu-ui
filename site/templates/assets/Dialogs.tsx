import { DatePicker, DescriptionList, DescriptionListItem, Radio, RadioGroup, Select, TextArea, TextField } from "@idenflu/idf-ui-react";
import { dateOf } from "../shared/format";
import { useLast } from "../shared/hooks";
import { categories, differences, disposeReasons, locations, people, type Asset, type AssetInput, type Check, type CheckInput, type Difference, type DisposeInput, type LendInput, type ReturnInput, type SettleInput } from "./data";
import { FormDialog } from "./FormDialog";
import { checkAsset, checkDispose, checkLend, checkMismatch, checkReturn, checkSettle, differenceOf, ledgerOf, nameOf } from "./rules";

const inDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return dateOf(date);
};

export function RegisterDialog({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (input: AssetInput) => Promise<void> }) {
  const today = dateOf(new Date());
  const initial: AssetInput = { name: "", category: "", serial: "", location: locations[0].value, acquiredOn: today };
  return (
    <FormDialog open={open} title="자산 등록" submitLabel="등록" initial={initial} check={(input) => checkAsset(input, today)} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          <TextField label="자산 이름" required maxLength={60} autoComplete="off" value={input.name} error={issues.name} readOnly={pending} onChange={(event) => change({ name: event.target.value })} />
          <div className="app-fields ast-pair">
            <Select label="분류" required options={categories} value={input.category} error={issues.category} readOnly={pending} helperText="분류에 맞는 자산 번호를 붙입니다." onValueChange={(category) => change({ category })} />
            <TextField label="시리얼 번호" required maxLength={40} autoComplete="off" value={input.serial} error={issues.serial} readOnly={pending} onChange={(event) => change({ serial: event.target.value })} />
            <Select label="보관 장소" required options={locations} value={input.location} error={issues.location} readOnly={pending} onValueChange={(location) => change({ location })} />
            <DatePicker label="취득일" required max={today} value={input.acquiredOn} error={issues.acquiredOn} readOnly={pending} onValueChange={(acquiredOn) => change({ acquiredOn })} />
          </div>
        </>
      )}
    </FormDialog>
  );
}

type Props<T> = { asset: Asset; open: boolean; onClose: () => void; onSubmit: (input: T) => Promise<void> };

export function LendDialog({ asset, open, onClose, onSubmit }: Props<LendInput>) {
  const today = dateOf(new Date());
  return (
    <FormDialog<LendInput> open={open} title={`${asset.id} 대여`} submitLabel="대여" initial={{ holder: "", dueOn: inDays(14), note: "" }} check={(input) => checkLend(input, today)} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          <p>{asset.name} · {ledgerOf(asset)}</p>
          <div className="app-fields ast-pair">
            <Select label="사용할 사람" required options={people} value={input.holder} error={issues.holder} readOnly={pending} onValueChange={(holder) => change({ holder })} />
            <DatePicker label="반납 예정일" required min={today} value={input.dueOn} error={issues.dueOn} readOnly={pending} onValueChange={(dueOn) => change({ dueOn })} />
          </div>
          <TextArea label="메모" rows={2} maxLength={200} value={input.note} readOnly={pending} onChange={(event) => change({ note: event.target.value })} />
        </>
      )}
    </FormDialog>
  );
}

export function ReturnDialog({ asset, open, onClose, onSubmit }: Props<ReturnInput>) {
  return (
    <FormDialog<ReturnInput> open={open} title={`${asset.id} 반납`} submitLabel="반납 처리" initial={{ location: asset.location, condition: "good", note: "" }} check={checkReturn} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          <p>{asset.name} · {ledgerOf(asset)}</p>
          <Select label="보관 장소" required options={locations} value={input.location} error={issues.location} readOnly={pending} onValueChange={(location) => change({ location })} />
          <RadioGroup label="상태" required orientation="horizontal" value={input.condition} disabled={pending} onValueChange={(condition) => change({ condition: condition as ReturnInput["condition"], note: input.note })}>
            <Radio value="good" label="이상 없음" />
            <Radio value="damaged" label="파손됨" />
          </RadioGroup>
          <TextArea label="확인 내용" required={input.condition === "damaged"} rows={2} maxLength={200} value={input.note} error={issues.note} readOnly={pending}
            helperText={input.condition === "damaged" ? "정리할 때까지 다시 대여할 수 없습니다." : undefined} onChange={(event) => change({ note: event.target.value })} />
        </>
      )}
    </FormDialog>
  );
}

export function SettleDialog({ asset, open, onClose, onSubmit }: Props<SettleInput>) {
  // 정리하면 issue가 사라지므로 창이 닫히는 동안에는 마지막 내용을 유지합니다.
  const issue = useLast(asset.issue);
  return (
    <FormDialog<SettleInput> open={open} title={`${asset.id} 장부 정리`} submitLabel="정리 완료" initial={{ location: asset.location, note: "" }} check={checkSettle} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          {issue && <p>{differenceOf(issue.found)} · {issue.note}</p>}
          <Select label="보관 장소" required options={locations} value={input.location} error={issues.location} readOnly={pending} onValueChange={(location) => change({ location })} />
          <TextArea label="정리한 내용" required rows={3} maxLength={300} value={input.note} error={issues.note} readOnly={pending} onChange={(event) => change({ note: event.target.value })} />
        </>
      )}
    </FormDialog>
  );
}

export function DisposeDialog({ asset, open, onClose, onSubmit }: Props<DisposeInput>) {
  return (
    <FormDialog<DisposeInput> open={open} title="자산을 폐기할까요?" submitLabel="폐기" destructive initial={{ reason: asset.issue?.found === "missing" ? "분실" : "", note: "" }}
      check={(input) => checkDispose(input, asset)} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          <DescriptionList labelPosition="left">
            <DescriptionListItem label="대상">{nameOf(asset)}</DescriptionListItem>
            <DescriptionListItem label="시리얼 번호">{asset.serial}</DescriptionListItem>
            <DescriptionListItem label="현재 장부">{ledgerOf(asset)}</DescriptionListItem>
            <DescriptionListItem label="폐기한 뒤">대여와 실사 대상에서 빠지며 되돌릴 수 없습니다. 자산 번호와 이력은 남습니다.</DescriptionListItem>
          </DescriptionList>
          <Select label="폐기 사유" required options={disposeReasons} value={input.reason} error={issues.reason} readOnly={pending} onValueChange={(reason) => change({ reason })} />
          <TextArea label="처리 내용" required rows={3} maxLength={300} value={input.note} error={issues.note} readOnly={pending}
            helperText="저장 장치 파기처럼 확인한 내용을 적습니다." onChange={(event) => change({ note: event.target.value })} />
        </>
      )}
    </FormDialog>
  );
}

export function MismatchDialog({ asset, check, open, onClose, onSubmit }: Props<CheckInput> & { check: Check | undefined }) {
  return (
    <FormDialog<CheckInput> open={open} title={`${asset.id} 불일치 기록`} submitLabel="기록" initial={{ found: check?.found ?? "", note: check?.note ?? "" }} check={checkMismatch} onClose={onClose} onSubmit={onSubmit}>
      {({ input, issues, pending, change }) => (
        <>
          <p>장부에는 ‘{ledgerOf(asset)}’으로 적혀 있습니다.</p>
          <Select label="장부와 다른 점" required options={differences} value={input.found} error={issues.found} readOnly={pending} onValueChange={(found) => change({ found: found as Difference })} />
          <TextArea label="확인 내용과 사유" required rows={3} maxLength={300} value={input.note} error={issues.note} readOnly={pending} onChange={(event) => change({ note: event.target.value })} />
        </>
      )}
    </FormDialog>
  );
}
