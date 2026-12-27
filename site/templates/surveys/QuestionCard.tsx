import { Button, Checkbox, CheckboxGroup, Chip, IconButton, Select, Switch, TextField } from "@idenflu/idf-ui-react";
import { ArrowDownIcon, ArrowUpIcon, KeyboardArrowDownIcon, KeyboardArrowUpIcon, PlusIcon, TrashIcon, XIcon } from "@idenflu/idf-ui-react/icons";
import { createOption, questionTypes, type Question, type QuestionType } from "./data";
import { fieldId } from "./fields";
import { brokenCondition, choicesOf, conditionText, hasOptions, maxOptions, sourceOf, questionOf } from "./rules";

type CardProps = {
  questions: Question[];
  index: number;
  open: boolean;
  readOnly: boolean;
  invalid: boolean;
  errorOf: (field: string) => string | undefined;
  onToggle: () => void;
  onChange: (next: Partial<Question>) => void;
  onFocusField: (field: string) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
};

function Options({ question, readOnly, errorOf, onChange, onFocusField }: Pick<CardProps, "readOnly" | "errorOf" | "onChange" | "onFocusField"> & { question: Question }) {
  const { options } = question;
  const field = (part: string) => `${question.id}-${part}`;
  const insert = (index: number) => {
    if (readOnly || options.length >= maxOptions) return;
    const option = createOption();
    onChange({ options: [...options.slice(0, index), option, ...options.slice(index)] });
    onFocusField(field(option.id));
  };
  return (
    <fieldset className="srv-options">
      <legend>선택지</legend>
      <ol>
        {options.map((option, index) => (
          <li key={option.id}>
            <div id={fieldId(field(option.id))}>
              <TextField label={`선택지 ${index + 1}`} hideLabel required maxLength={60} autoComplete="off" value={option.label} readOnly={readOnly}
                placeholder={`선택지 ${index + 1}`} error={errorOf(field(option.id))}
                onChange={(event) => onChange({ options: options.map((item) => (item === option ? { ...item, label: event.target.value } : item)) })}
                onKeyDown={(event) => {
                  // 한글을 조합하는 중에 누른 Enter는 글자를 확정합니다.
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  insert(index + 1);
                }} />
            </div>
            <IconButton label={`선택지 ${index + 1} 삭제`} variant="ghost" color="secondary" disabled={readOnly || options.length <= 2}
              onClick={() => {
                onChange({ options: options.filter((item) => item !== option) });
                onFocusField(field((options[index + 1] ?? options[index - 1]).id));
              }}><XIcon /></IconButton>
          </li>
        ))}
      </ol>
      <div className="app-row">
        <Button size="sm" variant="ghost" color="secondary" disabled={readOnly || options.length >= maxOptions} onClick={() => insert(options.length)}><PlusIcon />선택지 추가</Button>
        <span className="app-sub">Enter를 눌러 이어서 추가합니다.</span>
      </div>
    </fieldset>
  );
}

