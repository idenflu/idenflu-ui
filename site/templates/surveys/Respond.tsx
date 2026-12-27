import * as React from "react";
import { Button, EmptyState, Heading, Select } from "@idenflu/idf-ui-react";
import type { SurveysApi } from "./api";
import { createId, type Survey } from "./data";
import { AnswerList, ResponseForm, type Submitted } from "./ResponseForm";
import { titleOf } from "./rules";

function Sheet({ api, survey, onDirtyChange, onChange, onOpenResults }: {
  api: SurveysApi;
  survey: Survey;
  onDirtyChange: (dirty: boolean) => void;
  onChange: (surveys: Survey[]) => void;
  onOpenResults: () => void;
}) {
  // 실패한 뒤 다시 제출해도 같은 응답으로 다루도록 새 응답을 시작할 때만 바꿉니다.
  const [key, setKey] = React.useState(createId);
  const [submitted, setSubmitted] = React.useState<Submitted | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const first = React.useRef(key);
  React.useEffect(() => { if (submitted || first.current !== key) heading.current?.focus(); }, [submitted, key]);
  return (
    <section className="app-panel app-stack srv-sheet" aria-labelledby="srv-sheet-title">
      <div>
        <Heading as="h2" size="md" id="srv-sheet-title" ref={heading} tabIndex={-1}>{submitted ? "응답을 제출했습니다" : titleOf(survey)}</Heading>
        {(submitted || survey.description) && <p className="app-note">{submitted ? `‘${titleOf(survey)}’에 저장한 답입니다.` : survey.description}</p>}
      </div>
      {submitted ? (
        <>
          <AnswerList questions={survey.questions} submitted={submitted} />
          <div className="app-row">
            <Button onClick={onOpenResults}>결과 보기</Button>
            <Button variant="outline" color="secondary" onClick={() => { setSubmitted(null); setKey(createId()); }}>다른 응답 작성</Button>
          </div>
        </>
      ) : (
        <ResponseForm key={key} questions={survey.questions} submitLabel="제출" onDirtyChange={onDirtyChange}
          onSubmit={async ({ answers, discarded }) => {
            const result = await api.submit(survey.id, key, answers);
            onChange(result.surveys);
            onDirtyChange(false);
            setSubmitted({ answers: result.answers, discarded });
          }} />
      )}
    </section>
  );
}

export function Respond({ api, surveys, selected, onSelect, onDirtyChange, onChange, onOpenSurveys, onOpenResults }: {
  api: SurveysApi;
  surveys: Survey[];
  selected: string;
  onSelect: (id: string) => void;
  onDirtyChange: (dirty: boolean) => void;
  onChange: (surveys: Survey[]) => void;
  onOpenSurveys: () => void;
  onOpenResults: (id: string) => void;
}) {
  const open = surveys.filter((survey) => survey.status === "open");
  const survey = open.find((item) => item.id === selected) ?? open[0];
  if (!survey) return (
    <EmptyState title="진행 중인 설문이 없습니다" titleAs="h2" description="설문을 게시하면 여기에서 답할 수 있습니다."
      actions={<Button variant="outline" color="secondary" onClick={onOpenSurveys}>설문 관리 열기</Button>} />
  );
  return (
    <>
      <Select className="srv-pick" label="답할 설문" options={open.map((item) => ({ value: item.id, label: titleOf(item) }))} value={survey.id} onValueChange={onSelect} />
      <Sheet key={survey.id} api={api} survey={survey} onDirtyChange={onDirtyChange} onChange={onChange} onOpenResults={() => onOpenResults(survey.id)} />
    </>
  );
}
