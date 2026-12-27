import * as React from "react";
import { Alert, Button, Heading, Select } from "@idenflu/idf-ui-react";
import { fields, type FieldId, type Issue } from "./data";
import type { Source } from "./Import";
import { headerChoices } from "./rules";
import { columnName, type SheetRow } from "./xlsx";

const brief = (text: string, length: number) => (text.length > length ? `${text.slice(0, length)}…` : text);
const headerLabel = (row: SheetRow) => `${row.line}행 · ${brief(row.cells.map((cell) => cell.text.trim()).filter(Boolean).join(", "), 40)}`;

export function MappingStep({ source, issues, failure, busy, onSheetChange, onHeaderChange, onMappingChange, onBack, onNext }: {
  source: Source;
  issues: readonly Issue[];
  failure: string;
  busy: "read" | "check" | null;
  onSheetChange: (sheet: string) => void;
  onHeaderChange: (line: number) => void;
  onMappingChange: (id: FieldId, column: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { book, rows, headerLine, mapping } = source;
  const selects = React.useRef<Partial<Record<FieldId, HTMLButtonElement | null>>>({});
  React.useEffect(() => {
    if (issues.length) selects.current[issues[0].field]?.focus();
  }, [issues]);

  const header = rows.find((row) => row.line === headerLine);
  const data = rows.filter((row) => row.line > headerLine);
  const width = Math.max(0, ...rows.filter((row) => row.line >= headerLine).map((row) => row.cells.length));
  const columns = Array.from({ length: width }, (_, index) => ({
    value: String(index), label: `${columnName(index)}열 · ${brief(header?.cells[index]?.text.trim() || "제목 없음", 30)}`,
  }));
  const exampleOf = (column: string) => {
    const texts = data.map((row) => row.cells[Number(column)]?.text.trim()).filter(Boolean).slice(0, 2);
    return texts.length ? `예: ${texts.map((text) => brief(text!, 20)).join(", ")}` : "값이 없는 열입니다.";
  };
  return (
    <>
      <div className="app-fields">
        {book.sheets.length > 1 && (
          <Select label="시트" value={source.sheet} options={book.sheets.map((name) => ({ value: name, label: name }))} readOnly={busy !== null} onValueChange={onSheetChange} />
        )}
        {header && (
          <Select label="제목 행" value={String(headerLine)} options={headerChoices(rows).map((row) => ({ value: String(row.line), label: headerLabel(row) }))}
            readOnly={busy !== null} helperText={`이 행 아래의 ${data.length}행을 읽습니다.`} onValueChange={(line) => onHeaderChange(Number(line))} />
        )}
      </div>
      {source.error && <Alert severity="danger" role="alert">{source.error}</Alert>}
      {header && (
        <section className="app-stack" aria-labelledby="imp-mapping">
          <div>
            <Heading as="h3" size="sm" id="imp-mapping">등록할 항목</Heading>
            <p className="app-note">제목이 같은 열은 자동으로 연결했습니다. 연결하지 않은 열은 등록하지 않습니다.</p>
          </div>
          <div className="app-fields">
            {fields.map(({ id, label, required }) => (
              <Select key={id} ref={(node) => { selects.current[id] = node; }} label={label} required={required} options={columns} value={mapping[id]}
                placeholder="열을 골라주세요" emptyOptionLabel={required ? undefined : "연결 안 함"} readOnly={busy !== null}
                error={issues.find((issue) => issue.field === id)?.message} helperText={mapping[id] ? exampleOf(mapping[id]) : undefined}
                onValueChange={(column) => onMappingChange(id, column)} />
            ))}
          </div>
        </section>
      )}
      {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
      <div className="imp-actions">
        <Button variant="outline" color="secondary" disabled={busy !== null} onClick={onBack}>이전</Button>
        <Button loading={busy !== null} disabled={!header} onClick={onNext}>검증</Button>
      </div>
    </>
  );
}
