import * as React from "react";
import {
  Box, Button, Caption, DatePicker, Grid, Heading, IconButton, NumberField, Select, Table, TableBody, TableCell, TableHeader,
  TableHeaderCell, TableRow, TextField, type DateValue,
} from "@idenflu/idf-ui-react";
import { PlusIcon, TrashIcon } from "@idenflu/idf-ui-react/icons";

type Product = { code: string; name: string; price: number };
/** id names the row, not its order or product, so both can change without mixing up the rows. */
type Line = { id: string; product: string; quantity: string };

const partnerOptions = [
  { value: "hanbit", label: "한빛물산" },
  { value: "seojin", label: "서진로지스" },
  { value: "daesung", label: "대성오토메이션" },
];
const products: Product[] = [
  { code: "CV-120", name: "벨트 컨베이어 1.2m", price: 1250000 },
  { code: "SN-011", name: "광전 센서", price: 48000 },
  { code: "CB-030", name: "제어 케이블 3m", price: 9500 },
  { code: "MT-075", name: "기어드 모터 0.75kW", price: 320000 },
  { code: "PL-200", name: "제어반 PLC 모듈", price: 890000 },
  { code: "ST-010", name: "비상 정지 스위치", price: 27000 },
];
const productOptions = products.map(({ code, name }) => ({ value: code, label: name }));
const productOf = (line: Line) => products.find((product) => product.code === line.product);
const initialLines: Line[] = [
  { id: "line-1", product: "CV-120", quantity: "2" },
  { id: "line-2", product: "SN-011", quantity: "10" },
  { id: "line-3", product: "CB-030", quantity: "20" },
];

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
// A row without a product has no price yet and adds nothing to the total.
const lineAmount = (line: Line) => (productOf(line)?.price ?? 0) * Number(line.quantity);
const numberStyle: React.CSSProperties = { textAlign: "end", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };
// 21px at the default size; it follows the font size setting like the other text.
const totalStyle: React.CSSProperties = { fontSize: "calc(var(--ids-font-size-base) + 7px)", lineHeight: "var(--ids-line-height-heading)" };

