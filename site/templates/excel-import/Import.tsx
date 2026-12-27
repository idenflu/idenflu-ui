import * as React from "react";
import { Alert, Button, Heading, Stepper } from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useFocusFallback, useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { AssetsApi, Candidate } from "./api";
import type { Asset, Issue, Values } from "./data";
import { FileStep } from "./FileStep";
import { MappingStep } from "./MappingStep";
import { ReviewStep, stateOf, type RowView } from "./ReviewStep";
import { RowDialog, type EditTarget } from "./RowDialog";
import { checkMapping, guessHeader, guessMapping, issuesOf, toImportRows, type ImportRow, type Mapping } from "./rules";
import { WorkbookError, openWorkbook, type SheetRow, type Workbook } from "./xlsx";

const steps = ["파일 선택", "열 연결", "검증과 수정", "등록 완료"] as const;

/** 열어 둔 시트입니다. 읽지 못하면 rows가 비고 error에 이유가 있습니다. */
export type Source = { book: Workbook; sheet: string; rows: SheetRow[]; headerLine: number; mapping: Mapping; error: string };

const reasonOf = (error: unknown) => (error instanceof WorkbookError ? error.message : "파일을 읽지 못했습니다. 다시 골라주세요.");
const withHeader = (rows: SheetRow[], header: SheetRow) => ({ rows, headerLine: header.line, mapping: guessMapping(header) });
async function openSheet(book: Workbook, sheet: string): Promise<Source> {
  try {
    const rows = await book.read(sheet);
    return { book, sheet, error: "", ...withHeader(rows, guessHeader(rows)) };
  } catch (error) {
    return { book, sheet, error: reasonOf(error), rows: [], headerLine: 0, mapping: {} as Mapping };
  }
}
const toCandidate = ({ key, line, values }: ImportRow): Candidate => ({ key, line, values });

