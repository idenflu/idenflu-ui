import * as React from "react";
import {
  Alert, Box, Button, ConfirmDialog, DataGrid, FileUpload, Segmented, Text, type DataGridColumn,
} from "@idenflu/idf-ui-react";

const fields = ["employeeId", "name", "email", "joinedOn"] as const;
type Field = (typeof fields)[number];
const headers: Record<Field, string> = { employeeId: "사번", name: "이름", email: "이메일", joinedOn: "입사일" };
const maxBytes = 100 * 1024;
const maxRows = 100;

type Values = Record<Field, string>;
type Status = "ready" | "error" | "edited" | "done";
type ImportRow = Values & {
  id: string;
  /** 제목 줄을 1행으로 센 파일의 줄 번호입니다. */
  line: number;
  status: Status;
  problems: string[];
  /** 서버가 거부한 이유입니다. 행을 고치면 지웁니다. */
  rejected?: string;
  /** 읽은 열 수가 다를 때의 안내입니다. 행을 고치면 지웁니다. */
  shape?: string;
};
const statusLabel: Record<Status, string> = { ready: "정상", error: "오류", edited: "검증 필요", done: "등록 완료" };

const samples = [
  {
    label: "정상·오류 혼합 예제",
    name: "담당자-혼합.csv",
    text: "\uFEFF" + [
      "사번,이름,이메일,입사일",
      "E-1001,김서연,seoyeon@example.com,2027-01-04",
      "E-1002,이도윤,doyun@example.com,2027-01-04",
      "E-1003,,jiwoo@example.com,2027-01-11",
      "E-1004,박지훈,jihoon.example.com,2027-02-30",
      "E-1002,최하은,haeun@example.com,2027-01-18",
      "E-1005,정민수,minsu@example.com,2027-01-18",
    ].join("\r\n") + "\r\n",
  },
  { label: "빈 파일", name: "담당자-빈파일.csv", text: "" },
  { label: "열 구조 오류 예제", name: "담당자-열오류.csv", text: "\uFEFF이름,부서\r\n김서연,디자인\r\n" },
];

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 쉼표와 큰따옴표를 쓰는 CSV를 읽습니다. 빈 줄은 건너뛰되 줄 번호에는 셉니다. */
function parseCsv(text: string) {
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const records: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let start = 1;
  const endRecord = () => {
    cells.push(cell);
    if (cells.some((value) => value.trim() !== "")) records.push({ line: start, cells });
    cells = [];
    cell = "";
  };
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (character === "\n") line += 1;
    if (quoted) {
      if (character !== '"') cell += character;
      else if (source[index + 1] === '"') { cell += '"'; index += 1; }
      else quoted = false;
    } else if (character === '"' && cell === "") quoted = true;
    else if (character === ",") { cells.push(cell); cell = ""; }
    else if (character === "\n") { endRecord(); start = line; }
    else cell += character;
  }
  if (quoted) throw new Error(`${start}번째 줄의 큰따옴표가 닫히지 않았습니다.`);
  endRecord();
  return records;
}

/** 파일 전체를 거부할 구조 오류는 Error로 던집니다. */
function readRows(text: string): ImportRow[] {
  if (text.includes("\uFFFD")) throw new Error("UTF-8로 저장한 CSV만 읽을 수 있습니다.");
  const [header, ...records] = parseCsv(text);
  if (!header) throw new Error("빈 파일입니다. 제목 줄과 데이터 행이 필요합니다.");
  // 이어 붙인 문자열로 비교하면 첫 줄 전체를 따옴표로 묶은 한 열도 통과하므로 열마다 확인합니다.
  const names = header.cells.map((value) => value.trim());
  if (names.length !== fields.length || fields.some((field, index) => names[index] !== headers[field])) {
    const expected = fields.map((field) => headers[field]).join(", ");
    throw new Error(`열 구조가 다릅니다. 첫 줄의 열은 ${fields.length}개이며 순서는 ${expected}입니다. 받은 첫 줄은 ${names.length}개 열(${names.map((name) => `‘${name}’`).join(", ")})입니다.`);
  }
  if (!records.length) throw new Error("등록할 데이터 행이 없습니다.");
  if (records.length > maxRows) throw new Error(`데이터 행은 ${maxRows}개까지 읽을 수 있습니다. 파일을 나눠 주세요.`);
  return records.map(({ line, cells }) => ({
    id: `line-${line}`,
    line,
    employeeId: (cells[0] ?? "").trim(),
    name: (cells[1] ?? "").trim(),
    email: (cells[2] ?? "").trim(),
    joinedOn: (cells[3] ?? "").trim(),
    status: "edited",
    problems: [],
    shape: cells.length === fields.length ? undefined : `열이 ${cells.length}개입니다. 네 값을 확인해주세요.`,
  }));
}

const isDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/** 화면의 검사입니다. 서버는 같은 규칙과 기존 데이터의 중복을 다시 확인해야 합니다. */
function validate(rows: readonly ImportRow[]): ImportRow[] {
  return rows.map((row) => {
    if (row.status === "done") return row;
    const problems: string[] = [];
    for (const field of fields) if (!row[field]) problems.push(`${headers[field]}: 필수값이 비어 있습니다.`);
    if (row.employeeId && !/^E-\d{4}$/.test(row.employeeId)) problems.push("사번: E-와 숫자 4자리로 입력합니다.");
    if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) problems.push("이메일: 주소 형식이 올바르지 않습니다.");
    if (row.joinedOn && !isDate(row.joinedOn)) problems.push("입사일: 있는 날짜를 YYYY-MM-DD로 입력합니다.");
    for (const field of ["employeeId", "email"] as const) {
      const same = rows.filter((other) => other.id !== row.id && row[field] && other[field].toLowerCase() === row[field].toLowerCase());
      if (same.length) problems.push(`${headers[field]}: ${same.map((other) => `${other.line}행`).join(", ")}과 중복됩니다.`);
    }
    if (row.shape) problems.push(row.shape);
    if (row.rejected) problems.push(row.rejected);
    return { ...row, problems, status: problems.length ? "error" : "ready" };
  });
}

/**
 * 모의 서버입니다. 처리한 요청 키를 기억해 같은 요청이 다시 와도 한 번만 만들고, 이미 있는
 * 사번과 이메일은 거부합니다. 실제 서버도 이 두 가지를 저장소에서 보장해야 합니다.
 */
function createServer() {
  const requests = new Set<string>();
  const people = new Map<string, Values>();
  return async (rows: readonly { key: string; values: Values }[]) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    const results = rows.map(({ key, values }) => {
      if (requests.has(key)) return {};
      if (people.has(values.employeeId)) return { reason: "사번: 이미 등록된 사번입니다." };
      // minsu@example.com은 다른 담당자가 이미 쓰는 주소입니다.
      const used = values.email === "minsu@example.com" || [...people.values()].some((person) => person.email === values.email);
      if (used) return { reason: "이메일: 서버에서 다른 담당자가 사용 중입니다." };
      requests.add(key);
      people.set(values.employeeId, values);
      return {};
    });
    return { results, total: people.size };
  };
}