/** One amount of the summary. It stays on one line and moves below its label when both do not fit. */
function SummaryAmount({ label, style, children }: { label: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return (
    <Box display="flex" flexWrap="wrap" alignItems="baseline" columnGap="var(--ids-space-04)" minWidth={0}>
      <dt>{label}</dt>
      <dd style={{ ...numberStyle, margin: 0, marginInlineStart: "auto", ...style }}>{children}</dd>
    </Box>
  );
}

export function OrderFormDemo() {
  const [partner, setPartner] = React.useState("hanbit");
  const [dueDate, setDueDate] = React.useState<DateValue>("2026-12-04");
  const [note, setNote] = React.useState("");
  const [lines, setLines] = React.useState(initialLines);
  const [attempted, setAttempted] = React.useState(false);
  const [message, setMessage] = React.useState("");
  // Rows that were on the form at the last submit. A row added later is not marked before it is filled in.
  const [checkedIds, setCheckedIds] = React.useState<readonly string[]>([]);
  const [removed, setRemoved] = React.useState("");
  const info = React.useRef<HTMLElement>(null);
  const addButton = React.useRef<HTMLButtonElement>(null);
  const fields = React.useRef(new Map<string, { product?: HTMLButtonElement | null; quantity?: HTMLInputElement | null }>());
  const nextId = React.useRef(initialLines.length + 1);
  // Row to continue in once the changed table is on screen, or the add button when no row is left.
  const focusNext = React.useRef<string | null>(null);
  const emptyError = React.useId();
  const infoTitle = React.useId();
  const linesTitle = React.useId();
  const totalTitle = React.useId();

  // Totals are calculated from the lines on every render, so they cannot fall behind.
  const supply = lines.reduce((sum, line) => sum + lineAmount(line), 0);
  const tax = Math.round(supply * 0.1);

  React.useEffect(() => {
    if (!focusNext.current) return;
    (fields.current.get(focusNext.current)?.product ?? addButton.current)?.focus();
    focusNext.current = null;
  }, [lines]);

  const productError = (line: Line, index: number) => {
    if (!line.product) return checkedIds.includes(line.id) ? "품목을 선택해주세요." : undefined;
    // The later row is the one to change, so only it is marked.
    const first = lines.findIndex((other) => other.product === line.product);
    return first < index ? `${first + 1}번 행과 같은 품목입니다. 한 행으로 합쳐주세요.` : undefined;
  };
  const register = (id: string, part: { product?: HTMLButtonElement | null; quantity?: HTMLInputElement | null }) => {
    fields.current.set(id, { ...fields.current.get(id), ...part });
  };
  const addLine = () => {
    const id = `line-${nextId.current++}`;
    focusNext.current = id;
    setLines((list) => [...list, { id, product: "", quantity: "1" }]);
    setRemoved("");
    setMessage("");
  };
  const removeLine = (line: Line, index: number) => {
    // The next row moves into this place. After the last row, continue in the one before it.
    focusNext.current = (lines[index + 1] ?? lines[index - 1])?.id ?? "add";
    setLines((list) => list.filter((other) => other.id !== line.id));
    setRemoved(`${productOf(line)?.name ?? `${index + 1}번 행`} 삭제 · 남은 품목 ${lines.length - 1}개`);
    setMessage("");
  };

  // NumberField reports a quantity once it is valid. Until then it shows its own message
  // and the totals keep the last valid quantity.
  const changeLine = (id: string, part: Partial<Line>) => {
    setLines((list) => list.map((line) => (line.id === id ? { ...line, ...part } : line)));
    setMessage("");
  };
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    setCheckedIds(lines.map((line) => line.id));
    // The first problem from the top takes focus. Fields report their own validity, including a
    // quantity that was typed but not accepted.
    let invalid = info.current?.querySelector<HTMLElement>("input:invalid");
    lines.forEach((line, index) => {
      if (invalid) return;
      const { product, quantity } = fields.current.get(line.id) ?? {};
      if (!line.product || productError(line, index)) invalid = product;
      else if (quantity && !quantity.validity.valid) invalid = quantity;
    });
    if (!lines.length) invalid ??= addButton.current;
    if (invalid) {
      setMessage("");
      invalid.focus();
      return;
    }
    // Send the order to the API here. It holds exactly the rows the total was calculated from.
    const ordered = lines.map((line) => `${productOf(line)?.name} ${line.quantity}개`).join(", ");
    setMessage(`합계 ${won(supply + tax)} 주문을 등록했습니다. ${ordered}`);
  };

  return (
    <Box as="form" aria-label="주문 등록" noValidate onSubmit={submit} minWidth={0} color="var(--ids-text)">
      <Grid container columns={{ xs: 1, lg: 4 }} gap="space-06" alignItems="start">
        <Grid size={{ xs: 1, lg: 3 }} display="grid" minWidth={0} style={{ gap: "var(--ids-space-06)" }}>
          <Box as="section" ref={info} aria-labelledby={infoTitle} display="grid" gap="var(--ids-space-03)" minWidth={0}>
            <Heading as="h3" size="sm" id={infoTitle} style={{ margin: 0 }}>주문 기본 정보</Heading>
            <Grid container columns={{ xs: 1, sm: 2, md: 3 }} gap="space-04">
              <Select label="거래처" options={partnerOptions} value={partner} onValueChange={(value) => { setPartner(value); setMessage(""); }} />
              <DatePicker label="납기일" required value={dueDate} onValueChange={(date) => { setDueDate(date); setMessage(""); }}
                error={attempted && !dueDate ? "납기일을 선택해주세요." : undefined} />
              <TextField label="배송 메모" value={note} onChange={(event) => setNote(event.target.value)} />
            </Grid>
          </Box>

          <Box as="section" aria-labelledby={linesTitle} display="grid" gap="var(--ids-space-03)" minWidth={0}>
            <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-02)">
              <Heading as="h3" size="sm" id={linesTitle} style={{ margin: 0 }}>주문 품목</Heading>
              <Caption as="p" role="status">{removed}</Caption>
            </Box>
            {/* Product and quantity come first, so a narrow screen starts with both before it scrolls. */}
            <Table scrollLabel="주문 품목 표" style={{ minWidth: 640 }}>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell scope="col">품목</TableHeaderCell>
                  <TableHeaderCell scope="col" style={{ width: 120 }}>수량</TableHeaderCell>
                  <TableHeaderCell scope="col" style={numberStyle}>단가</TableHeaderCell>
                  <TableHeaderCell scope="col" style={numberStyle}>금액</TableHeaderCell>
                  <TableHeaderCell scope="col" style={{ width: 56 }}>삭제</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line, index) => {
                  const product = productOf(line);
                  const rowName = product?.name ?? `${index + 1}번 품목`;
                  return (
                    <TableRow key={line.id}>
                      <TableCell style={{ width: 200 }}>
                        <Select ref={(node) => register(line.id, { product: node })} label={`${index + 1}번 품목`} hideLabel size="sm" required
                          placeholder="품목 선택" options={productOptions} value={line.product} error={productError(line, index)}
                          onValueChange={(code) => changeLine(line.id, { product: code })} />
                        {product && <Caption as="small">{product.code}</Caption>}
                      </TableCell>
                      <TableCell>
                        <NumberField ref={(node) => register(line.id, { quantity: node })} label={`${rowName} 수량`} hideLabel size="sm"
                          alignment="end" required min="1" max="999" value={line.quantity}
                          onValueChange={(quantity) => { if (quantity) changeLine(line.id, { quantity }); }} />
                      </TableCell>
                      <TableCell style={numberStyle}>{product ? won(product.price) : "-"}</TableCell>
                      <TableCell style={numberStyle}>{product ? won(lineAmount(line)) : "-"}</TableCell>
                      <TableCell>
                        <IconButton type="button" label={`${rowName} 삭제`} variant="ghost" color="secondary" size="sm"
                          onClick={() => removeLine(line, index)}>
                          <TrashIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!lines.length && (
                  <TableRow>
                    <TableCell colSpan={5}>주문할 품목이 없습니다. 품목 추가를 눌러 시작하세요.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
              <Button ref={addButton} type="button" variant="outline" size="sm" onClick={addLine}
                aria-describedby={attempted && !lines.length ? emptyError : undefined}>
                <PlusIcon />품목 추가
              </Button>
              {attempted && !lines.length && (
                <Caption as="p" id={emptyError} color="danger">주문할 품목을 하나 이상 추가해주세요.</Caption>
              )}
            </Box>
          </Box>
        </Grid>

        <Box as="section" aria-labelledby={totalTitle} display="grid" gap="var(--ids-space-03)" minWidth={0}
          paddingBlock="var(--ids-space-04) 0" style={{ borderTop: "1px solid var(--ids-border-strong)" }}>
          <Heading as="h3" size="sm" id={totalTitle} style={{ margin: 0 }}>합계</Heading>
          {/* This Grid follows the width of the summary itself: 8 + 1 + 8 columns with room, one column without. */}
          <Grid container columns={{ xs: 1, md: 17 }} rowGap="space-04" columnGap={0}>
            <Grid size={{ xs: 1, md: 8 }} rowSpan={{ xs: 1, md: 2 }}>
              <Box as="dl" display="grid" gap="var(--ids-space-02)" margin={0} color="var(--ids-text-secondary)">
                <SummaryAmount label="공급가액">{won(supply)}</SummaryAmount>
                <SummaryAmount label="부가세 (10%)">{won(tax)}</SummaryAmount>
              </Box>
            </Grid>
            {/* Stretched across one column it is a horizontal line; centered in its own column, a vertical one. */}
            <Grid aria-hidden="true" rowSpan={{ xs: 1, md: 2 }} justifySelf={{ xs: "stretch", md: "center" }}
              style={{ borderTop: "1px solid var(--ids-border-subtle)", borderInlineStart: "1px solid var(--ids-border-subtle)" }} />
            <Grid size={{ xs: 1, md: 8 }}>
              <Box as="dl" margin={0} style={{ fontWeight: "var(--ids-font-weight-semibold)" }}>
                <SummaryAmount label="총 주문 금액" style={totalStyle}>
                  <output aria-label="총 주문 금액">{won(supply + tax)}</output>
                </SummaryAmount>
              </Box>
            </Grid>
            <Grid size={{ xs: 1, md: 8 }} justifySelf={{ xs: "stretch", md: "end" }} minWidth={130}>
              <Button type="submit" fullWidth>주문 등록</Button>
            </Grid>
            <Grid size="full" justifySelf={{ xs: "start", md: "end" }}>
              <Caption as="p" role="status">{message}</Caption>
            </Grid>
          </Grid>
        </Box>
      </Grid>
    </Box>
  );
}