export function Import({ api, departments, onRegistered, onOpenAssets, guard, confirming, onDirtyChange }: {
  api: AssetsApi;
  departments: readonly string[];
  onRegistered: (assets: Asset[]) => void;
  onOpenAssets: () => void;
  guard: (next: () => void) => void;
  confirming: boolean;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [step, setStep] = React.useState(0);
  const [files, setFiles] = React.useState<File[]>([]);
  const [source, setSource] = React.useState<Source | null>(null);
  const [mappingIssues, setMappingIssues] = React.useState<Issue[]>([]);
  const [rows, setRows] = React.useState<ImportRow[]>([]);
  const [view, setView] = React.useState<RowView>("all");
  const [changed, setChanged] = React.useState(false);
  const [registered, setRegistered] = React.useState(0);
  const [notice, setNotice] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [busy, setBusy] = React.useState<"read" | "check" | null>(null);
  const [editing, setEditing] = React.useState<EditTarget | null>(null);
  const [sending, setSending] = React.useState<number | null>(null);
  const sent = useLast(sending);
  const reading = React.useRef(0);
  const batch = React.useRef(0);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const dialogOpen = confirming || editing !== null || sending !== null;
  const keepFocus = useFocusFallback(heading, dialogOpen);

  // 단계를 옮기면 새 제목에서 이어서 탐색합니다. 확인 창이 열려 있으면 닫힌 뒤에 옮깁니다.
  const arrived = React.useRef(step);
  React.useEffect(() => {
    if (dialogOpen || arrived.current === step) return;
    arrived.current = step;
    heading.current?.focus();
  }, [step, dialogOpen]);

  const dirty = step === 2 && rows.length > 0 && (changed || registered > 0);
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const go = (next: number) => {
    setFailure("");
    setStep(next);
  };
  const restart = () => {
    reading.current += 1;
    setFiles([]);
    setSource(null);
    setRows([]);
    setBusy(null);
    go(0);
  };

  /** 먼저 고른 파일이나 시트가 늦게 읽혀도 새 결과를 덮지 않습니다. */
  const read = async (work: () => Promise<Source>) => {
    const current = (reading.current += 1);
    setBusy("read");
    setFailure("");
    setMappingIssues([]);
    try {
      const next = await work();
      if (current === reading.current) setSource(next);
    } catch (error) {
      if (current === reading.current) setFailure(reasonOf(error));
    } finally {
      if (current === reading.current) setBusy(null);
    }
  };
  const openFile = (next: File[]) => {
    setFiles(next);
    setSource(null);
    if (!next[0]) {
      reading.current += 1;
      setBusy(null);
      setFailure("");
      return;
    }
    void read(async () => {
      const book = await openWorkbook(next[0]);
      const opened = await openSheet(book, book.sheets[0]);
      // 시트가 하나뿐이면 다른 시트를 고를 수 없으므로 파일의 문제로 알립니다.
      if (opened.error && book.sheets.length === 1) throw new WorkbookError(opened.error);
      return opened;
    });
  };

  /** 형식이 맞는 행을 서버에서 확인합니다. 실패하면 고친 값을 그대로 둡니다. */
  const inspect = async (current: ImportRow[]) => {
    setBusy("check");
    setFailure("");
    setNotice("");
    try {
      const issues = issuesOf(current, departments);
      const targets = current.filter((row) => !row.checked && !issues.get(row.line)?.length);
      const rejected = targets.length ? await api.check(targets.map(toCandidate)) : {};
      const next = current.map((row) => (targets.includes(row) ? { ...row, checked: true, rejected: rejected[row.line] ?? [] } : row));
      setRows(next);
      return next;
    } catch (error) {
      setFailure(messageOf(error));
      return null;
    } finally {
      setBusy(null);
      keepFocus();
    }
  };
  const startReview = async (current: Source) => {
    const found = checkMapping(current.mapping);
    setMappingIssues(found);
    if (found.length) return;
    batch.current += 1;
    const next = toImportRows(current.rows, current.headerLine, current.mapping, `${Date.now()}-${batch.current}`);
    if (!next.length) return setFailure("제목 행 아래에 등록할 값이 없습니다. 제목 행을 다시 골라주세요.");
    const checked = await inspect(next);
    if (!checked) return;
    const issues = issuesOf(checked, departments);
    setView(checked.some((row) => issues.get(row.line)?.length) ? "problems" : "all");
    setChanged(false);
    setRegistered(0);
    go(2);
  };

  const edit = (line: number, values: Values): Issue[] => {
    const next = rows.map((row) => (row.line === line ? { ...row, values, key: `${row.key}+`, unread: [], checked: false, rejected: [] } : row));
    const found = issuesOf(next, departments).get(line) ?? [];
    if (found.length) return found;
    setRows(next);
    setChanged(true);
    setNotice("");
    setEditing(null);
    return [];
  };
  const exclude = (line: number) => {
    const left = rows.filter((row) => row.line !== line);
    setRows(left);
    setChanged(true);
    setNotice(`${line}행을 제외했습니다.`);
    setEditing(null);
    if (!left.length && registered) go(3);
    else keepFocus();
  };

  const issues = issuesOf(rows, departments);
  const ready = rows.filter((row) => stateOf(row, issues) === "ready");
  const recheck = rows.filter((row) => stateOf(row, issues) === "recheck");
  const register = async () => {
    const result = await api.register(ready.map(toCandidate));
    const left = rows.flatMap((row) => {
      const rejected = result.rejected[row.line];
      if (rejected) return [{ ...row, rejected }];
      return ready.includes(row) ? [] : [row];
    });
    const count = rows.length - left.length;
    onRegistered(result.assets);
    setRows(left);
    setRegistered(registered + count);
    if (!left.length) return go(3);
    setNotice(`${count}건을 등록했습니다.`);
    setView("problems");
    keepFocus();
  };

  const back = { variant: "outline", color: "secondary", disabled: busy !== null } as const;
  return (
    <>
      <Stepper steps={steps} currentStep={step === 3 ? steps.length : step} aria-label="등록 단계" />
      <section className="app-stack imp-step" aria-labelledby="imp-step">
        <Heading as="h2" size="md" id="imp-step" ref={heading} tabIndex={-1}>{step === 3 ? `${registered}건을 등록했습니다` : steps[step]}</Heading>
        {step === 0 && <FileStep files={files} source={source} reading={busy === "read"} failure={failure} onFilesChange={openFile} onNext={() => go(1)} />}
        {step === 1 && source && (
          <MappingStep source={source} issues={mappingIssues} failure={failure} busy={busy}
            onSheetChange={(sheet) => void read(() => openSheet(source.book, sheet))}
            onHeaderChange={(line) => {
              setSource({ ...source, ...withHeader(source.rows, source.rows.find((row) => row.line === line)!) });
              setMappingIssues([]);
              setFailure("");
            }}
            onMappingChange={(id, column) => {
              setSource({ ...source, mapping: { ...source.mapping, [id]: column } });
              setMappingIssues([]);
            }}
            onBack={() => go(0)} onNext={() => void startReview(source)} />
        )}
        {step === 2 && (
          <>
            <ReviewStep rows={rows} issues={issues} view={view} notice={notice} busy={busy !== null} onViewChange={setView}
              onEdit={(row) => setEditing({ row, issues: issues.get(row.line) ?? [] })} />
            {failure && <Alert severity="danger" role="alert">{failure} 고친 값은 그대로 있습니다.</Alert>}
            <div className="imp-actions">
              {registered > 0
                ? <Button {...back} onClick={() => guard(() => go(3))}>남은 행 두고 마치기</Button>
                : <Button {...back} onClick={() => guard(() => go(1))}>열 연결로</Button>}
              {recheck.length > 0
                ? <Button loading={busy === "check"} onClick={() => void inspect(rows)}>{recheck.length}행 다시 검증</Button>
                : <Button disabled={!ready.length} onClick={() => setSending(ready.length)}>{ready.length}건 등록</Button>}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            {rows.length > 0 && <p className="app-note">등록하지 않은 {rows.length}행은 원본 파일에서 고쳐 다시 올릴 수 있습니다.</p>}
            <div className="app-row">
              <Button onClick={() => { restart(); onOpenAssets(); }}>자산 목록 보기</Button>
              <Button variant="outline" color="secondary" onClick={restart}>다른 파일 등록</Button>
            </div>
          </>
        )}
      </section>
      <RowDialog target={editing} departments={departments} onSave={edit} onExclude={exclude} onClose={() => setEditing(null)} />
      <ConfirmAction open={sending !== null} onClose={() => setSending(null)} title={`자산 ${sent}건을 등록할까요?`} confirmLabel="등록" onConfirm={register}>
        {sending !== null && rows.length > sending ? `검증을 통과한 행만 등록합니다. 나머지 ${rows.length - sending}행은 화면에 남습니다.` : "검증을 통과한 모든 행을 등록합니다."}
      </ConfirmAction>
    </>
  );
}
