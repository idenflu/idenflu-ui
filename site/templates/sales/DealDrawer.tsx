import * as React from "react";
import {
  Alert, Button, Chip, DescriptionList, DescriptionListItem, Drawer, DrawerActions, DrawerContent, DrawerTitle, Heading, IconButton, Timeline, useToast,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { won } from "../shared/format";
import { useFocusFallback, useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { SalesApi } from "./api";
import type { Deal, DealEvent } from "./data";
import { ActivityDialog } from "./Dialogs";
import { NextActivity } from "./NextActivity";
import { eventKinds, isOpen, repName, stageOf } from "./rules";

export const timelineOf = (events: (DealEvent & { deal?: string })[]) => events.map(({ id, at, by, kind, text, note, deal }) => ({
  id, time: at, actor: by, title: deal ? `${deal} · ${text}` : text, description: note, status: eventKinds[kind].label, color: eventKinds[kind].color,
}));

/** 영업 기회 하나의 정보, 다음 활동과 이력입니다. */
export function DealDrawer({ api, deals, id, onClose, onSaved }: {
  api: SalesApi;
  deals: Deal[];
  id: string | null;
  onClose: () => void;
  onSaved: (deals: Deal[]) => void;
}) {
  const toast = useToast();
  const shown = useLast(id);
  const deal = deals.find((item) => item.id === shown);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const [recording, setRecording] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [failure, setFailure] = React.useState("");
  const keepFocus = useFocusFallback(heading, recording);
  React.useEffect(() => setFailure(""), [id]);
  if (!deal) return null;
  const stage = stageOf(deal.columnId), closed = !isOpen(deal.columnId);
  const reopen = async () => {
    setPending(true);
    setFailure("");
    try {
      onSaved(await api.reopen(deal.id));
      keepFocus();
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <>
      <Drawer open={id !== null} size={520} onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
        <header>
          <DrawerTitle>{deal.title}</DrawerTitle>
          <IconButton variant="ghost" color="secondary" label="영업 기회 닫기" disabled={pending} onClick={onClose}><XIcon /></IconButton>
        </header>
        {/* 본문에 버튼이 없어 키보드로도 스크롤할 수 있게 합니다. */}
        <DrawerContent tabIndex={0} role="region" aria-label="영업 기회 정보">
          <div className="app-stack sal-detail">
            {failure && <Alert severity="danger" role="alert">{failure} 단계는 바뀌지 않았습니다.</Alert>}
            <section className="app-stack" aria-labelledby="sal-info">
              <Heading as="h3" size="sm" id="sal-info" ref={heading} tabIndex={-1}>기회 정보</Heading>
              <DescriptionList labelPosition="left">
                <DescriptionListItem label="단계"><Chip size="sm" color={stage.color}>{stage.title}</Chip></DescriptionListItem>
                <DescriptionListItem label="고객">{deal.customer}</DescriptionListItem>
                <DescriptionListItem label="담당자">{repName(deal.assigneeId)}</DescriptionListItem>
                <DescriptionListItem label={deal.columnId === "won" ? "계약 금액" : "예상 금액"}><span className="app-number">{won(deal.amount)}</span></DescriptionListItem>
                <DescriptionListItem label="예상 계약일">{deal.expectedOn}</DescriptionListItem>
                {!closed && <DescriptionListItem label="다음 활동"><NextActivity next={deal.next} /></DescriptionListItem>}
              </DescriptionList>
            </section>
            <section className="app-stack" aria-labelledby="sal-history">
              <Heading as="h3" size="sm" id="sal-history">이력 {deal.events.length}건</Heading>
              <Timeline items={timelineOf(deal.events)} />
            </section>
          </div>
        </DrawerContent>
        <DrawerActions>
          {closed && <Button variant="outline" color="secondary" loading={pending} onClick={() => void reopen()}>다시 진행</Button>}
          <Button disabled={pending} onClick={() => setRecording(true)}>활동 기록</Button>
        </DrawerActions>
      </Drawer>
      <ActivityDialog deal={deal} open={recording && id !== null} closed={closed} onClose={() => setRecording(false)} onSubmit={async (input) => {
        onSaved(await api.addActivity(deal.id, input));
        setRecording(false);
        toast.show({ severity: "success", message: "활동을 기록했습니다." });
      }} />
    </>
  );
}
