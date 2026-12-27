import * as React from "react";
import { Alert, Button, Heading, Segmented, TextArea, TextField, useToast } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { messageOf } from "../shared/server";
import type { SurveysApi } from "./api";
import { createQuestion, createSurvey, type Condition, type Question, type Survey, type SurveyValues } from "./data";
import { fieldId, focusField } from "./fields";
import { Preview } from "./Preview";
import { QuestionCard } from "./QuestionCard";
import { checkSurvey, maxQuestions, questionOf, titleOf, type Issue } from "./rules";

const modes = [{ value: "compose", label: "문항 구성" }, { value: "preview", label: "미리 응답" }];
/** 되돌릴 수 있도록 문항과 함께 없앤 표시 조건도 기억합니다. */
type Removed = { question: Question; index: number; conditions: Record<string, Condition> };

export function SurveyEditor({ api, survey, onSaved, onPublished, onCancel, onDirtyChange }: {
  api: SurveysApi;
  survey?: Survey;
  onSaved: (surveys: Survey[]) => void;
  onPublished: (surveys: Survey[], id: string) => void;
  onCancel: (id: string | null) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const toast = useToast();
  // 처음 저장하면 번호를 받고, 다음부터는 같은 설문을 고칩니다.
  const [id, setId] = React.useState(survey?.id ?? null);
  const [values, setValues] = React.useState<SurveyValues>(() =>
    survey ? { title: survey.title, description: survey.description, questions: survey.questions } : createSurvey());
  const [saved, setSaved] = React.useState(values);
  const [mode, setMode] = React.useState("compose");
  const [opened, setOpened] = React.useState<string[]>(() => (survey ? [] : [values.questions[0].id]));
  const [removed, setRemoved] = React.useState<Removed | null>(null);
  const [moved, setMoved] = React.useState("");
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [failure, setFailure] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [target, setTarget] = React.useState({ field: "title" });
  const { questions } = values;
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  // 추가하거나 옮긴 문항과 오류를 화면에 그린 뒤 옮깁니다.
  React.useEffect(() => focusField(target.field), [target]);

  const errorOf = (field: string) => issues.find((issue) => issue.field === field)?.message;
  const change = (next: Partial<SurveyValues>, touched?: string) => {
    setValues((current) => ({ ...current, ...next }));
    setFailure("");
    setMoved("");
    // 고친 문항의 오류만 지웁니다. 잘못된 표시 조건은 다른 문항을 고쳐도 풀리며, 카드가 현재 순서로 다시 판단합니다.
    setIssues((current) => current.filter((issue) => issue.question
      ? issue.question !== touched && issue.field !== `${issue.question}-condition`
      : !(issue.field in next) && issue.field !== "add"));
  };
  const open = (question: string) => setOpened((current) => (current.includes(question) ? current : [...current, question]));
  const add = () => {
    const question = createQuestion();
    change({ questions: [...questions, question] });
    open(question.id);
    setTarget({ field: `${question.id}-title` });
  };
  const move = (index: number, step: -1 | 1) => {
    const next = [...questions], [question] = next.splice(index, 1);
    next.splice(index + step, 0, question);
    change({ questions: next });
    setMoved(`‘${questionOf(question)}’ 문항을 ${index + step + 1}번으로 옮겼습니다.`);
    // 자리를 옮기면 포커스가 사라집니다. 끝에 닿아 누를 수 없으면 반대쪽 버튼으로 옮깁니다.
    const up = step < 0 ? index + step > 0 : index + step === questions.length - 1;
    setTarget({ field: `${question.id}-${up ? "up" : "down"}` });
  };
  const remove = (index: number) => {
    const question = questions[index];
    const depends = (item: Question) => item.condition?.question === question.id;
    change({ questions: questions.filter((item) => item !== question).map((item) => (depends(item) ? { ...item, condition: null } : item)) });
    setRemoved({ question, index, conditions: Object.fromEntries(questions.flatMap((item) => (item.condition && depends(item) ? [[item.id, item.condition]] : []))) });
    setTarget({ field: "undo" });
  };
  const undo = ({ question, index, conditions }: Removed) => {
    const next: Question[] = questions.map((item) => ({ ...item, condition: item.condition ?? conditions[item.id] ?? null }));
    next.splice(index, 0, question);
    change({ questions: next });
    setRemoved(null);
    setTarget({ field: `${question.id}-open` });
  };

  const save = async () => {
    setSaving(true);
    setFailure("");
    try {
      const result = await api.save(id, values);
      onSaved(result.surveys);
      setId(result.id);
      setSaved(values);
      toast.show({ severity: "success", message: "설문을 저장했습니다. 게시하기 전에는 응답을 받지 않습니다." });
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setSaving(false);
    }
  };
  const askPublish = () => {
    const found = checkSurvey(values);
    setIssues(found);
    if (!found.length) return setPublishing(true);
    setMode("compose");
    found.forEach((issue) => issue.question && open(issue.question));
    setTarget({ field: found[0].field });
  };

  const undoLabel = removed && Object.keys(removed.conditions).length > 0 ? " 이 문항을 쓰던 표시 조건도 없앴습니다." : "";
  return (
    <>
      <PageHead title={id ? "설문 편집" : "새 설문"} description={id ?? "저장하면 설문 번호를 받습니다."}>
        <Button variant="outline" color="secondary" disabled={saving} onClick={() => onCancel(id)}>목록으로</Button>
      </PageHead>
      <div className="app-stack srv-form">
        <Segmented label="편집 화면" options={modes} value={mode} onValueChange={setMode} />
        {mode === "preview" ? <Preview values={values} /> : (
          <>
            <div className="app-stack">
              <div id={fieldId("title")}>
                <TextField label="설문 제목" required maxLength={60} autoComplete="off" value={values.title} error={errorOf("title")} readOnly={saving}
                  onChange={(event) => change({ title: event.target.value })} />
              </div>
              <TextArea label="안내 문구" rows={2} maxLength={300} value={values.description} readOnly={saving} helperText="설문의 목적과 걸리는 시간을 적습니다."
                onChange={(event) => change({ description: event.target.value })} />
            </div>
            <section className="app-stack" aria-labelledby="srv-questions-title">
              <Heading as="h2" size="sm" id="srv-questions-title">문항 {questions.length}개</Heading>
              <p className="app-hidden" role="status">{moved}</p>
              {questions.length > 0 && (
                <ol className="srv-questions">
                  {questions.map((question, index) => (
                    <QuestionCard key={question.id} questions={questions} index={index} open={opened.includes(question.id)} readOnly={saving} errorOf={errorOf}
                      invalid={issues.some((issue) => issue.question === question.id)}
                      onToggle={() => setOpened((current) => (current.includes(question.id) ? current.filter((item) => item !== question.id) : [...current, question.id]))}
                      onChange={(next) => change({ questions: questions.map((item) => (item === question ? { ...item, ...next } : item)) }, question.id)}
                      onFocusField={(field) => setTarget({ field })} onMove={(step) => move(index, step)} onRemove={() => remove(index)} />
                  ))}
                </ol>
              )}
              {removed && (
                <div className="srv-removed">
                  <p role="status">‘{questionOf(removed.question)}’ 문항을 삭제했습니다.{undoLabel}</p>
                  <Button id={fieldId("undo")} size="sm" variant="outline" color="secondary" disabled={saving} onClick={() => undo(removed)}>삭제 되돌리기</Button>
                </div>
              )}
              {errorOf("add") && <Alert severity="danger" role="alert">{errorOf("add")}</Alert>}
              <span><Button id={fieldId("add")} variant="outline" color="secondary" disabled={saving || questions.length >= maxQuestions} onClick={add}><PlusIcon />문항 추가</Button></span>
            </section>
          </>
        )}
        {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        <div className="srv-actions">
          <span className="srv-saved">{dirty ? "저장하지 않은 변경 있음" : id ? "저장됨" : "아직 저장하지 않음"}</span>
          <Button variant="outline" color="secondary" loading={saving} onClick={() => void save()}>저장</Button>
          <Button disabled={saving} onClick={askPublish}>게시</Button>
        </div>
      </div>
      <ConfirmAction open={publishing} onClose={() => setPublishing(false)} title="설문을 게시할까요?" confirmLabel="게시"
        onConfirm={async () => {
          const result = await api.publish(id, values);
          toast.show({ severity: "success", message: `‘${titleOf(values)}’ 응답을 받기 시작했습니다.` });
          setPublishing(false);
          onPublished(result.surveys, result.id);
        }}>
        게시하면 바로 응답을 받습니다. 문항은 더 이상 고칠 수 없으므로, 바꾸려면 복제해서 새 설문을 만듭니다.
      </ConfirmAction>
    </>
  );
}
