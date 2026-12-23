import * as React from "react";
import { DashboardDemo } from "../dashboard/example";
import { MasterDetailDemo } from "../master-detail/example";
import { ProjectDetailDemo } from "../project-detail/example";
import { ProjectListDemo } from "../project-list/example";
import type { CompositionKey } from "./compositions";
import { EquipmentCardsDemo } from "./equipment-cards/example";
import { OrderFormDemo } from "./order-form/example";
import { OrderItemsDemo } from "./order-items/example";
import { OrgUsersDemo } from "./org-users/example";
import { PartnerFormDemo } from "./partner-form/example";
import { RequestTabsDemo } from "./request-tabs/example";

/** The live screens. Each one is the module whose source the viewer copies. */
const screens: Record<CompositionKey, React.ComponentType> = {
  query: ProjectListDemo,
  masterDetail: MasterDetailDemo,
  topBottom: OrderItemsDemo,
  treeList: OrgUsersDemo,
  searchTabs: RequestTabsDemo,
  listDrawer: ProjectDetailDemo,
  basicForm: PartnerFormDemo,
  orderForm: OrderFormDemo,
  cardList: EquipmentCardsDemo,
  dashboard: DashboardDemo,
};

export function CompositionScreen({ name }: { name: CompositionKey }) {
  const Screen = screens[name];
  return <Screen />;
}
