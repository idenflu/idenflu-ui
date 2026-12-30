import { useEffect, useRef, useState } from "react";
import { Box, Button, Caption, TextField, TreeGrid, type TreeGridChildRowsStatus, type TreeGridColumn } from "@idenflu/idf-ui-react";

interface Unit {
  id: string;
  name: string;
  members: number;
  /** 하위 조직이 있는지는 서버가 목록과 함께 알려 줍니다. */
  hasChildren: boolean;
}

const roots: Unit[] = [
  { id: "hq", name: "본사", members: 128, hasChildren: true },
  { id: "busan", name: "부산지사", members: 42, hasChildren: true },
  { id: "daejeon", name: "대전지사", members: 31, hasChildren: true },
  { id: "jeju", name: "제주지사", members: 0, hasChildren: true },
  { id: "audit", name: "감사실", members: 6, hasChildren: false },
];
const children: Record<string, Unit[]> = {
  hq: [{ id: "hq-dev", name: "개발본부", members: 74, hasChildren: true }, { id: "hq-ops", name: "운영팀", members: 54, hasChildren: false }],
  "hq-dev": [{ id: "hq-dev-web", name: "웹팀", members: 40, hasChildren: false }, { id: "hq-dev-app", name: "앱팀", members: 34, hasChildren: false }],
  busan: [{ id: "busan-ops", name: "운영팀", members: 18, hasChildren: false }, { id: "busan-sales", name: "영업팀", members: 24, hasChildren: false }],
  daejeon: [{ id: "daejeon-lab", name: "연구소", members: 31, hasChildren: false }],
  jeju: [],
};
// 본사의 응답이 가장 늦습니다. 대전지사의 첫 요청은 실패합니다.
const delays: Record<string, number> = { hq: 2400, busan: 900 };

/** 서버 요청을 대신합니다. */
function fetchUnits(parentId: string, fails: boolean, signal: AbortSignal) {
  return new Promise<Unit[]>((resolve, reject) => {
    const timer = setTimeout(() => (fails ? reject(new Error("timeout")) : resolve(children[parentId] ?? [])), delays[parentId] ?? 1200);
    signal.addEventListener("abort", () => clearTimeout(timer));
  });
}

const columns: TreeGridColumn<Unit>[] = [
  { id: "name", header: "조직", accessor: (row) => row.name, width: 240 },
  { id: "members", header: "인원", accessor: (row) => row.members, align: "end", width: 88 },
];

export function LazyTreeGrid() {
  const [rows, setRows] = useState(roots);
  // 받은 하위 행과 상태를 부모 ID로 보관합니다. 응답 순서가 바뀌어도 다른 부모와 섞이지 않습니다.
  const [loaded, setLoaded] = useState<Record<string, { status: TreeGridChildRowsStatus; rows: Unit[] }>>({});
  const [count, setCount] = useState(0);
  const [query, setQuery] = useState("");
  const requests = useRef(new Map<string, AbortController>());
  const failed = useRef(new Set<string>());

  const load = async ({ id }: Unit) => {
    if (requests.current.has(id)) return;
    const controller = new AbortController();
    requests.current.set(id, controller);
    setCount((value) => value + 1);
    setLoaded((value) => ({ ...value, [id]: { status: "loading", rows: [] } }));
    const fails = id === "daejeon" && !failed.current.has(id);
    if (fails) failed.current.add(id);
    const result = await fetchUnits(id, fails, controller.signal).then(
      (units) => ({ status: "loaded" as const, rows: units }),
      () => ({ status: "error" as const, rows: [] }),
    );
    // 취소했거나 새 요청으로 바뀌었으면 늦게 온 응답을 버립니다.
    if (requests.current.get(id) !== controller) return;
    requests.current.delete(id);
    setLoaded((value) => ({ ...value, [id]: result }));
  };
  const forget = (id: string) => {
    requests.current.get(id)?.abort();
    requests.current.delete(id);
    setLoaded(({ [id]: _removed, ...rest }) => rest);
  };
  useEffect(() => {
    const pending = requests.current;
    return () => {
      pending.forEach((controller) => controller.abort());
      pending.clear();
    };
  }, []);

  // 검색은 받은 행에서만 찾습니다. 아직 확인하지 못한 조직을 함께 알립니다.
  const received = [...rows, ...Object.values(loaded).flatMap((entry) => entry.rows)];
  const unknown = received.filter((row) => row.hasChildren && loaded[row.id]?.status !== "loaded").map((row) => row.name);
  const hasBusan = rows.some((row) => row.id === "busan");
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            // 요청 중에 삭제해도 늦은 응답으로 행이 되살아나지 않습니다.
            if (hasBusan) forget("busan");
            setRows(hasBusan ? rows.filter((row) => row.id !== "busan") : roots);
          }}
        >
          {hasBusan ? "부산지사 삭제" : "부산지사 복원"}
        </Button>
        <Caption role="status">보낸 요청 {count}건</Caption>
      </Box>
      <TextField
        label="받은 조직에서 검색"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        helperText={unknown.length > 0 ? `하위 조직을 아직 받지 않아 검색에서 빠진 조직: ${unknown.join(", ")}` : "모든 하위 조직을 받았습니다."}
      />
      <TreeGrid
        label="나중에 불러오는 조직"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        getChildRows={(row) => loaded[row.id]?.rows}
        getChildRowsStatus={(row) => (row.hasChildren ? loaded[row.id]?.status ?? "idle" : undefined)}
        onLoadChildRows={load}
        query={query}
        noResultsMessage="받은 조직에는 일치하는 항목이 없습니다."
      />
    </Box>
  );
}
