import * as React from "react";
import {
  Box, Button, IconButton, SelectableList, SelectableListItem, Splitter, Text, TextField,
  type SplitterPanel,
} from "@idenflu/idf-ui-react";
import {
  ChevronsLeftIcon, ChevronsRightIcon, MaximizeIcon, MinimizeIcon, RotateIcon,
} from "@idenflu/idf-ui-react/icons";

const orders = [
  { id: "SO-101", customer: "한빛상사", item: "알루미늄 프레임 120개" },
  { id: "SO-102", customer: "서해물류", item: "포장 상자 400개" },
  { id: "SO-103", customer: "미래전자", item: "제어 보드 60개" },
];
const initial = 40;

function PanelHeader({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between"
      gap="var(--ids-space-01)" padding="var(--ids-space-02) var(--ids-space-03)"
      style={{ borderBottom: "1px solid var(--ids-border)" }}>
      <Text as="strong">{title}</Text>
      <Box display="flex">{children}</Box>
    </Box>
  );
}

export function CollapsiblePanels() {
  const [width, setWidth] = React.useState(initial);
  const [collapsed, setCollapsed] = React.useState<SplitterPanel | null>(null);
  const [selected, setSelected] = React.useState(orders[0]);

  // 한쪽을 최대화하는 것은 반대쪽을 접는 것과 같습니다.
  const maximizeButton = (name: string, other: SplitterPanel) => collapsed === other ? (
    <IconButton key="size" size="sm" label="원래 분할로" tooltip onClick={() => setCollapsed(null)}>
      <MinimizeIcon />
    </IconButton>
  ) : (
    <IconButton key="size" size="sm" label={`${name} 최대화`} tooltip onClick={() => setCollapsed(other)}>
      <MaximizeIcon />
    </IconButton>
  );

  return (
    <Box border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)" minWidth={0}
      style={{ maxWidth: 760 }}>
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between"
        gap="var(--ids-space-02)" padding="var(--ids-space-02) var(--ids-space-03)"
        style={{ borderBottom: "1px solid var(--ids-border)" }}>
        <Text>
          {collapsed === "start" ? "상세만 표시" : collapsed === "end" ? "목록만 표시" : `목록 ${width}% · 상세 ${100 - width}%`}
        </Text>
        <Button size="sm" color="secondary" variant="ghost"
          onClick={() => { setWidth(initial); setCollapsed(null); }}>
          <RotateIcon />기본 배치
        </Button>
      </Box>
      <Box display="grid" gridTemplateRows="minmax(0, 1fr)" height="18rem">
        <Splitter
          label="주문 목록 너비" storageKey="splitter-example:orders"
          value={width} onValueChange={setWidth} defaultValue={initial} min={30} max={70} step={5}
          collapsed={collapsed} onCollapsedChange={setCollapsed}
          start={
            <>
              <PanelHeader title="주문">
                <IconButton size="sm" label="목록 접기" tooltip onClick={() => setCollapsed("start")}>
                  <ChevronsLeftIcon />
                </IconButton>
                {maximizeButton("목록", "end")}
              </PanelHeader>
              <SelectableList aria-label="주문 선택">
                {orders.map((order) => (
                  <SelectableListItem key={order.id} aria-pressed={order === selected} onClick={() => setSelected(order)}>
                    {order.customer}
                  </SelectableListItem>
                ))}
              </SelectableList>
            </>
          }
          end={
            <>
              <PanelHeader title="상세">
                {maximizeButton("상세", "start")}
                <IconButton size="sm" label="상세 접기" tooltip onClick={() => setCollapsed("end")}>
                  <ChevronsRightIcon />
                </IconButton>
              </PanelHeader>
              <Box display="grid" gap="var(--ids-space-03)" padding="var(--ids-space-03)">
                <Text>{selected.id} · {selected.customer}</Text>
                <Text>{selected.item}</Text>
                <TextField label="배송 메모" placeholder="내용 입력" />
              </Box>
            </>
          }
        />
      </Box>
    </Box>
  );
}
