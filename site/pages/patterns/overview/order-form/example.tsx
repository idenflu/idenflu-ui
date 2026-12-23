import * as React from "react";
import {
  Box, Button, Caption, DatePicker, Grid, Heading, NumberField, Select, Table, TableBody, TableCell, TableHeader,
  TableHeaderCell, TableRow, TextField, type DateValue,
} from "@idenflu/idf-ui-react";

type Line = { code: string; name: string; price: number; quantity: string };

const partnerOptions = [
  { value: "hanbit", label: "한빛물산" },
  { value: "seojin", label: "서진로지스" },
  { value: "daesung", label: "대성오토메이션" },
];
const initialLines: Line[] = [
  { code: "CV-120", name: "벨트 컨베이어 1.2m", price: 1250000, quantity: "2" },
  { code: "SN-011", name: "광전 센서", price: 48000, quantity: "10" },
  { code: "CB-030", name: "제어 케이블 3m", price: 9500, quantity: "20" },
];

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const lineAmount = (line: Line) => line.price * Number(line.quantity);
const numberStyle: React.CSSProperties = { textAlign: "end", whiteSpace: "nowrap" };

export function OrderFormDemo() {
  const [partner, setPartner] = React.useState("hanbit");
  const [dueDate, setDueDate] = React.useState<DateValue>("2026-12-04");
  const [note, setNote] = React.useState("");
  const [lines, setLines] = React.useState(initialLines);
  const [attempted, setAttempted] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const infoTitle = React.useId();
  const linesTitle = React.useId();
  const totalTitle = React.useId();

  // Totals are calculated from the lines on every render, so they cannot fall behind.
  const supply = lines.reduce((sum, line) => sum + lineAmount(line), 0);
  const tax = Math.round(supply * 0.1);

  // NumberField reports a quantity once it is valid. Until then it shows its own message
  // and the totals keep the last valid quantity.
  const changeQuantity = (code: string, quantity: string) => {
    setLines((list) => list.map((line) => (line.code === code ? { ...line, quantity } : line)));
    setMessage("");
  };
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    // Fields report their own validity, including a quantity that was typed but not accepted.
    const invalid = event.currentTarget.querySelector<HTMLInputElement>("input:invalid");
    if (invalid) {
      setMessage("");
      invalid.focus();
      return;
    }
    // Send the order to the API here.
    setMessage(`합계 ${won(supply + tax)} 주문을 등록했습니다.`);
  };

  return (
    <Box as="form" aria-label="주문 등록" noValidate onSubmit={submit} minWidth={0} color="var(--text)">
      <Grid container columns={{ xs: 1, lg: 4 }} gap="space-06" alignItems="start">
        <Grid size={{ xs: 1, lg: 3 }} display="grid" minWidth={0} style={{ gap: "var(--space-06)" }}>
          <Box as="section" aria-labelledby={infoTitle} display="grid" gap="var(--space-03)" minWidth={0}>
            <Heading as="h3" size="sm" id={infoTitle} style={{ margin: 0 }}>주문 기본 정보</Heading>
            <Grid container columns={{ xs: 1, sm: 2, md: 3 }} gap="space-04">
              <Select label="거래처" options={partnerOptions} value={partner} onValueChange={(value) => { setPartner(value); setMessage(""); }} />
              <DatePicker label="납기일" required value={dueDate} onValueChange={(date) => { setDueDate(date); setMessage(""); }}
                error={attempted && !dueDate ? "납기일을 선택해주세요." : undefined} />
              <TextField label="배송 메모" value={note} onChange={(event) => setNote(event.target.value)} />
            </Grid>
          </Box>

          <Box as="section" aria-labelledby={linesTitle} display="grid" gap="var(--space-03)" minWidth={0}>
            <Heading as="h3" size="sm" id={linesTitle} style={{ margin: 0 }}>주문 품목</Heading>
            {/* Name and quantity come first, so a narrow screen shows both before it scrolls. */}
            <Table scrollLabel="주문 품목 표" style={{ minWidth: 540 }}>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell scope="col">품목</TableHeaderCell>
                  <TableHeaderCell scope="col" style={{ width: 140 }}>수량</TableHeaderCell>
                  <TableHeaderCell scope="col" style={numberStyle}>단가</TableHeaderCell>
                  <TableHeaderCell scope="col" style={numberStyle}>금액</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line) => (
                  <TableRow key={line.code}>
                    <TableHeaderCell scope="row">
                      <Box as="span" display="grid">
                        <span>{line.name}</span>
                        <small style={{ color: "var(--text-secondary)", fontWeight: "normal" }}>{line.code}</small>
                      </Box>
                    </TableHeaderCell>
                    <TableCell>
                      <NumberField label={`${line.name} 수량`} hideLabel size="sm" alignment="end" required min="1" max="999"
                        value={line.quantity} onValueChange={(quantity) => changeQuantity(line.code, quantity ?? "1")} />
                    </TableCell>
                    <TableCell style={numberStyle}>{won(line.price)}</TableCell>
                    <TableCell style={numberStyle}>{won(lineAmount(line))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Grid>

        <Box as="section" aria-labelledby={totalTitle} display="grid" gap="var(--space-04)" minWidth={0}
          padding="var(--space-05)" border="1px solid var(--border)" borderRadius="var(--control-radius)">
          <Heading as="h3" size="sm" id={totalTitle} style={{ margin: 0 }}>합계</Heading>
          <Box as="dl" display="grid" gridTemplateColumns="auto minmax(0, 1fr)" gap="var(--space-02) var(--space-04)" margin={0}>
            <dt>공급가액</dt>
            <dd style={{ margin: 0, textAlign: "end" }}>{won(supply)}</dd>
            <dt>부가세 (10%)</dt>
            <dd style={{ margin: 0, textAlign: "end" }}>{won(tax)}</dd>
            <dt style={{ fontWeight: "var(--font-weight-semibold)" }}>총 주문 금액</dt>
            <dd style={{ margin: 0, textAlign: "end", fontWeight: "var(--font-weight-semibold)" }}>
              <output aria-label="총 주문 금액">{won(supply + tax)}</output>
            </dd>
          </Box>
          <Button type="submit" fullWidth>주문 등록</Button>
          <Caption as="p" role="status" style={{ margin: 0 }}>{message}</Caption>
        </Box>
      </Grid>
    </Box>
  );
}
