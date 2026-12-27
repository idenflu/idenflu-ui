/*
 * .xlsx에서 셀 값만 읽습니다. .xlsx는 XML을 담은 ZIP이므로 압축은 브라우저의 DecompressionStream으로,
 * XML은 DOMParser로 풉니다. 서식, 그림과 매크로는 읽지 않고 수식은 파일에 저장된 결과를 씁니다.
 * 파일은 누구나 만들 수 있으므로 크기, 개수와 체크섬을 확인하고, 한도를 넘으면 바로 멈춥니다.
 */
const megabyte = 1024 * 1024;
export const limits = {
  bytes: 2 * megabyte,
  /** 압축을 푼 XML 하나의 크기입니다. 작은 파일이 풀리면서 메모리를 가득 채우는 것을 막습니다. */
  part: 10 * megabyte,
  parts: 1000,
  /** 제목을 포함해 값이 있는 행과 열의 수입니다. */
  rows: 500,
  columns: 50,
};

/** problem은 값을 그대로 쓸 수 없는 이유입니다. */
export type Cell = { text: string; problem?: string };
/** line은 Excel의 행 번호입니다. 값이 없는 행은 건너뜁니다. */
export type SheetRow = { line: number; cells: Cell[] };
export type Workbook = { sheets: string[]; read: (sheet: string) => Promise<SheetRow[]> };

/** 사용자에게 그대로 보여 줄 수 있는 이유입니다. */
export class WorkbookError extends Error {}
const damaged = () => new WorkbookError("파일이 손상되었습니다. Excel에서 열어 .xlsx로 다시 저장한 뒤 올려주세요.");

type Part = { method: number; checksum: number; packed: number; size: number; offset: number };
type Archive = { bytes: Uint8Array; parts: Map<string, Part> };

function openArchive(bytes: Uint8Array): Archive {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // 목록의 위치는 파일 끝에 있고, 그 뒤에 주석이 최대 65,535바이트까지 붙을 수 있습니다.
  const first = Math.max(0, bytes.length - 22 - 0xffff);
  let end = bytes.length - 22;
  while (end >= first && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < first) throw damaged();
  const count = view.getUint16(end + 10, true);
  if (count > limits.parts) throw new WorkbookError("파일 구성이 너무 복잡합니다. 등록할 시트만 새 파일로 저장해주세요.");
  const parts = new Map<string, Part>();
  let at = view.getUint32(end + 16, true);
  for (let index = 0; index < count; index += 1) {
    if (view.getUint32(at, true) !== 0x02014b50) throw damaged();
    if (view.getUint16(at + 8, true) & 1) throw new WorkbookError("암호가 걸린 파일입니다. 암호를 풀어 저장한 뒤 올려주세요.");
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength)).toLowerCase();
    // 이름이 같은 항목이 둘이면 프로그램마다 다른 내용을 읽을 수 있습니다.
    if (parts.has(name)) throw damaged();
    parts.set(name, {
      method: view.getUint16(at + 10, true), checksum: view.getUint32(at + 16, true), packed: view.getUint32(at + 20, true),
      size: view.getUint32(at + 24, true), offset: view.getUint32(at + 42, true),
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return { bytes, parts };
}

const checksums = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value;
});
function checksumOf(bytes: Uint8Array) {
  let value = 0xffffffff;
  for (const byte of bytes) value = (value >>> 8) ^ checksums[(value ^ byte) & 0xff];
  return (value ^ 0xffffffff) >>> 0;
}

async function inflate(packed: Uint8Array, output: Uint8Array) {
  if (typeof DecompressionStream === "undefined") throw new WorkbookError("이 브라우저에서는 엑셀 파일을 읽을 수 없습니다. 최신 버전으로 업데이트해주세요.");
  let sent = 0;
  // 조금씩 넣어야 한도를 넘는 순간 멈출 수 있습니다. 한 번에 넣으면 전부 풀린 뒤에야 크기를 압니다.
  const source = new ReadableStream<BufferSource>({
    pull(controller) {
      if (sent >= packed.length) return controller.close();
      controller.enqueue(packed.slice(sent, sent + 4096));
      sent += 4096;
    },
  });
  const reader = source.pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > output.length) {
      reader.cancel().catch(() => undefined);
      throw damaged();
    }
    output.set(value, length);
    length += value.length;
  }
  if (length !== output.length) throw damaged();
}

