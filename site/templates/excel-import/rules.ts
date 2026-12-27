import { categories, fields, type FieldId, type Issue, type Values } from "./data";
import type { SheetRow } from "./xlsx";

/** 항목마다 연결한 열의 순서입니다. 연결하지 않았으면 빈 문자열입니다. */
export type Mapping = Record<FieldId, string>;

export type ImportRow = {
  /** Excel의 행 번호입니다. 화면에서도 이 번호로 행을 찾습니다. */
  line: number;
  /** 서버가 같은 요청을 두 번 처리하지 않게 하는 값입니다. 내용을 고치면 바꿉니다. */
  key: string;
  values: Values;
  /** 파일에서 값을 읽지 못한 이유입니다. */
  unread: Issue[];
  /** 지금 값을 서버에서 확인했는지 나타냅니다. */
  checked: boolean;
  /** 서버가 확인하고 거절한 이유입니다. */
  rejected: Issue[];
};

const plain = (text: string) => text.replace(/\s/g, "").toLowerCase();
/** 이름이 같은 열을 찾습니다. 한 열은 한 항목에만 연결합니다. */
export function guessMapping(header: SheetRow): Mapping {
  const titles = header.cells.map((cell) => plain(cell.text));
  const used = new Set<number>();
  return Object.fromEntries(fields.map(({ id, label, aliases }) => {
    const index = titles.findIndex((title, column) => !used.has(column) && [label, ...aliases].some((name) => plain(name) === title));
    if (index >= 0) used.add(index);
    return [id, index >= 0 ? String(index) : ""];
  })) as Mapping;
}

export const headerChoices = (rows: readonly SheetRow[]) => rows.slice(0, 10);
/** 표 위에 문서 제목을 적은 파일이 많으므로 아는 열 이름이 가장 많은 행을 제목 행으로 봅니다. */
export function guessHeader(rows: readonly SheetRow[]) {
  const score = (row: SheetRow) => Object.values(guessMapping(row)).filter(Boolean).length;
  return headerChoices(rows).reduce((best, row) => (score(row) > score(best) ? row : best));
}

export function checkMapping(mapping: Mapping): Issue[] {
  return fields.flatMap(({ id, required }, index) => {
    if (!mapping[id]) return required ? [{ field: id, message: "값을 읽을 열을 골라주세요." }] : [];
    const same = fields.slice(0, index).find((other) => mapping[other.id] === mapping[id]);
    return same ? [{ field: id, message: `${same.label}에 이미 연결한 열입니다.` }] : [];
  });
}

/** 뜻이 분명한 표기만 맞춥니다. ‘1,250,000원’은 1250000으로, ‘2026. 3. 9.’는 2026-03-09로 바꿉니다. */
export function normalize(values: Values): Values {
  const next = Object.fromEntries(fields.map(({ id }) => [id, values[id].trim()])) as Values;
  const date = /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*[.일]?$/.exec(next.acquiredOn);
  return {
    ...next,
    assetNo: next.assetNo.toUpperCase(),
    acquiredOn: date ? `${date[1]}-${date[2].padStart(2, "0")}-${date[3].padStart(2, "0")}` : next.acquiredOn,
    price: next.price.replace(/[,\s원₩]/g, ""),
  };
}

export function toImportRows(rows: readonly SheetRow[], headerLine: number, mapping: Mapping, batch: string): ImportRow[] {
  return rows.filter((row) => row.line > headerLine).map((row) => {
    const cellOf = (id: FieldId) => (mapping[id] ? row.cells[Number(mapping[id])] : undefined);
    return {
      line: row.line,
      key: `${batch}-${row.line}`,
      values: normalize(Object.fromEntries(fields.map(({ id }) => [id, cellOf(id)?.text ?? ""])) as Values),
      unread: fields.flatMap(({ id }) => {
        const message = cellOf(id)?.problem;
        return message ? [{ field: id, message }] : [];
      }),
      checked: false,
      rejected: [],
    };
  });
}

function isDate(text: string) {
  const date = new Date(`${text}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}
const brief = (text: string) => (text.length > 20 ? `${text.slice(0, 20)}…` : text);

/** 행 하나의 형식을 확인합니다. 화면과 서버가 같은 규칙을 씁니다. */
export function checkValues(values: Values, departments: readonly string[]): Issue[] {
  const rules: Record<FieldId, [valid: boolean, message: string]> = {
    assetNo: [/^[A-Z]{2}-\d{4}-\d{3}$/.test(values.assetNo), "IT-2026-001 형식으로 입력해주세요."],
    name: [values.name.length <= 60, "60자 이내로 입력해주세요."],
    category: [categories.includes(values.category), `목록에 없는 분류입니다: ${brief(values.category)}`],
    department: [departments.includes(values.department), `목록에 없는 부서입니다: ${brief(values.department)}`],
    acquiredOn: [isDate(values.acquiredOn), "있는 날짜를 2026-01-31 형식으로 입력해주세요."],
    price: [/^\d{1,11}$/.test(values.price), "0 이상의 정수를 11자리까지 입력해주세요."],
    memo: [values.memo.length <= 200, "200자 이내로 입력해주세요."],
  };
  return fields.flatMap(({ id, required }) => {
    if (!values[id]) return required ? [{ field: id, message: "값이 비어 있습니다." }] : [];
    const [valid, message] = rules[id];
    return valid ? [] : [{ field: id, message }];
  });
}

/** 행마다 고칠 내용을 모읍니다. 같은 파일 안의 중복은 고칠 때마다 다시 확인합니다. */
export function issuesOf(rows: readonly ImportRow[], departments: readonly string[]): Map<number, Issue[]> {
  const lines = new Map<string, number[]>();
  for (const { line, values } of rows) if (values.assetNo) lines.set(values.assetNo, [...(lines.get(values.assetNo) ?? []), line]);
  return new Map(rows.map((row) => {
    const others = (lines.get(row.values.assetNo) ?? []).filter((line) => line !== row.line);
    const duplicate: Issue[] = others.length
      ? [{ field: "assetNo", message: `${others.slice(0, 3).join(", ")}행${others.length > 3 ? ` 외 ${others.length - 3}행` : ""}과 자산번호가 같습니다.` }]
      : [];
    const found = [...row.unread, ...checkValues(row.values, departments), ...duplicate, ...row.rejected];
    // 한 항목에는 먼저 고칠 이유 하나만 보여 줍니다.
    return [row.line, found.filter((issue, index) => found.findIndex((other) => other.field === issue.field) === index)];
  }));
}
