import * as React from "react";
import { BarChart, Button, Chip, EmptyState, Heading, Progress, Select, Skeleton } from "@idenflu/idf-ui-react";
import { LoadError } from "../shared/AppFrame";
import { number } from "../shared/format";
import { useLoad } from "../shared/hooks";
import type { SurveysApi } from "./api";
import { questionTypes, type Survey } from "./data";
import { fieldId, focusField } from "./fields";
import { choicesOf, conditionText, labelOf, questionOf, statuses, titleOf, type Filter, type QuestionResult } from "./rules";

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);
const shortTexts = 5;

function Texts({ texts, label }: { texts: string[]; label: string }) {
  const [all, setAll] = React.useState(false);
  return (
    <>
      <ul className="srv-texts" aria-label={label}>{texts.slice(0, all ? undefined : shortTexts).map((text, index) => <li key={index}>{text}</li>)}</ul>
      {texts.length > shortTexts && (
        <span><Button size="sm" variant="ghost" color="secondary" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "처음 5개만 보기" : `${number(texts.length - shortTexts)}개 더 보기`}</Button></span>
      )}
    </>
  );
}

function QuestionSection({ result, index, survey, matched }: { result: QuestionResult; index: number; survey: Survey; matched: number }) {
  const { question, shown, answered, counts, average, texts } = result;
  const titleId = `srv-result-${question.id}`, title = questionOf(question);
  const condition = conditionText(survey.questions, index);
  const facts = [
    `${number(shown)}명에게 표시`, `${number(answered)}명 답함`, shown > answered && `무응답 ${number(shown - answered)}명`,
    matched > shown && `조건에 맞지 않은 ${number(matched - shown)}명 제외`,
  ].filter(Boolean);
  return (
    <section className="app-panel app-stack" aria-labelledby={titleId}>
      <div>
        <Heading as="h2" size="sm" id={titleId}>{index + 1}. {title}</Heading>
        <p className="app-sub">{questionTypes[question.type]}{condition && ` · ${condition}`}</p>
      </div>
      {average !== null && <p className="srv-average">평균 <strong className="app-number">{average.toFixed(1)}점</strong></p>}
      {answered === 0 ? <p className="app-note">이 문항에 답한 사람이 없습니다.</p>
        : question.type === "text" ? <Texts texts={texts} label={`${title} 답변`} />
        : question.type === "scale" ? (
          <BarChart label={`${title} 응답 비율`} height={180} maxBarSize={36} legend="none"
            data={counts.map((item) => ({ ...item, share: percent(item.count, answered) }))} categoryKey="id" series={[{ key: "share", label: "응답 비율" }]}
            formatCategory={(item) => item.label} formatCategoryDetail={(item) => `${number(item.count)}명`} formatValue={(value) => `${value}%`} formatTick={(value) => `${value}%`} />
        ) : (
          <ul className="srv-choices">
            {counts.map((item) => {
              const share = percent(item.count, answered);
              return (
                <li key={item.id}>
                  <span>{item.label}</span>
                  <span className="app-number"><strong>{share}%</strong> {number(item.count)}명</span>
                  <Progress aria-label={`${item.label} 응답 비율`} value={share} max={100} color="primary" />
                </li>
              );
            })}
          </ul>
        )}
      <p className="app-sub app-number">{facts.join(" · ")}{question.type === "multiple" && answered > 0 && " · 여러 개를 골라 합계가 100%를 넘을 수 있습니다"}</p>
    </section>
  );
}

