import * as React from "react";
import { Alert, Button, Heading, Radio, RadioGroup, Select, TextArea, useToast } from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { Rejection, messageOf } from "../shared/server";
import type { InspectionsApi } from "./api";
import { reasons, type Inspection, type Result, type Verdict } from "./data";
import { FindingSummary } from "./Findings";
import { PhotoField } from "./Photos";
import { checkResults, openFindings, roundName, targetsOf, type Issues } from "./rules";

/** 항목마다 판정하고, 부적합이면 사유와 사진을 받습니다. 재검사에서는 부적합이었던 항목만 표시합니다. */
export function Checklist({ api, inspection, onSaved, onDirtyChange }: {
  api: InspectionsApi;
  inspection: Inspection;
  onSaved: (inspections: Inspection[]) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const toast = useToast();
  const { id, round } = inspection, items = targetsOf(inspection), previous = openFindings(inspection);
  const [results, setResults] = React.useState(inspection.results);
  const [saved, setSaved] = React.useState(results);
  const [issues, setIssues] = React.useState<Issues>({});
  const [reported, setReported] = React.useState(0);
  const [failure, setFailure] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null);
  // 사진은 id로 비교합니다. 파일 내용은 바뀌지 않습니다.
  const dirty = JSON.stringify(results) !== JSON.stringify(saved);
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  // 오류를 그린 뒤 화면 순서로 첫 입력에 포커스를 옮깁니다.
  React.useEffect(() => {
    if (reported) form.current?.querySelector<HTMLElement>('[data-invalid="true"] :is(input:not([type="hidden"]), button)')?.focus();
  }, [reported]);

  const change = (itemId: string, field: keyof Result, update: (result: Result) => Result) => {
    setResults((current) => ({ ...current, [itemId]: update(current[itemId]) }));
    setIssues(({ [`${itemId}.${field}`]: _fixed, ...rest }) => rest);
    setFailure("");
  };
  const report = (found: Issues) => {
    setIssues(found);
    setReported((count) => count + 1);
  };
  const saveDraft = async () => {
    setSaving(true);
    setFailure("");
    try {
      const next = await api.saveDraft(id, round, results);
      setSaved(results);
      onSaved(next);
      toast.show({ severity: "success", message: "검사 내용을 임시 저장했습니다." });
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setSaving(false);
    }
  };
  const complete = async () => {
    try {
      const next = await api.complete(id, round, results);
      onDirtyChange(false);
      toast.show({ severity: "success", message: failed ? `${roundName(round)}를 완료했습니다. 시정 조치를 기록해주세요.` : `${roundName(round)}를 합격으로 완료했습니다.` });
      onSaved(next);
    } catch (error) {
      if (!(error instanceof Rejection) || !error.field) throw error;
      setConfirming(false);
      report({ [error.field]: error.message });
    }
  };

  const judged = items.filter((item) => results[item.id].verdict).length;
  const failed = items.filter((item) => results[item.id].verdict === "fail").length;
  const errorOf = (itemId: string, field: keyof Result) => issues[`${itemId}.${field}`];
  return (
    <form ref={form} noValidate className="app-stack" aria-labelledby="qc-checklist" onSubmit={(event) => {
      event.preventDefault();
      if (saving) return;
      const found = checkResults(items, results);
      if (Object.keys(found).length) return report(found);
      setFailure("");
      setConfirming(true);
    }}>
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="qc-checklist">{roundName(round)}</Heading>
        <span role="status" className="qc-progress">{items.length}개 중 {judged}개 판정 · 부적합 {failed}개</span>
      </div>
      <ol className="qc-items">
        {items.map((item) => {
          const result = results[item.id], before = previous.find((finding) => finding.itemId === item.id);
          return (
            <li key={item.id} className="app-stack">
              {before && (
                <>
                  <Heading as="h3" size="sm">{item.name} · {roundName(before.round)} 기록</Heading>
                  <FindingSummary finding={before} name={item.name} />
                </>
              )}
              <div data-invalid={errorOf(item.id, "verdict") ? "true" : undefined}>
                <RadioGroup label={item.name} required orientation="horizontal" helperText={item.standard} value={result.verdict} disabled={saving}
                  error={errorOf(item.id, "verdict") && `${errorOf(item.id, "verdict")} 기준: ${item.standard}`}
                  onValueChange={(verdict) => change(item.id, "verdict", (current) => ({ ...current, verdict: verdict as Verdict }))}>
                  <Radio value="pass" label="적합" />
                  <Radio value="fail" label="부적합" />
                </RadioGroup>
              </div>
              {result.verdict === "fail" && (
                <div role="group" aria-label={`${item.name} 불량 내용`} className="app-fields qc-defect">
                  <div data-invalid={errorOf(item.id, "reason") ? "true" : undefined}>
                    <Select label="불량 사유" required options={reasons} value={result.reason} error={errorOf(item.id, "reason")} readOnly={saving}
                      onValueChange={(reason) => change(item.id, "reason", (current) => ({ ...current, reason }))} />
                  </div>
                  <TextArea label="상세 내용" rows={2} maxLength={300} value={result.note} readOnly={saving}
                    onChange={(event) => { const note = event.target.value; change(item.id, "note", (current) => ({ ...current, note })); }} />
                  <div className="app-wide" data-invalid={errorOf(item.id, "photos") ? "true" : undefined}>
                    <PhotoField label={`${item.name} 불량 사진`} required helperText="불량 부위가 보이게 찍어주세요." photos={result.photos} error={errorOf(item.id, "photos")} disabled={saving}
                      onChange={(update) => change(item.id, "photos", (current) => ({ ...current, photos: update(current.photos) }))} />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
      <div className="qc-actions">
        <span className="qc-saved">{dirty ? "저장하지 않은 변경 있음" : judged ? "저장됨" : ""}</span>
        <Button variant="outline" color="secondary" loading={saving} onClick={() => void saveDraft()}>임시 저장</Button>
        <Button type="submit" disabled={saving}>{round > 1 ? "재검사 완료" : "검사 완료"}</Button>
      </div>
      <ConfirmAction open={confirming} onClose={() => setConfirming(false)} title={`${roundName(round)}를 완료할까요?`} confirmLabel="완료" onConfirm={complete}>
        {failed ? `부적합 ${failed}건을 시정 조치로 넘깁니다.` : "모두 적합이므로 합격으로 마칩니다."} 완료한 뒤에는 이번 판정을 고칠 수 없습니다.
      </ConfirmAction>
    </form>
  );
}
