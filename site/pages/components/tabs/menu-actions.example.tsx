import * as React from "react";
import { Box, Tabs, Text, type TabOption, type TabsMenuItem } from "@idenflu/idf-ui-react";

const items: TabOption[] = [
  { value: "overview", label: "개요", content: <p>프로젝트의 목표와 일정을 확인합니다.</p> },
  { value: "members", label: "멤버", content: <p>함께 작업하는 사람을 확인합니다.</p> },
  { value: "history", label: "변경 이력", content: <p>최근 변경 내용을 확인합니다.</p> },
];

export function TabMenuActionsExample() {
  const [value, setValue] = React.useState(items[0].value);
  const [notice, setNotice] = React.useState("");

  React.useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab && items.some((item) => item.value === tab)) setValue(tab);
  }, []);

  // 메뉴를 실행한 시점에 선택되어 있던 탭의 값을 받습니다.
  async function copyAddress(selectedTab: string | null) {
    if (selectedTab === null) return;
    const address = new URL(window.location.href);
    address.searchParams.set("tab", selectedTab);
    const name = items.find((item) => item.value === selectedTab)?.label;
    try {
      await navigator.clipboard.writeText(address.href);
      setNotice(`${name} 탭의 주소를 복사했습니다.`);
    } catch {
      setNotice("주소를 복사하지 못했습니다. 브라우저의 복사 권한을 확인하세요.");
    }
  }

  const menuItems: TabsMenuItem[] = [
    { value: "copy-address", label: "탭 주소 복사", onSelect: copyAddress },
    { value: "share", label: "공유 (준비 중)", disabled: true, onSelect: () => {} },
  ];

  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <Tabs
        className="site-tabs"
        label="프로젝트 정보"
        items={items}
        value={value}
        onValueChange={setValue}
        menuItems={menuItems}
      />
      <Text role="status">{notice}</Text>
    </Box>
  );
}
