import * as React from "react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Box,
  Button,
  TransferList,
  type TransferListItem,
} from "@idenflu/idf-ui-react";

const people: TransferListItem[] = [
  { value: "kim-jh", label: "김지훈", description: "설비 1팀 · 전기" },
  { value: "lee-sy", label: "이서연", description: "설비 1팀 · 기계" },
  { value: "park-mj", label: "박민준", description: "설비 2팀 · 배관" },
  { value: "choi-yj", label: "최유진", description: "설비 2팀 · 전기" },
  { value: "jung-hw", label: "정현우", description: "안전관리팀" },
  { value: "han-sm", label: "한소민", description: "휴직 중", disabled: true },
];

type Result = { status: "idle" | "saving" | "failed" } | { status: "saved"; names: string[] };

// 예제에서는 첫 요청이 실패합니다. 실제 앱에서는 서버에 저장합니다.
const save = (attempt: number) =>
  new Promise<void>((resolve, reject) =>
    setTimeout(() => (attempt === 1 ? reject(new Error("offline")) : resolve()), 600)
  );

export function InspectorAssignment() {
  const [result, setResult] = React.useState<Result>({ status: "idle" });
  const attempts = React.useRef(0);
  const saving = result.status === "saving";

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    // 선택한 항목마다 같은 이름으로, 화면에 표시한 순서대로 들어옵니다.
    const inspectors = new FormData(event.currentTarget).getAll("inspectors");
    setResult({ status: "saving" });
    attempts.current += 1;
    try {
      await save(attempts.current);
      setResult({
        status: "saved",
        names: inspectors.map((id) => people.find((person) => person.value === id)!.label),
      });
    } catch {
      setResult({ status: "failed" });
    }
  };

  return (
    <form onSubmit={submit} onReset={() => setResult({ status: "idle" })} style={{ width: "100%" }}>
      <Box display="grid" gap="var(--ids-space-04)" minWidth={0}>
        <TransferList
          name="inspectors"
          label="점검 담당자"
          sourceLabel="배정할 수 있는 직원"
          targetLabel="배정한 담당자"
          items={people}
          required
          readOnly={saving}
          helperText="맨 위에 있는 사람이 주 담당자입니다. 이름이나 소속으로 검색하세요."
        />
        <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
          <Button type="submit" loading={saving}>
            {result.status === "failed" ? "다시 저장" : "배정 저장"}
          </Button>
          <Button type="reset" variant="outline" color="secondary" disabled={saving}>
            초기화
          </Button>
        </Box>
        <div role="status">
          {result.status === "failed" && (
            <Alert severity="danger">
              <AlertTitle>배정을 저장하지 못했습니다.</AlertTitle>
              <AlertDescription>선택한 담당자는 그대로입니다. 다시 저장해 주세요.</AlertDescription>
            </Alert>
          )}
          {result.status === "saved" && (
            <Alert severity="success">
              <AlertTitle>담당자 {result.names.length}명을 배정했습니다.</AlertTitle>
              <AlertDescription>{result.names.join(", ")}</AlertDescription>
            </Alert>
          )}
        </div>
      </Box>
    </form>
  );
}