function Report({ api, surveys, survey, onSelect, onRespond }: { api: SurveysApi; surveys: Survey[]; survey: Survey; onSelect: (id: string) => void; onRespond: () => void }) {
  const [filter, setFilter] = React.useState<Filter>(null);
  const load = React.useCallback((signal: AbortSignal) => api.results(survey.id, filter, signal), [api, survey.id, filter]);
  const results = useLoad(load);
  const { data } = results;
  const choices = survey.questions.filter((question) => question.type !== "text");
  const chosen = choices.find((question) => question.id === filter?.question);
  return (
    <>
      <div className="srv-filter">
        <Select label="분석할 설문" options={surveys.map((item) => ({ value: item.id, label: titleOf(item) }))} value={survey.id}
          onValueChange={(id) => { setFilter(null); onSelect(id); }} />
        <div id={fieldId("filter")}>
          <Select label="응답자 조건" emptyOptionLabel="전체 응답자" disabled={survey.responses === 0} value={filter?.question ?? ""}
            options={choices.map((question) => ({ value: question.id, label: questionOf(question) }))}
            onValueChange={(id) => {
              const question = choices.find((item) => item.id === id);
              setFilter(question ? { question: id, value: choicesOf(question)[0].id } : null);
            }} />
        </div>
        {filter && chosen && (
          <Select label="고른 답" value={filter.value} options={choicesOf(chosen).map(({ id, label }) => ({ value: id, label }))} onValueChange={(value) => setFilter({ ...filter, value })} />
        )}
      </div>
      <p className="app-hidden" role="status">{results.loading ? "결과를 집계하는 중입니다." : data ? `${number(data.matched)}명의 응답을 집계했습니다.` : ""}</p>
      {results.loading && <><Skeleton shape="rounded" height={88} /><Skeleton shape="rounded" height={280} /></>}
      {results.failed && <LoadError target="결과를" onRetry={results.reload} />}
      {data?.total === 0 && (
        <EmptyState title="아직 받은 응답이 없습니다" titleAs="h2" description={survey.status === "open" ? "첫 응답이 들어오면 문항별로 집계합니다." : "응답 없이 마감한 설문입니다."}
          actions={survey.status === "open" && <Button variant="outline" color="secondary" onClick={onRespond}>응답하기</Button>} />
      )}
      {data && data.total > 0 && (
        <dl className="srv-metrics">
          <div><dt>집계한 응답</dt><dd className="app-number">{number(data.matched)}명{filter && <span className="app-sub">전체 {number(data.total)}명 중 {percent(data.matched, data.total)}%</span>}</dd></div>
          <div><dt>마지막 응답</dt><dd className="app-number">{data.latest}</dd></div>
          <div><dt>설문 상태</dt><dd><Chip size="sm" color={statuses[survey.status].color}>{statuses[survey.status].label}</Chip></dd></div>
        </dl>
      )}
      {data && data.total > 0 && data.matched === 0 && filter && chosen && (
        <EmptyState title="조건에 맞는 응답이 없습니다" titleAs="h2" description={`‘${labelOf(chosen, filter.value)}’에 답한 사람이 없습니다.`}
          actions={<Button variant="outline" color="secondary" onClick={() => { setFilter(null); focusField("filter"); }}>전체 응답자 보기</Button>} />
      )}
      {data && data.matched > 0 && (
        <div className="srv-results">
          {data.questions.map((result, index) => <QuestionSection key={result.question.id} result={result} index={index} survey={survey} matched={data.matched} />)}
        </div>
      )}
    </>
  );
}

export function Results({ api, surveys, selected, onSelect, onOpenSurveys, onRespond }: {
  api: SurveysApi;
  surveys: Survey[];
  selected: string;
  onSelect: (id: string) => void;
  onOpenSurveys: () => void;
  onRespond: (id: string) => void;
}) {
  const published = surveys.filter((survey) => survey.status !== "draft");
  const survey = published.find((item) => item.id === selected) ?? published[0];
  if (!survey) return (
    <EmptyState title="집계할 설문이 없습니다" titleAs="h2" description="설문을 게시하고 응답을 받으면 결과가 나타납니다."
      actions={<Button variant="outline" color="secondary" onClick={onOpenSurveys}>설문 관리 열기</Button>} />
  );
  return <Report api={api} surveys={published} survey={survey} onSelect={onSelect} onRespond={() => onRespond(survey.id)} />;
}
