import { DatePicker, DateRangePicker, IconButton, MultiSelect, NumberField, Select, TextField } from "@idenflu/idf-ui-react";
import { TrashIcon } from "@idenflu/idf-ui-react/icons";
import { fieldIds, fields, operatorsOf, withField, withOperator, type Condition, type FieldId, type Issue, type OperatorId } from "./query";

const fieldOptions = fieldIds.map((value) => ({ value, label: fields[value].label }));

/** 항목의 유형과 비교 방법에 맞는 입력을 고릅니다. */
function ValueField({ condition, issue, onChange }: { condition: Condition; issue?: Issue; onChange: (values: string[]) => void }) {
  const field = fields[condition.field];
  const { operator, values } = condition;
  const [first = "", second = ""] = values;
  const label = `${field.label} 값`;
  if (field.type === "choice") {
    return <MultiSelect label={label} hideLabel placeholder="값 선택" options={field.options} value={values} error={issue?.first} onValueChange={onChange} />;
  }
  if (field.type === "text") {
    return (
      <TextField label={label} hideLabel placeholder="찾을 말" maxLength={50} autoComplete="off" value={first} error={issue?.first}
        onChange={(event) => onChange([event.target.value])} />
    );
  }
  if (field.type === "date" && operator !== "recent") {
    return operator === "between"
      ? (
        <DateRangePicker label={label} hideLabel startLabel={`${field.label} 시작일`} endLabel={`${field.label} 종료일`} value={[first || null, second || null]}
          error={issue?.first} onValueChange={([from, to]) => onChange([from ?? "", to ?? ""])} />
      )
      : <DatePicker label={label} hideLabel value={first || null} error={issue?.first} onValueChange={(date) => onChange([date ?? ""])} />;
  }
  const number = {
    hideLabel: true, decimals: 0, grouping: true, alignment: "start",
    ...(field.type === "number" ? { min: "0", max: "10000000000", unit: field.unit } : { min: "1", max: "365", unit: "일" }),
  } as const;
  if (operator !== "between") {
    return <NumberField {...number} label={label} value={first || null} error={issue?.first} onValueChange={(value) => onChange([value ?? ""])} />;
  }
  return (
    <div className="adv-range">
      <NumberField {...number} label={`${field.label} 최솟값`} value={first || null} error={issue?.first} onValueChange={(value) => onChange([value ?? "", second])} />
      <span className="adv-range-mark" aria-hidden="true">~</span>
      <NumberField {...number} label={`${field.label} 최댓값`} value={second || null} error={issue?.second} onValueChange={(value) => onChange([first, value ?? ""])} />
    </div>
  );
}

export function ConditionRow({ condition, name, joiner, issue, onChange, onRemove }: {
  condition: Condition;
  /** 화면낭독기가 조건을 구분하는 이름입니다. */
  name: string;
  /** 앞 조건과 이어 주는 말입니다. */
  joiner: string;
  issue?: Issue;
  onChange: (condition: Condition) => void;
  onRemove: () => void;
}) {
  return (
    <div className="adv-condition" role="group" aria-label={name} data-condition={condition.key}>
      <span className="adv-joiner">{joiner}</span>
      <Select label="항목" hideLabel className="adv-field" options={fieldOptions} value={condition.field}
        onValueChange={(field) => onChange(withField(condition, field as FieldId))} />
      <Select label="비교 방법" hideLabel className="adv-operator" options={operatorsOf(condition.field)} value={condition.operator}
        onValueChange={(operator) => onChange(withOperator(condition, operator as OperatorId))} />
      <div className="adv-value">
        {/* 비교 방법이 바뀌면 입력도 새로 만들어 앞에서 잘못 적은 글자를 남기지 않습니다. */}
        <ValueField key={`${condition.field}-${condition.operator}`} condition={condition} issue={issue} onChange={(values) => onChange({ ...condition, values })} />
      </div>
      <IconButton label={`${name} 삭제`} className="adv-remove" variant="ghost" color="secondary" onClick={onRemove}><TrashIcon /></IconButton>
    </div>
  );
}
