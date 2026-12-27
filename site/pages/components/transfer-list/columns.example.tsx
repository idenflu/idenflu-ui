import * as React from "react";
import { Box, Text, TransferList, type TransferListItem } from "@idenflu/idf-ui-react";

const columns: TransferListItem[] = [
  { value: "receiptNo", label: "접수 번호", description: "항상 표시합니다.", disabled: true },
  { value: "client", label: "거래처명" },
  { value: "status", label: "처리 상태" },
  { value: "owner", label: "담당자" },
  { value: "amount", label: "접수 금액", description: "부가세 포함" },
  { value: "receivedAt", label: "접수 일시" },
  { value: "dueDate", label: "처리 기한" },
  { value: "channel", label: "접수 경로" },
  { value: "address", label: "배송지 주소와 현장 출입 시 확인해야 하는 안내 사항" },
  { value: "updatedAt", label: "최근 수정 일시" },
];

export function ReportColumns() {
  const [value, setValue] = React.useState(["receiptNo", "client", "status"]);
  const names = value.map((column) => columns.find((item) => item.value === column)?.label);
  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <TransferList
        label="접수 내역에 표시할 열"
        sourceLabel="숨긴 열"
        targetLabel="표시할 열"
        items={columns}
        value={value}
        onValueChange={setValue}
        helperText="표시할 열의 위에서 아래 순서가 표의 왼쪽에서 오른쪽 순서입니다."
      />
      <Text as="p">표에 표시하는 순서: {names.join(" → ")}</Text>
    </Box>
  );
}