export function CsvImportExample() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [rows, setRows] = React.useState<ImportRow[]>([]);
  const [fileError, setFileError] = React.useState("");
  const [view, setView] = React.useState("all");
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [requestError, setRequestError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [total, setTotal] = React.useState(0);
  const [finished, setFinished] = React.useState(0);
  const [server] = React.useState(createServer);
  const reading = React.useRef(0);
  const summary = React.useRef<HTMLParagraphElement>(null);

  const count = (status: Status) => rows.filter((row) => row.status === status).length;
  const ready = rows.filter((row) => row.status === "ready");
  const visible = view === "problems" ? rows.filter((row) => row.status === "error" || row.status === "edited") : rows;

  React.useEffect(() => {
    if (finished) summary.current?.focus();
  }, [finished]);

  // 파일을 바꾸거나 빼면 이전 파일의 행과 안내를 모두 지웁니다.
  async function load(next: File[]) {
    const current = ++reading.current;
    setFiles(next);
    setRows([]);
    setFileError("");
    setNotice("");
    setView("all");
    if (!next[0]) return;
    try {
      const text = await next[0].text();
      // 먼저 고른 파일이 늦게 읽혀도 새 결과를 덮지 않습니다.
      if (current !== reading.current) return;
      setRows(validate(readRows(text).map((row) => ({ ...row, id: `${current}-${row.id}` }))));
    } catch (error) {
      if (current === reading.current) setFileError((error as Error).message);
    }
  }

  async function register() {
    const sending = ready;
    setPending(true);
    setRequestError("");
    try {
      const { results, total } = await server(sending.map((row) => ({
        key: row.id,
        values: { employeeId: row.employeeId, name: row.name, email: row.email, joinedOn: row.joinedOn },
      })));
      const reasons = new Map(sending.map((row, index) => [row.id, results[index].reason]));
      const failed = results.filter((result) => result.reason).length;
      setRows((list) => list.map((row) => {
        if (!reasons.has(row.id)) return row;
        const reason = reasons.get(row.id);
        return reason ? { ...row, status: "error", rejected: reason, problems: [reason] } : { ...row, status: "done", problems: [] };
      }));
      setTotal(total);
      setNotice(`${sending.length - failed}명을 등록했습니다.${failed ? ` ${failed}행은 실패했습니다. 오류 행을 고친 뒤 다시 검증해 보내세요.` : ""}`);
      if (failed) setView("problems");
      setConfirmOpen(false);
      setFinished((value) => value + 1);
    } catch {
      setRequestError("등록 결과를 받지 못했습니다. 다시 시도하면 같은 요청 키로 보냅니다.");
    } finally {
      setPending(false);
    }
  }

  const columns: DataGridColumn<ImportRow>[] = [
    { id: "line", header: "원본 행", accessor: (row) => row.line, cell: (row) => `${row.line}행`, width: 88, minWidth: 88, card: "title" },
    { id: "status", header: "상태", accessor: (row) => statusLabel[row.status], width: 104, card: "aside" },
    ...fields.map((field): DataGridColumn<ImportRow> => ({
      id: field,
      header: headers[field],
      accessor: (row) => row[field],
      cell: (row) => row[field] || <span style={{ color: "var(--ids-text-secondary)" }}>빈 값</span>,
      editable: (row) => row.status !== "done" && !pending,
      width: field === "email" ? 220 : 128,
    })),
    {
      id: "problems", header: "오류 위치와 이유", accessor: (row) => row.problems.join(" "), sortable: false, minWidth: 260, flex: 1,
      cell: (row) => row.problems.length ? (
        <Box as="span" display="grid">
          {row.problems.map((problem) => <span key={problem}>{problem}</span>)}
        </Box>
      ) : row.status === "edited" ? "고친 값을 다시 검증하세요." : "없음",
    },
  ];

  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        {samples.map((sample) => (
          <Button key={sample.name} variant="outline" color="secondary" onClick={() => download(sample.name, sample.text)}>
            {sample.label} 내려받기
          </Button>
        ))}
      </Box>
      <FileUpload
        label="담당자 CSV"
        accept=".csv"
        maxSizeBytes={maxBytes}
        files={files}
        onFilesChange={load}
        disabled={pending}
        helperText={`UTF-8 CSV 1개, 100KB·${maxRows}행까지. 첫 줄은 사번,이름,이메일,입사일입니다.`}
      />
      {fileError && <Alert severity="danger" role="alert">{fileError}</Alert>}
      {rows.length > 0 && (
        <>
          <Text as="p" ref={summary} tabIndex={-1} role="status">
            {notice} 전체 {rows.length}행 · 정상 {count("ready")} · 오류 {count("error")} · 검증 필요 {count("edited")} · 등록 완료 {count("done")} · 서버에 등록된 담당자 {total}명
          </Text>
          <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-03)">
            <Segmented
              label="표시할 행"
              value={view}
              onValueChange={setView}
              options={[{ value: "all", label: "전체" }, { value: "problems", label: "오류 행만" }]}
            />
            <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
              <Button variant="outline" disabled={!count("edited") || pending} onClick={() => setRows(validate)}>다시 검증</Button>
              <Button
                disabled={!ready.length || pending}
                onClick={() => { setRequestError(""); setConfirmOpen(true); }}
              >
                {ready.length}명 등록
              </Button>
            </Box>
          </Box>
          <DataGrid
            label="가져온 담당자"
            rows={visible}
            columns={columns}
            getRowId={(row) => row.id}
            getRowLabel={(row) => `${row.line}행`}
            cardBreakpoint={720}
            emptyMessage="표시할 오류 행이 없습니다."
            onCellEdit={({ row, columnId, value }) => {
              const field = columnId as Field;
              if (value.trim() === row[field]) return;
              setRows((list) => list.map((item) => item.id === row.id
                ? { ...item, [field]: value.trim(), status: "edited", problems: [], rejected: undefined, shape: undefined }
                : item));
            }}
          />
        </>
      )}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`담당자 ${ready.length}명을 등록할까요?`}
        description={`검증을 통과한 ${ready.length}행만 보냅니다. 오류 ${count("error")}행과 검증 필요 ${count("edited")}행은 제외합니다.`}
        confirmLabel="등록"
        pendingLabel="등록하고 있습니다."
        pending={pending}
        error={requestError}
        onConfirm={register}
      />
    </Box>
  );
}
