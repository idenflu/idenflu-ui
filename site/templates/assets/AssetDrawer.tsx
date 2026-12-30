import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Button, Chip, DescriptionList, DescriptionListItem, Drawer, DrawerActions, DrawerContent, DrawerTitle, Heading,
  IconButton, Timeline, useToast,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { dateOf } from "../shared/format";
import { useFocusFallback, useLast } from "../shared/hooks";
import { Outdated, type AssetsApi, type Ledger } from "./api";
import type { Asset } from "./data";
import { DisposeDialog, LendDialog, ReturnDialog, SettleDialog } from "./Dialogs";
import { differenceOf, disposeBlock, historyKinds, lendBlock, nameOf, overdueDays, statuses } from "./rules";

type Work = "lend" | "return" | "settle" | "dispose";

/** 자산 하나의 현재 상태, 할 수 있는 일과 이력입니다. */
export function AssetDrawer({ api, assets, id, onClose, onSaved }: {
  api: AssetsApi;
  assets: Asset[];
  id: string | null;
  onClose: () => void;
  onSaved: (ledger: Ledger) => void;
}) {
  const toast = useToast();
  const shown = useLast(id);
  const asset = assets.find((item) => item.id === shown);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const [work, setWork] = React.useState<Work | null>(null);
  const [raced, setRaced] = React.useState<string | null>(null);
  // 저장하면 누른 버튼이 바뀌거나 사라지므로 결과가 보이는 상태 제목에서 이어 갑니다.
  const keepFocus = useFocusFallback(heading, work !== null);
  if (!asset) return null;
  const status = statuses[asset.status], late = overdueDays(asset, dateOf(new Date())), blocked = lendBlock(asset);

  const save = (message: string, request: Promise<Ledger>) => request.then((ledger) => {
    onSaved(ledger);
    toast.show({ severity: "success", message });
    setWork(null);
    keepFocus();
  }, (error) => {
    if (error instanceof Outdated) onSaved(error.ledger);
    throw error;
  });
  const dialog = (kind: Work) => ({ asset, open: id !== null && work === kind, onClose: () => setWork(null) });
  const { version } = asset;
  return (
    <>
      <Drawer open={id !== null} size={520} onOpenChange={(next) => { if (!next) onClose(); }}>
        <header>
          <DrawerTitle>{nameOf(asset)}</DrawerTitle>
          <IconButton variant="ghost" color="secondary" label="자산 정보 닫기" onClick={onClose}><XIcon /></IconButton>
        </header>
        {/* 상태에 따라 본문에 버튼이 없을 수 있어 키보드로도 스크롤할 수 있게 합니다. */}
        <DrawerContent tabIndex={0} role="region" aria-label="자산 정보">
          <div className="app-stack ast-detail">
            {asset.issue && (
              <Alert severity="warning" action={<Button size="sm" variant="outline" color="secondary" onClick={() => setWork("settle")}>장부 정리</Button>}>
                <AlertTitle>{differenceOf(asset.issue.found)}</AlertTitle>
                <AlertDescription>{asset.issue.note} 정리할 때까지 새로 대여할 수 없습니다.</AlertDescription>
              </Alert>
            )}
            <section className="app-stack" aria-labelledby="ast-info">
              <Heading as="h3" size="sm" id="ast-info" ref={heading} tabIndex={-1}>현재 상태</Heading>
              <DescriptionList labelPosition="left">
                <DescriptionListItem label="상태">
                  <span className="app-row">
                    <Chip size="sm" color={status.color}>{status.label}</Chip>
                    {late > 0 && <Chip size="sm" color="danger">반납 {late}일 지남</Chip>}
                  </span>
                </DescriptionListItem>
                {asset.status === "lent" && <DescriptionListItem label="사용자">{asset.holder}</DescriptionListItem>}
                {asset.status === "lent" && <DescriptionListItem label="반납 예정일">{asset.dueOn}</DescriptionListItem>}
                {asset.status !== "disposed" && <DescriptionListItem label="보관 장소">{asset.location}</DescriptionListItem>}
                <DescriptionListItem label="분류">{asset.category}</DescriptionListItem>
                <DescriptionListItem label="시리얼 번호">{asset.serial}</DescriptionListItem>
                <DescriptionListItem label="취득일">{asset.acquiredOn}</DescriptionListItem>
              </DescriptionList>
            </section>
            {/* 실제 앱에서는 지웁니다. 두 담당자가 같은 자산을 동시에 대여하는 상황을 확인하는 예제입니다. */}
            {!blocked && (
              <section className="ast-race" aria-label="동시 대여 예제">
                <p>{raced === asset.id ? "다른 담당자가 먼저 대여했습니다. 이제 대여하면 결과가 어떻게 되는지 확인하세요." : "다른 담당자가 같은 자산을 먼저 대여한 상황을 만듭니다."}</p>
                <Button size="sm" variant="outline" color="secondary" aria-disabled={raced === asset.id || undefined}
                  onClick={() => { if (raced !== asset.id) { api.lendElsewhere(asset.id); setRaced(asset.id); } }}>다른 담당자가 대여하게 하기</Button>
              </section>
            )}
            <section className="app-stack" aria-labelledby="ast-history">
              <Heading as="h3" size="sm" id="ast-history">이력 {asset.history.length}건</Heading>
              <Timeline items={asset.history.map(({ id: entry, at, by, kind, text, note }) => ({ id: entry, time: at, actor: by, title: text, description: note, status: historyKinds[kind].label, color: historyKinds[kind].color }))} />
            </section>
          </div>
        </DrawerContent>
        {asset.status !== "disposed" && (
          <DrawerActions>
            {!disposeBlock(asset) && <Button variant="outline" color="danger" onClick={() => setWork("dispose")}>폐기</Button>}
            {/* key가 다르면 대여한 뒤 '반납' 버튼이 포커스를 이어받지 않습니다. */}
            {asset.status === "lent" ? <Button key="return" onClick={() => setWork("return")}>반납</Button> : !blocked && <Button key="lend" onClick={() => setWork("lend")}>대여</Button>}
          </DrawerActions>
        )}
      </Drawer>
      <LendDialog {...dialog("lend")} onSubmit={(input) => save(`${asset.id} 자산을 ${input.holder}님에게 대여했습니다.`, api.lend(asset.id, version, input))} />
      <ReturnDialog {...dialog("return")} onSubmit={(input) => save(`${asset.id} 자산을 반납 처리했습니다.`, api.giveBack(asset.id, version, input))} />
      <SettleDialog {...dialog("settle")} onSubmit={(input) => save(`${asset.id} 장부를 정리했습니다.`, api.settle(asset.id, version, input))} />
      <DisposeDialog {...dialog("dispose")} onSubmit={(input) => save(`${asset.id} 자산을 폐기했습니다.`, api.dispose(asset.id, version, input))} />
    </>
  );
}
