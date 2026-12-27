import * as React from "react";
import {
  Box, Button, Heading, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow, Text, Timeline,
} from "@idenflu/idf-ui-react";

const fields = [
  { key: "name", label: "프로젝트명" },
  { key: "status", label: "상태" },
  { key: "owner", label: "담당자" },
  { key: "budget", label: "예산" },
  { key: "openTasks", label: "남은 작업" },
  { key: "due", label: "마감일" },
  { key: "note", label: "설명" },
] as const;
// 키가 없으면 값이 없는 것이고, 빈 문자열은 비워 둔 값입니다. 숫자 0은 값입니다.
type Snapshot = Partial<Record<(typeof fields)[number]["key"], string | number>>;

const registered: Snapshot = { name: "물류 센터 개선", status: "준비", owner: "김서연", budget: "12,000,000원", openTasks: 4, note: "" };
const scheduled: Snapshot = {
  ...registered,
  budget: "15,000,000원",
  due: "2027년 3월 31일",
  note: "입고 동선과 피킹 구역을 다시 배치합니다. 설비를 멈추지 않도록 구역을 나눠 야간에 옮기고, 구역마다 재고를 확인한 뒤 다음 구역을 시작합니다.",
};
const { owner: _removed, ...unassigned } = scheduled;
const cleared: Snapshot = { ...unassigned, status: "진행", openTasks: 0, note: "" };

// 저장할 때 남긴 직전·직후 값입니다. 현재 값으로 다시 계산하지 않습니다.
const records = [
  { id: "change-3", title: "남은 작업과 담당자를 정리했습니다.", time: "11월 20일 17:05", dateTime: "2026-11-20T17:05:00+09:00", actor: "박지우", before: scheduled, after: cleared },
  { id: "change-2", title: "일정과 예산을 조정했습니다.", time: "11월 12일 14:30", dateTime: "2026-11-12T14:30:00+09:00", actor: "이도윤", before: registered, after: scheduled },
  { id: "change-1", title: "프로젝트를 등록했습니다.", time: "11월 2일 09:10", dateTime: "2026-11-02T09:10:00+09:00", actor: "김서연", before: {} as Snapshot, after: registered },
];

/** 바뀐 항목만 돌려줍니다. */
const changesOf = (before: Snapshot, after: Snapshot) =>
  fields.filter(({ key }) => before[key] !== after[key]).map(({ key, label }) => ({
    key,
    label,
    kind: before[key] === undefined ? "추가" : after[key] === undefined ? "삭제" : "변경",
    before: before[key],
    after: after[key],
  }));

function Value({ value }: { value: string | number | undefined }) {
  if (value === undefined || value === "") {
    return <Text as="span" color="secondary">{value === "" ? "빈 값" : "값 없음"}</Text>;
  }
  return <span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{value}</span>;
}

const narrowQuery = "(max-width: 600px)";
const watchWidth = (change: () => void) => {
  const query = window.matchMedia(narrowQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

export function ProjectChangeHistory() {
  const [selectedId, setSelectedId] = React.useState("");
  const narrow = React.useSyncExternalStore(watchWidth, () => window.matchMedia(narrowQuery).matches, () => false);
  const buttons = React.useRef(new Map<string, HTMLButtonElement>());
  const heading = React.useRef<HTMLHeadingElement>(null);
  const panelId = React.useId();
  const selected = records.find((record) => record.id === selectedId);
  const changes = selected ? changesOf(selected.before, selected.after) : [];
  const label = selected ? `${selected.time} ${selected.actor} 변경 비교` : "";

  React.useEffect(() => {
    if (selectedId) heading.current?.focus();
  }, [selectedId]);

  const close = () => {
    buttons.current.get(selectedId)?.focus();
    setSelectedId("");
  };

  return (
    <Box display="grid" gap="var(--ids-space-05)" width="100%" minWidth={0}>
      <Timeline
        aria-label="프로젝트 변경 이력"
        items={records.map(({ before, after, ...record }) => ({
          ...record,
          description: `바뀐 항목 ${changesOf(before, after).length}개`,
          action: (
            <Button
              ref={(element) => {
                if (element) buttons.current.set(record.id, element);
                else buttons.current.delete(record.id);
              }}
              size="sm"
              variant="outline"
              color="secondary"
              aria-label={`${record.time} 변경 내용 비교`}
              aria-expanded={selectedId === record.id}
              aria-controls={selectedId === record.id ? panelId : undefined}
              onClick={() => {
                if (selectedId === record.id) heading.current?.focus();
                else setSelectedId(record.id);
              }}
            >
              변경 내용 비교
            </Button>
          ),
        }))}
      />
      {selected && (
        <Box
          as="section"
          id={panelId}
          aria-label={label}
          display="grid"
          gap="var(--ids-space-03)"
          minWidth={0}
          onKeyDown={(event: React.KeyboardEvent) => {
            if (event.key === "Escape") close();
          }}
        >
          <Heading as="h3" size="sm" ref={heading} tabIndex={-1}>{label}</Heading>
          <Text as="p">{selected.title}</Text>
          <TableContainer label={label}>
            <Table size="sm" style={{ tableLayout: "fixed", width: "100%", minWidth: 0 }}>
              <TableHeader>
                <TableRow>
                  {narrow ? (
                    <>
                      <TableHeaderCell scope="col" style={{ width: "6rem" }}>시점</TableHeaderCell>
                      <TableHeaderCell scope="col">값</TableHeaderCell>
                    </>
                  ) : (
                    <>
                      <TableHeaderCell scope="col" style={{ width: "10rem" }}>항목</TableHeaderCell>
                      <TableHeaderCell scope="col">이전 값</TableHeaderCell>
                      <TableHeaderCell scope="col">이후 값</TableHeaderCell>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {changes.map((change) => narrow ? (
                  // 좁은 화면에서는 항목 이름 아래에 이전 값과 이후 값을 이어서 놓습니다.
                  <React.Fragment key={change.key}>
                    <TableRow>
                      <TableHeaderCell scope="colgroup" colSpan={2}>{change.label} · {change.kind}</TableHeaderCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell scope="row">이전</TableHeaderCell>
                      <TableCell><Value value={change.before} /></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell scope="row">이후</TableHeaderCell>
                      <TableCell><Value value={change.after} /></TableCell>
                    </TableRow>
                  </React.Fragment>
                ) : (
                  <TableRow key={change.key}>
                    <TableHeaderCell scope="row">{change.label} · {change.kind}</TableHeaderCell>
                    <TableCell><Value value={change.before} /></TableCell>
                    <TableCell><Value value={change.after} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <div><Button variant="outline" onClick={close}>비교 닫기</Button></div>
        </Box>
      )}
    </Box>
  );
}
