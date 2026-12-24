import {
  Box,
  Caption,
  Heading,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
} from "@idenflu/idf-ui-react";

const won = new Intl.NumberFormat("ko-KR");
const settlements = [
  { supplier: "한빛물류", english: "Hanbit Logistics", amount: 28450000, change: 1200000 },
  { supplier: "서해부품", english: "Seohae Parts", amount: 11111100, change: -350000 },
  { supplier: "가온포장", english: "Gaon Packaging", amount: 980000, change: 0 },
];

export function SettlementTableExample() {
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <Box>
        <Heading as="h3">12월 공급사 정산</Heading>
        <Caption as="p" lang="en">December supplier settlement</Caption>
      </Box>
      <Table scrollLabel="12월 공급사 정산 금액" style={{ minWidth: 420 }}>
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">공급사</TableHeaderCell>
            <TableHeaderCell scope="col" style={{ textAlign: "end" }}>정산 금액(원)</TableHeaderCell>
            <TableHeaderCell scope="col" style={{ textAlign: "end" }}>전월 대비(원)</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {settlements.map(({ supplier, english, amount, change }) => (
            <TableRow key={supplier}>
              <TableCell>
                <Text as="p" weight="medium">{supplier}</Text>
                <Caption as="p" lang="en">{english}</Caption>
              </TableCell>
              <TableCell>
                <Text as="p" align="end" tabularNums>{won.format(amount)}</Text>
              </TableCell>
              <TableCell>
                <Text as="p" align="end" tabularNums color={change < 0 ? "danger" : "secondary"}>
                  {won.format(change)}
                </Text>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