async function readPart({ bytes, parts }: Archive, name: string): Promise<Document | null> {
  const part = parts.get(name.toLowerCase());
  if (!part) return null;
  if (part.size > limits.part) throw new WorkbookError(`압축을 푼 내용이 ${limits.part / megabyte}MB를 넘습니다. 등록할 행만 새 파일로 저장해주세요.`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(part.offset, true) !== 0x04034b50) throw damaged();
  const start = part.offset + 30 + view.getUint16(part.offset + 26, true) + view.getUint16(part.offset + 28, true);
  const packed = bytes.subarray(start, start + part.packed);
  if (packed.length !== part.packed) throw damaged();
  let content = packed;
  if (part.method === 8) await inflate(packed, content = new Uint8Array(part.size));
  else if (part.method !== 0 || part.packed !== part.size) throw damaged();
  if (checksumOf(content) !== part.checksum) throw damaged();
  const text = new TextDecoder().decode(content);
  // Excel은 DTD를 쓰지 않습니다. 엔터티를 겹쳐 메모리를 채우는 파일을 파서에 넘기지 않습니다.
  if (text.includes("<!DOCTYPE")) throw damaged();
  const xml = new DOMParser().parseFromString(text, "application/xml");
  if (xml.getElementsByTagName("parsererror").length) throw damaged();
  return xml;
}

/** 만든 프로그램마다 접두사가 다르므로 이름으로만 찾습니다. */
const all = (node: Document | Element, name: string) => [...node.getElementsByTagNameNS("*", name)];
const children = (node: Element | undefined, name: string) => [...(node?.children ?? [])].filter((child) => child.localName === name);
/** XML에 넣을 수 없는 문자는 _x000D_처럼 적혀 있습니다. */
const decode = (text: string) => text.replace(/_x([0-9a-f]{4})_/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)));
/** 한 셀 안에서 글꼴이 바뀌면 글자가 여러 조각으로 나뉩니다. 한자 위의 발음 표기(rPh)는 뺍니다. */
const textOf = (node: Element) => decode(all(node, "t").filter((text) => text.parentElement?.localName !== "rPh").map((text) => text.textContent).join(""));

/** 다른 파일과의 연결입니다. path는 ZIP 안의 경로로 바꾼 값이며 외부로 요청하지 않습니다. */
async function relationsOf(archive: Archive, part: string) {
  const folder = part.slice(0, part.lastIndexOf("/") + 1);
  const xml = await readPart(archive, `${folder}_rels/${part.slice(folder.length)}.rels`);
  return (xml ? all(xml, "Relationship") : []).map((item) => ({
    id: item.getAttribute("Id"),
    type: item.getAttribute("Type")?.split("/").pop(),
    path: decodeURIComponent(new URL(item.getAttribute("Target") ?? "", `https://archive.invalid/${folder}`).pathname.slice(1)),
  }));
}

type DateKind = "date" | "time" | undefined;
/** 날짜는 숫자로 저장되므로 표시 형식을 보고 구분합니다. */
function dateKindOf(id: number, code = ""): DateKind {
  if ((id >= 18 && id <= 21) || (id >= 45 && id <= 47)) return "time";
  if ((id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 50 && id <= 58)) return "date";
  // 따옴표, 색과 언어 표시, 이스케이프한 글자를 빼고 남은 기호로 판단합니다.
  const symbols = code.replace(/"[^"]*"|\[[^\]]*\]|[\\_*]./g, "").toLowerCase();
  if (/[yd]/.test(symbols)) return "date";
  if (/[hs]/.test(symbols)) return "time";
  return symbols.includes("m") ? "date" : undefined;
}
function dateKindsOf(xml: Document | null): DateKind[] {
  if (!xml) return [];
  const codes = new Map(all(xml, "numFmt").map((format) => [format.getAttribute("numFmtId"), format.getAttribute("formatCode") ?? ""]));
  return children(all(xml, "cellXfs")[0], "xf").map((format) => {
    const id = format.getAttribute("numFmtId");
    return dateKindOf(Number(id), codes.get(id));
  });
}

function dateText(value: number, kind: DateKind, from1904: boolean) {
  if (kind === "time" || (value < 1 && !from1904)) {
    const minutes = Math.round((value % 1) * 1440) % 1440;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  }
  const days = Math.floor(value);
  // Excel은 없는 날짜인 1900-02-29를 60으로 세므로 그 앞의 날짜는 하루 차이가 납니다.
  const start = from1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, days < 60 ? 31 : 30);
  return new Date(start + days * 86_400_000).toISOString().slice(0, 10);
}