/** 앞 문항의 답에 따라 표시할지 정합니다. */
function ConditionFields({ questions, index, readOnly, errorOf, onChange }: Pick<CardProps, "questions" | "index" | "readOnly" | "errorOf" | "onChange">) {
  const question = questions[index], { condition } = question;
  const source = sourceOf(questions, index);
  const broken = condition && !source;
  const candidates = questions.flatMap((item, position) => {
    const usable = position < index && item.type !== "text";
    // 순서나 유형이 바뀌어 쓸 수 없게 된 문항도 이름은 보여야 무엇을 고칠지 알 수 있습니다.
    return usable || item.id === condition?.question ? [{ value: item.id, label: `${position + 1}번 ${questionOf(item)}`, disabled: !usable }] : [];
  });
  return (
    <>
      <div id={fieldId(`${question.id}-condition`)}>
        <Select label="표시 조건" emptyOptionLabel="항상 표시" options={candidates} value={condition?.question ?? ""} readOnly={readOnly}
          disabled={candidates.length === 0} error={broken ? brokenCondition : undefined}
          helperText={candidates.length === 0 ? "앞에 선택형이나 척도 문항이 있으면 고를 수 있습니다." : "앞 문항의 답에 따라 이 문항을 숨깁니다."}
          onValueChange={(value) => onChange({ condition: value ? { question: value, values: [] } : null })} />
      </div>
      {condition && source && (
        <div id={fieldId(`${question.id}-values`)} className="app-wide">
          <CheckboxGroup label="이 답을 고르면 표시" required orientation="horizontal" disabled={readOnly} error={errorOf(`${question.id}-values`)}
            value={choicesOf(source).map(({ id }) => id).filter((id) => condition.values.includes(id))}
            onValueChange={(values) => onChange({ condition: { ...condition, values } })}>
            {choicesOf(source).map((choice) => <Checkbox key={choice.id} value={choice.id} label={choice.label || "빈 선택지"} />)}
          </CheckboxGroup>
        </div>
      )}
    </>
  );
}

export function QuestionCard({ questions, index, open, readOnly, invalid, errorOf, onToggle, onChange, onFocusField, onMove, onRemove }: CardProps) {
  const question = questions[index], name = `${index + 1}번 문항`;
  const condition = conditionText(questions, index);
  const attention = invalid || (question.condition !== null && !sourceOf(questions, index));
  const field = (part: string) => `${question.id}-${part}`;
  return (
    <li className="srv-question">
      <div className="srv-question-head">
        <h3>
          <button type="button" id={fieldId(field("open"))} className="srv-question-open" aria-expanded={open} onClick={onToggle}>
            {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
            <span>{index + 1}. {questionOf(question)}</span>
          </button>
        </h3>
        <div className="srv-question-tools">
          <IconButton id={fieldId(field("up"))} size="sm" variant="ghost" color="secondary" label={`${name} 위로 옮기기`} disabled={readOnly || index === 0} onClick={() => onMove(-1)}><ArrowUpIcon /></IconButton>
          <IconButton id={fieldId(field("down"))} size="sm" variant="ghost" color="secondary" label={`${name} 아래로 옮기기`} disabled={readOnly || index === questions.length - 1} onClick={() => onMove(1)}><ArrowDownIcon /></IconButton>
          <IconButton size="sm" variant="ghost" color="secondary" label={`${name} 삭제`} disabled={readOnly} onClick={onRemove}><TrashIcon /></IconButton>
        </div>
        <div className="srv-question-summary">
          <span>{questionTypes[question.type]} · {question.required ? "필수" : "선택 응답"}</span>
          {condition && <span>{condition}</span>}
          {attention && <Chip size="sm" color="danger">확인 필요</Chip>}
        </div>
      </div>
      {open && (
        <div className="app-fields srv-question-body">
          <div id={fieldId(field("title"))} className="app-wide">
            <TextField label="질문" required maxLength={120} autoComplete="off" value={question.title} error={errorOf(field("title"))} readOnly={readOnly}
              onChange={(event) => onChange({ title: event.target.value })} />
          </div>
          <Select label="답변 유형" value={question.type} readOnly={readOnly} options={Object.entries(questionTypes).map(([value, label]) => ({ value, label }))}
            onValueChange={(type) => onChange({ type: type as QuestionType })} />
          <ConditionFields questions={questions} index={index} readOnly={readOnly} errorOf={errorOf} onChange={onChange} />
          {hasOptions(question) && <div className="app-wide"><Options question={question} readOnly={readOnly} errorOf={errorOf} onChange={onChange} onFocusField={onFocusField} /></div>}
          <div className="app-wide"><Switch label="필수 문항" checked={question.required} disabled={readOnly} onChange={(event) => onChange({ required: event.target.checked })} /></div>
        </div>
      )}
    </li>
  );
}
