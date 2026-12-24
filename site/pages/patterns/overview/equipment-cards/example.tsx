import * as React from "react";
import {
  Box, Button, Caption, Card, CardTitle, Chip, Grid, Progress, Segmented, TextField, type ChipColor,
} from "@idenflu/idf-ui-react";

type EquipmentStatus = "running" | "inspection" | "stopped";
type Equipment = { id: string; name: string; status: EquipmentStatus; location: string; rate: number; inspected: string };

const equipment: Equipment[] = [
  { id: "CV-01", name: "입고 컨베이어 1호", status: "running", location: "A동 입고장", rate: 92, inspected: "2026-11-12" },
  { id: "CV-02", name: "입고 컨베이어 2호", status: "running", location: "A동 입고장", rate: 87, inspected: "2026-11-12" },
  { id: "ST-01", name: "분류기 1호", status: "inspection", location: "B동 분류장", rate: 41, inspected: "2026-11-20" },
  { id: "ST-02", name: "분류기 2호", status: "running", location: "B동 분류장", rate: 95, inspected: "2026-11-08" },
  { id: "LF-01", name: "수직 리프트", status: "stopped", location: "B동 2층", rate: 0, inspected: "2026-10-29" },
  { id: "RB-01", name: "적재 로봇", status: "running", location: "C동 출고장", rate: 78, inspected: "2026-11-15" },
  { id: "PK-01", name: "포장기", status: "inspection", location: "C동 출고장", rate: 35, inspected: "2026-11-20" },
  { id: "CV-03", name: "출고 컨베이어", status: "running", location: "C동 출고장", rate: 89, inspected: "2026-11-10" },
];
const statusLabels: Record<EquipmentStatus, string> = { running: "가동", inspection: "점검", stopped: "정지" };
const statusColors: Record<EquipmentStatus, ChipColor> = { running: "success", inspection: "warning", stopped: "neutral" };

export function EquipmentCardsDemo() {
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const searchInput = React.useRef<HTMLInputElement>(null);

  const needle = query.trim().toLocaleLowerCase();
  const found = equipment.filter((item) => `${item.id} ${item.name} ${item.location}`.toLocaleLowerCase().includes(needle));
  const shown = found.filter((item) => status === "all" || item.status === status);
  // Counts follow the search, so each status tells how many cards it would show.
  const statusOptions = [
    { value: "all", label: `전체 ${found.length}` },
    ...(Object.keys(statusLabels) as EquipmentStatus[]).map((value) => ({
      value, label: `${statusLabels[value]} ${found.filter((item) => item.status === value).length}`,
    })),
  ];
  // The reset button disappears with the empty message, so focus continues in the search field.
  const reset = () => {
    setQuery("");
    setStatus("all");
    searchInput.current?.focus();
  };

  return (
    <Box display="grid" gap="var(--ids-space-05)" minWidth={0} color="var(--ids-text)">
      <Box as="div" role="search" aria-label="설비 조회" display="flex" flexWrap="wrap" alignItems="flex-end"
        gap="var(--ids-space-03) var(--ids-space-04)">
        <Box flex="1 1 16rem" minWidth={0} maxWidth="24rem">
          <TextField ref={searchInput} label="설비 검색" type="search" autoComplete="off" placeholder="설비명, 번호, 위치"
            value={query} onChange={(event) => setQuery(event.target.value)} />
        </Box>
        <Segmented label="설비 상태" options={statusOptions} value={status} onValueChange={setStatus} />
      </Box>
      <Caption as="p" role="status" style={{ margin: 0 }}>설비 {equipment.length}대 중 {shown.length}대를 표시합니다.</Caption>

      {shown.length ? (
        <Grid container columns={{ xs: 1, sm: 2, lg: 3, xl: 4 }} gap="space-04" role="list" aria-label="설비 목록">
          {shown.map((item) => (
            <div key={item.id} role="listitem" style={{ display: "grid", minWidth: 0 }}>
              <Card>
                <Box display="grid" gap="var(--ids-space-04)" minWidth={0}>
                  <Box display="flex" alignItems="flex-start" justifyContent="space-between" gap="var(--ids-space-03)">
                    <Box minWidth={0} style={{ overflowWrap: "anywhere" }}>
                      <Caption>{item.id}</Caption>
                      <CardTitle as="h3">{item.name}</CardTitle>
                    </Box>
                    <Chip color={statusColors[item.status]}>{statusLabels[item.status]}</Chip>
                  </Box>
                  <Box display="grid" gap="var(--ids-space-01)">
                    <Box display="flex" justifyContent="space-between" gap="var(--ids-space-03)">
                      <span>오늘 가동률</span><strong>{item.rate}%</strong>
                    </Box>
                    <Progress value={item.rate} max={100} thickness="thin" aria-label={`${item.name} 오늘 가동률`} />
                  </Box>
                  <Box as="dl" display="grid" gridTemplateColumns="max-content minmax(0, 1fr)" gap="var(--ids-space-01) var(--ids-space-04)" margin={0}>
                    <dt style={{ color: "var(--ids-text-secondary)" }}>위치</dt>
                    <dd style={{ margin: 0 }}>{item.location}</dd>
                    <dt style={{ color: "var(--ids-text-secondary)" }}>최근 점검</dt>
                    <dd style={{ margin: 0 }}>{item.inspected}</dd>
                  </Box>
                </Box>
              </Card>
            </div>
          ))}
        </Grid>
      ) : (
        <Box display="grid" justifyItems="center" gap="var(--ids-space-03)" padding="var(--ids-space-08) var(--ids-space-04)"
          border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)" style={{ textAlign: "center" }}>
          <p style={{ margin: 0 }}>조건에 맞는 설비가 없습니다.</p>
          <Button variant="outline" onClick={reset}>조건 초기화</Button>
        </Box>
      )}
    </Box>
  );
}
