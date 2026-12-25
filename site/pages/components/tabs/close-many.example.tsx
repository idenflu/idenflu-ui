import * as React from "react";
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Tabs, TextArea,
} from "@idenflu/idf-ui-react";

const documents = [
  { value: "home", label: "홈 (고정)" },
  { value: "meeting", label: "회의 메모" },
  { value: "release", label: "배포 메모" },
  { value: "archive", label: "보관 메모", disabled: true },
];
const allValues = documents.map((item) => item.value);
const labelOf = (value: string) =>
  documents.find((item) => item.value === value)?.label ?? value;

export function CloseManyTabsExample() {
  const [opened, setOpened] = React.useState(allValues);
  const [selected, setSelected] = React.useState("release");
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  // 창이 사라지는 동안 문구가 바뀌지 않도록 요청한 내용을 남겨 둡니다.
  const [request, setRequest] = React.useState<{ values: string[]; unsaved: string[] }>({
    values: [], unsaved: [],
  });
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const keepButton = React.useRef<HTMLButtonElement>(null);

  function removeTabs(values: string[]) {
    // 선택한 탭도 닫으면 그 앞에 남은 탭을 선택합니다. 고정한 홈은 항상 남습니다.
    if (values.includes(selected)) {
      const before = opened.slice(0, opened.indexOf(selected)).reverse();
      setSelected(before.find((value) => !values.includes(value)) ?? "home");
    }
    setOpened((current) => current.filter((value) => !values.includes(value)));
    setDrafts((current) =>
      Object.fromEntries(Object.entries(current).filter(([value]) => !values.includes(value)))
    );
  }

  // 탭 하나를 닫을 때와 여러 탭을 닫을 때 모두 한 번만 확인합니다.
  function requestClose(values: string[]) {
    const unsaved = values.filter((value) => drafts[value]?.trim());
    if (unsaved.length) {
      setRequest({ values, unsaved });
      setConfirmOpen(true);
    } else removeTabs(values);
  }

  function discardAndClose() {
    removeTabs(request.values);
    setConfirmOpen(false);
  }

  return (
    <Box width="100%" minWidth={0}>
      <Tabs
        className="site-tabs"
        label="열린 메모"
        value={selected}
        onValueChange={setSelected}
        onClose={(value) => requestClose([value])}
        onCloseMany={requestClose}
        menuItems={[{
          value: "reopen",
          label: "닫은 탭 다시 열기",
          disabled: opened.length === allValues.length,
          onSelect: () => setOpened(allValues),
        }]}
        items={documents.filter((item) => opened.includes(item.value)).map((item) => ({
          ...item,
          closable: item.value !== "home",
          content: item.value === "home" ? (
            <p>항상 열려 있는 탭입니다. 메모 탭에 내용을 입력해 보세요.</p>
          ) : (
            <TextArea
              label={`${item.label} 내용`}
              value={drafts[item.value] ?? ""}
              onChange={(event) => {
                const text = event.currentTarget.value;
                setDrafts((current) => ({ ...current, [item.value]: text }));
              }}
            />
          ),
        }))}
      />
      <Dialog size="sm" open={confirmOpen} initialFocusRef={keepButton}
        onOpenChange={setConfirmOpen}>
        <DialogTitle>탭 {request.values.length}개를 닫을까요?</DialogTitle>
        <DialogContent>
          <p>{request.unsaved.map(labelOf).join(", ")} 탭에서 저장하지 않은 내용이 사라집니다.</p>
        </DialogContent>
        <DialogActions>
          <Button ref={keepButton} variant="outline" onClick={() => setConfirmOpen(false)}>
            계속 작성
          </Button>
          <Button color="danger" onClick={discardAndClose}>저장하지 않고 닫기</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
