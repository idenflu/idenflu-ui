import { useEffect, useRef, useState } from "react";
import {
  Box, Caption, Card, ChartMarker, Grid, PieChart, ProportionBar, Table, TableBody, TableCell,
  TableHeader, TableHeaderCell, TableRow, Text, type PieChartItem,
} from "@idenflu/idf-ui-react";

const channels: readonly PieChartItem[] = [
  { id: "web", label: "홈페이지", value: 91 },
  { id: "phone", label: "전화", value: 52 },
  { id: "mail", label: "이메일", value: 37 },
  { id: "visit", label: "방문", value: 18 },
  { id: "etc", label: "기타", value: 9 }, // 다섯째 항목은 회색으로 표시합니다.
];
const total = channels.reduce((sum, item) => sum + item.value, 0);
const count = (value: number) => `${value}건`;
const share = new Intl.NumberFormat("ko-KR", { style: "percent", maximumFractionDigits: 1 });
const markers = ["circle", "square", "diamond", "triangle", "dash"] as const;
const numeric = { textAlign: "end", whiteSpace: "nowrap" } as const;

function OutsideLabels() {
  const chart = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(true);
  useEffect(() => {
    if (!chart.current || typeof ResizeObserver === "undefined") return;
    // 양옆에 채널 이름까지 넣기 어려우면 이름은 아래 범례로 옮깁니다.
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 288));
    observer.observe(chart.current);
    return () => observer.disconnect();
  }, []);
  return (
    <PieChart
      ref={chart}
      label="11월 채널별 접수 비중, 바깥 라벨"
      items={channels}
      formatValue={count}
      variant="donut"
      legend={compact ? "bottom" : "none"}
      legendValues="none"
      valueLabelPlacement="outside"
      formatSliceLabel={(item, share) => {
        const percent = `${Math.round(share * 100)}%`;
        return compact ? percent : `${item.label} ${percent}`;
      }}
      center={<Text weight="semibold">{count(total)}</Text>}
    />
  );
}

export function ShareCharts() {
  return (
    <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
      <Card>
        <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Caption>파이 · 기본 표시</Caption>
          <PieChart label="11월 채널별 접수 비중, 파이" items={channels} size={194} formatValue={count} />
        </Box>
      </Card>
      <Card>
        <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Caption>도넛 · 가운데에 전체 건수</Caption>
          <PieChart
            label="11월 채널별 접수 비중, 도넛"
            items={channels}
            size={212}
            formatValue={count}
            variant="donut"
            center={
              <>
                <Caption>전체</Caption>
                <Text weight="semibold" style={{ fontSize: "var(--ids-font-size-page-title)", lineHeight: "var(--ids-line-height-page-title)" }}>{count(total)}</Text>
              </>
            }
          />
        </Box>
      </Card>
      <Card>
        <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Caption>비율 막대 · 표에서 건수와 비중 비교</Caption>
          <ProportionBar label="11월 채널별 접수 비중" items={channels} size={14} markers="none" formatValue={count} />
          <Table size="sm" aria-label="11월 채널별 접수 내역" style={{ minWidth: 0 }}>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">채널</TableHeaderCell>
                <TableHeaderCell scope="col" style={numeric}>접수</TableHeaderCell>
                <TableHeaderCell scope="col" style={numeric}>비중</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {channels.map((channel, index) => (
                <TableRow key={channel.id}>
                  <TableHeaderCell scope="row">
                    <ChartMarker marker={markers[index]} /> {channel.label}
                  </TableHeaderCell>
                  <TableCell style={numeric}>{count(channel.value)}</TableCell>
                  <TableCell style={numeric}>{share.format(channel.value / total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Card>
      <Card>
        <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Caption>선택 옵션 · 도넛 바깥에 비중 표시</Caption>
          <OutsideLabels />
        </Box>
      </Card>
    </Grid>
  );
}
