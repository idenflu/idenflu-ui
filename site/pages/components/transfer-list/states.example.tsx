import * as React from "react";
import { Box, Segmented, TransferList } from "@idenflu/idf-ui-react";

const permissions = [
  { value: "read", label: "주문 조회" },
  { value: "create", label: "주문 등록" },
  { value: "edit", label: "주문 수정" },
  { value: "cancel", label: "주문 취소" },
  { value: "export", label: "목록 내려받기", disabled: true },
];
const states = [
  { value: "editable", label: "편집 가능" },
  { value: "readOnly", label: "읽기 전용" },
  { value: "disabled", label: "비활성" },
  { value: "error", label: "오류" },
];

export function RolePermissions() {
  const [state, setState] = React.useState("editable");
  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <Segmented label="상태" options={states} value={state} onValueChange={setState} />
      {/* 권한에는 순서가 없으므로 reorderable을 끕니다. */}
      <TransferList
        label="영업 담당자 권한"
        sourceLabel="허용하지 않은 권한"
        targetLabel="허용한 권한"
        items={permissions}
        defaultValue={["read", "export"]}
        reorderable={false}
        searchable={false}
        readOnly={state === "readOnly"}
        disabled={state === "disabled"}
        error={state === "error" && "권한을 저장하지 못했습니다. 다시 저장해 주세요."}
      />
    </Box>
  );
}
