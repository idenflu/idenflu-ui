import * as React from "react";
import { Alert, Button, EmptyState, Heading } from "@idenflu/idf-ui-react";
import type { SurveyValues } from "./data";
import { AnswerList, ResponseForm, type Submitted } from "./ResponseForm";
import { sourceOf, titleOf } from "./rules";

/** 저장하지 않은 내용까지 포함해 응답자에게 보일 모습입니다. 여기서 답한 내용은 서버로 보내지 않습니다. */
export function Preview({ values }: { values: SurveyValues }) {
  const { questions } = values;
  const [submitted, setSubmitted] = React.useState<Submitted | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const [round, setRound] = React.useState(0);
  React.useEffect(() => { if (submitted || round) heading.current?.focus(); }, [submitted, round]);
  const broken = questions.flatMap((question, index) => (question.condition && !sourceOf(questions, index) ? [`${index + 1}번`] : []));

  if (!questions.length) return <EmptyState title="미리 볼 문항이 없습니다" titleAs="h2" description="문항 구성에서 문항을 추가하세요." />;
  return (
    <section className="app-panel app-stack srv-sheet" aria-labelledby="srv-preview-title">
      <div>
        <Heading as="h2" size="md" id="srv-preview-title" ref={heading} tabIndex={-1}>{submitted ? "이렇게 제출됩니다" : titleOf(values)}</Heading>
        <p className="app-note">{submitted ? "미리 응답한 내용은 저장하거나 집계하지 않습니다." : values.description || "안내 문구가 없습니다."}</p>
      </div>
      {!submitted && broken.length > 0 && <Alert severity="warning">{broken.join(", ")} 문항은 표시 조건이 잘못되어 나타나지 않습니다.</Alert>}
      {submitted ? (
        <>
          <AnswerList questions={questions} submitted={submitted} />
          <span><Button variant="outline" color="secondary" onClick={() => { setSubmitted(null); setRound((count) => count + 1); }}>처음부터 다시 답하기</Button></span>
        </>
      ) : <ResponseForm key={round} questions={questions} submitLabel="제출 내용 확인" onSubmit={setSubmitted} />}
    </section>
  );
}
