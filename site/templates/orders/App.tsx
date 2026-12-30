import * as React from "react";
import { Skeleton } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { useExample, useLoad, useView } from "../shared/hooks";
import { createOrdersApi, type OrdersApi } from "./api";
import { History } from "./History";
import { emptyWork, Orders } from "./Orders";
import { Stock } from "./Stock";

const views = [{ value: "orders", label: "주문" }, { value: "stock", label: "재고" }, { value: "history", label: "입출고 이력" }] as const;
type View = (typeof views)[number]["value"];
const heads: Record<View, { title: string; description: string }> = {
  orders: { title: "주문 관리", description: "결제가 끝난 주문을 확인하고 출고합니다." },
  stock: { title: "재고 관리", description: "안전 재고보다 적은 상품을 채우고 실제 수량과 맞춥니다." },
  history: { title: "입출고 이력", description: "출고, 입고, 취소와 조정으로 바뀐 수량을 확인합니다." },
};

function Shop({ api, view, onViewChange }: { api: OrdersApi; view: View; onViewChange: (view: View) => void }) {
  const shop = useLoad(api.shop);
  const [shortOnly, setShortOnly] = React.useState(false);
  // 재고를 채우고 돌아와도 고른 주문과 출고하지 못한 주문을 이어서 처리합니다.
  const [work, setWork] = React.useState(emptyWork);
  const openShortStock = () => {
    setShortOnly(true);
    onViewChange("stock");
  };
  return (
    <>
      <PageHead {...heads[view]} />
      {shop.loading && <Skeleton shape="rounded" height={420} />}
      {shop.failed && <LoadError target="주문과 재고를" onRetry={shop.reload} />}
      {shop.data && view === "orders" && <Orders api={api} shop={shop.data} work={work} onWorkChange={setWork} onChange={shop.replace} onOpenStock={openShortStock} />}
      {shop.data && view === "stock" && <Stock api={api} shop={shop.data} onChange={shop.replace} shortOnly={shortOnly} onShortOnlyChange={setShortOnly} />}
      {shop.data && view === "history" && <History shop={shop.data} />}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createOrdersApi);
  return (
    <AppFrame service="책곁 상점" views={views} view={view} onViewChange={setView} situations={situations}>
      <Shop key={key} api={api} view={view} onViewChange={setView} />
    </AppFrame>
  );
}
