import * as React from "react";
import {
  BarChart, Button, DescriptionList, DescriptionListItem, Drawer, DrawerActions, DrawerContent, DrawerTitle, Heading, IconButton,
  List, ListItem, Skeleton,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { LoadError } from "../shared/AppFrame";
import { number } from "../shared/format";
import { useLast, useLoad } from "../shared/hooks";
import type { DashboardApi } from "./api";
import { branchName } from "./labels";

function Detail({ api, id, days, period }: { api: DashboardApi; id: string; days: number; period: string }) {
  const load = React.useCallback((signal: AbortSignal) => api.branch(id, days, signal), [api, id, days]);
  const branch = useLoad(load);
  if (branch.failed) return <LoadError target="매장 정보를" onRetry={branch.reload} />;
  if (!branch.data) return <><Skeleton height={72} /><Skeleton height={220} /></>;
  const { manager, phone, weekdays, popular } = branch.data;
  return (
    <>
      <DescriptionList labelPosition="left">
        <DescriptionListItem label="점장">{manager}</DescriptionListItem>
        <DescriptionListItem label="연락처">{phone}</DescriptionListItem>
      </DescriptionList>
      <section className="app-stack">
        <Heading as="h3" size="sm">요일별 하루 평균 주문</Heading>
        <BarChart label={`${period} 요일별 하루 평균 주문`} data={weekdays} categoryKey="day" height={200} legend="none"
          series={[{ key: "orders", label: "주문" }]} formatValue={(value) => `${number(value)}건`} />
      </section>
      <section className="app-stack">
        <Heading as="h3" size="sm">많이 팔린 메뉴</Heading>
        <List>
          {popular.map((item) => <ListItem key={item.name}><span>{item.name}</span><span className="app-number">{number(item.count)}개</span></ListItem>)}
        </List>
      </section>
    </>
  );
}

export function BranchDrawer({ api, id, days, period, onClose, onSelect }: {
  api: DashboardApi; id: string | null; days: number; period: string; onClose: () => void; onSelect: (id: string) => void;
}) {
  const shown = useLast(id);
  return (
    <Drawer open={id !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <header>
        <DrawerTitle>{shown ? branchName(shown) : ""}</DrawerTitle>
        <IconButton label="매장 정보 닫기" variant="ghost" color="secondary" onClick={onClose}><XIcon /></IconButton>
      </header>
      <DrawerContent>
        <div className="app-stack dash-detail">{shown && <Detail key={shown} api={api} id={shown} days={days} period={period} />}</div>
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" color="secondary" onClick={() => shown && onSelect(shown)}>이 매장 실적만 보기</Button>
      </DrawerActions>
    </Drawer>
  );
}