/** 0은 A, 26은 AA입니다. */
export function columnName(index: number) {
  let name = "";
  for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
  return name;
}
function columnOf(reference: string) {
  const letters = /^([A-Z]{1,3})\d+$/.exec(reference)?.[1];
  if (!letters) throw damaged();
  return [...letters].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

type Book = { strings: string[]; dateKinds: DateKind[]; from1904: boolean };
function readCell(cell: Element, { strings, dateKinds, from1904 }: Book): Cell {
  const type = cell.getAttribute("t") ?? "n";
  if (type === "inlineStr") return { text: children(cell, "is").map(textOf).join("") };
  const raw = children(cell, "v")[0]?.textContent ?? "";
  if (type === "str") return { text: decode(raw) };
  if (!raw) return { text: "", problem: children(cell, "f").length ? "수식의 결과가 파일에 없습니다. 값을 직접 입력해주세요." : undefined };
  if (type === "e") return { text: raw, problem: `수식 오류(${raw})입니다. 값을 직접 입력해주세요.` };
  if (type === "b") return { text: raw === "1" ? "TRUE" : "FALSE" };
  if (type === "d") return { text: raw.slice(0, 10) };
  const value = Number(raw);
  if (type === "s") {
    if (strings[value] === undefined) throw damaged();
    return { text: strings[value] };
  }
  if (!Number.isFinite(value)) throw damaged();
  const kind = dateKinds[Number(cell.getAttribute("s"))];
  if (kind && value >= 0 && value < 2_958_466) return { text: dateText(value, kind, from1904) };
  // Excel은 15자리까지 표시합니다. 파일에는 0.30000000000000004처럼 적혀 있기도 합니다.
  return { text: String(Number(value.toPrecision(15))) };
}

function readRows(xml: Document, book: Book): SheetRow[] {
  const rows: SheetRow[] = [];
  let line = 0;
  for (const row of children(all(xml, "sheetData")[0], "row")) {
    const next = Number(row.getAttribute("r") ?? line + 1);
    if (!Number.isInteger(next) || next <= line) throw damaged();
    line = next;
    const cells: Cell[] = [];
    let column = -1;
    for (const item of children(row, "c")) {
      const reference = item.getAttribute("r");
      column = reference ? columnOf(reference) : column + 1;
      const cell = readCell(item, book);
      if (!cell.text.trim() && !cell.problem) continue;
      if (column >= limits.columns) throw new WorkbookError(`열은 ${limits.columns}개까지 읽습니다. ${columnName(limits.columns)}열부터 있는 값을 지워주세요.`);
      cells[column] = cell;
    }
    if (!cells.length) continue;
    if (rows.length === limits.rows) throw new WorkbookError(`제목을 포함해 ${limits.rows}행까지 읽습니다. 시트를 나눠주세요.`);
    rows.push({ line, cells: Array.from(cells, (cell) => cell ?? { text: "" }) });
  }
  if (!rows.length) throw new WorkbookError("시트에 값이 없습니다.");
  return rows;
}

/** 읽을 수 없는 이유는 모두 WorkbookError로 알립니다. */
async function explained<T>(work: () => Promise<T>) {
  try {
    return await work();
  } catch (error) {
    throw error instanceof WorkbookError ? error : damaged();
  }
}

export const openWorkbook = (file: Blob): Promise<Workbook> => explained(async () => {
  if (!file.size) throw new WorkbookError("빈 파일입니다.");
  if (file.size > limits.bytes) throw new WorkbookError(`파일은 ${limits.bytes / megabyte}MB까지 읽습니다.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  // 암호를 건 .xlsx도 구형 .xls와 같은 형식으로 감싸므로 앞부분만으로는 둘을 구분할 수 없습니다.
  if ([0xd0, 0xcf, 0x11, 0xe0].every((byte, index) => bytes[index] === byte)) throw new WorkbookError("구형 .xls이거나 암호가 걸린 파일입니다. Excel에서 암호 없이 .xlsx로 다시 저장해주세요.");
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new WorkbookError("엑셀 파일이 아닙니다. 확장자만 .xlsx로 바꾼 파일은 읽을 수 없습니다.");
  const archive = openArchive(bytes);
  const main = (await relationsOf(archive, "")).find((relation) => relation.type === "officeDocument")?.path ?? "";
  if (main.endsWith(".bin")) throw new WorkbookError(".xlsb는 읽을 수 없습니다. Excel에서 .xlsx로 다시 저장해주세요.");
  const workbook = await readPart(archive, main);
  if (workbook?.documentElement.localName !== "workbook") throw new WorkbookError("엑셀 통합 문서가 아닙니다.");

  const relations = await relationsOf(archive, main);
  const related = async (type: string) => {
    const path = relations.find((relation) => relation.type === type)?.path;
    return path ? readPart(archive, path) : null;
  };
  const strings = await related("sharedStrings");
  const book: Book = {
    strings: strings ? children(strings.documentElement, "si").map(textOf) : [],
    dateKinds: dateKindsOf(await related("styles")),
    from1904: ["1", "true"].includes(all(workbook, "workbookPr")[0]?.getAttribute("date1904") ?? ""),
  };
  const paths = new Map<string, string>();
  for (const sheet of all(workbook, "sheet")) {
    const id = [...sheet.attributes].find((attribute) => attribute.localName === "id")?.value;
    const relation = relations.find((item) => item.id === id);
    // 숨긴 시트와 차트만 있는 시트는 고를 수 없습니다.
    if (relation?.type === "worksheet" && (sheet.getAttribute("state") ?? "visible") === "visible") paths.set(sheet.getAttribute("name") ?? "", relation.path);
  }
  if (!paths.size) throw new WorkbookError("읽을 수 있는 시트가 없습니다.");
  return {
    sheets: [...paths.keys()],
    read: (sheet) => explained(async () => {
      const xml = await readPart(archive, paths.get(sheet) ?? "");
      if (!xml) throw damaged();
      return readRows(xml, book);
    }),
  };
});
