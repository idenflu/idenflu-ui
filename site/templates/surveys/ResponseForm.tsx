import * as React from "react";
import { Alert, Button, Checkbox, CheckboxGroup, DescriptionList, DescriptionListItem, Radio, RadioGroup, TextArea } from "@idenflu/idf-ui-react";
import { Rejection, messageOf } from "../shared/server";
import type { Answers, Question } from "./data";
import { fieldId, focusField } from "./fields";
import { applyConditions, checkAnswers, choicesOf, labelOf, questionOf, type Issue } from "./rules";

function AnswerField({ question, number, answer, error, disabled, onChange }: {
  question: Question;
  number: number;
  answer: string[];
  error: string | undefined;
  disabled: boolean;
  onChange: (answer: string[]) => void;
}) {
  const label = `${number}. ${questionOf(question)}`, { type, required } = question;
  if (type === "text") return (
    <TextArea label={label} required={required} rows={3} maxLength={500} value={answer[0] ?? ""} error={error} readOnly={disabled} onChange={(event) => onChange([event.target.value])} />
  );
  if (type === "multiple") return (
    <CheckboxGroup label={label} required={required} helperText="여러 개를 고를 수 있습니다." value={answer} error={error} disabled={disabled} onValueChange={onChange}>
      {choicesOf(question).map((choice) => <Checkbox key={choice.id} value={choice.id} label={choice.label || "빈 선택지"} />)}
    </CheckboxGroup>
  );
  return (
    <>
      <RadioGroup label={label} required={required} orientation={type === "scale" ? "horizontal" : "vertical"} helperText={type === "scale" ? "1점이 가장 낮고 5점이 가장 높습니다." : undefined}
        value={answer[0] ?? null} error={error} disabled={disabled} onValueChange={(value) => onChange([value])}>
        {choicesOf(question).map((choice) => <Radio key={choice.id} value={choice.id} label={choice.label || "빈 선택지"} />)}
      </RadioGroup>
      {/* 라디오는 다시 눌러도 해제되지 않으므로 답하지 않은 상태로 돌아갈 방법을 둡니다. */}
      {!required && answer.length > 0 && (
        <Button size="sm" variant="ghost" color="secondary" disabled={disabled} aria-label={`${number}번 선택 지우기`}
          onClick={() => { onChange([]); focusField(question.id); }}>선택 지우기</Button>
      )}
    </>
  );
}

export type Submitted = { answers: Answers; /** 답했지만 조건이 바뀌어 저장하지 않은 문항의 수입니다. */ discarded: number };

/** 미리 응답과 실제 응답이 함께 쓰는 입력입니다. 숨긴 문항의 답은 다시 표시할 때를 위해 화면에만 남겨 둡니다. */
export function ResponseForm({ questions, submitLabel, onSubmit, onDirtyChange }: {
  questions: Question[];
  submitLabel: string;
  onSubmit: (submitted: Submitted) => void | Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [answers, setAnswers] = React.useState<Answers>({});
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [target, setTarget] = React.useState<{ field: string } | null>(null);
  const { visible, recorded } = applyConditions(questions, answers);
  const given = Object.values(answers).filter((answer) => answer.some((value) => value.trim())).length;
  React.useLayoutEffect(() => onDirtyChange?.(given > 0), [given, onDirtyChange]);
  React.useEffect(() => { if (target) focusField(target.field); }, [target]);

  const report = (found: Issue[]) => {
    setIssues(found);
    setTarget({ field: found[0].field });
  };
  const submit = async () => {
    const found = checkAnswers(questions, answers);
    if (found.length) return report(found);
    setPending(true);
    setFailure("");
    try {
      await onSubmit({ answers: recorded, discarded: given - Object.keys(recorded).length });
    } catch (error) {
      if (error instanceof Rejection && error.field) report([{ field: error.field, message: error.message }]);
      else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <form noValidate className="app-stack srv-answers" onSubmit={(event) => { event.preventDefault(); if (!pending) void submit(); }}>
      {visible.map((question, index) => (
        <div key={question.id} id={fieldId(question.id)}>
          <AnswerField question={question} number={index + 1} answer={answers[question.id] ?? []} error={issues.find((issue) => issue.field === question.id)?.message} disabled={pending}
            onChange={(answer) => {
              setAnswers((current) => ({ ...current, [question.id]: answer }));
              setIssues((current) => current.filter((issue) => issue.field !== question.id));
              setFailure("");
            }} />
        </div>
      ))}
      {failure && <Alert severity="danger" role="alert">{failure} 입력한 답은 그대로 있습니다.</Alert>}
      <div className="srv-actions">
        <span className="srv-saved">
          {/* 답에 따라 문항이 늘거나 줄 때만 읽도록 개수만 알립니다. */}
          <span role="status">문항 {visible.length}개</span> 중 {Object.keys(recorded).length}개 답함
        </span>
        <Button type="submit" loading={pending}>{submitLabel}</Button>
      </div>
    </form>
  );
}

/** 실제로 저장하는 답입니다. 표시하지 않은 문항은 나오지 않습니다. */
export function AnswerList({ questions, submitted: { answers, discarded } }: { questions: Question[]; submitted: Submitted }) {
  const { visible } = applyConditions(questions, answers);
  return (
    <>
      <DescriptionList>
        {visible.map((question) => (
          <DescriptionListItem key={question.id} label={questionOf(question)}>
            <span className="srv-answer">{answers[question.id]?.map((value) => labelOf(question, value)).join(", ") ?? "답하지 않음"}</span>
          </DescriptionListItem>
        ))}
      </DescriptionList>
      {discarded > 0 && <p className="app-note">조건이 바뀌어 숨겨진 문항의 답 {discarded}개는 제출하지 않았습니다.</p>}
    </>
  );
}
