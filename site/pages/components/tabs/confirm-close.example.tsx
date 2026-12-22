import * as React from "react";
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Tabs, TextArea,
} from "@idenflu/idf-ui-react";

const documents = [
  { value: "guide", label: "안내 (고정)", field: "" },
  { value: "meeting", label: "회의 메모", field: "회의 내용" },
  { value: "release", label: "배포 메모", field: "배포 내용" },
];
const allValues = documents.map((item) => item.value);

export function ConfirmCloseTabsExample() {
  const [opened, setOpened] = React.useState(allValues);
  const [selected, setSelected] = React.useState("meeting");
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [closing, setClosing] = React.useState<string | null>(null);
  const closingLabel = documents.find((item) => item.value === closing)?.label ?? "메모";
  const keepButton = React.useRef<HTMLButtonElement>(null);

  // onClose는 요청만 전달하므로, 선택한 탭을 실제로 제거할 때 앞 탭이나 뒤 탭을 함께 선택합니다.
  function removeTab(value: string) {
    if (value === selected) {
      const index = opened.indexOf(value);
      setSelected(opened[index - 1] ?? opened[index + 1] ?? "guide");
    }
    setOpened((values) => values.filter((item) => item !== value));
    setDrafts((values) => ({ ...values, [value]: "" }));
  }

  function requestClose(value: string) {
    if (drafts[value]?.trim()) setClosing(value);
    else removeTab(value);
  }

  function discardAndClose() {
    if (closing) removeTab(closing);
    setClosing(null);
  }

  return (
    <Box display="grid" gap="var(--space-04)" width="100%" minWidth={0}>
      <Tabs
        label="메모 작업"
        value={selected}
        onValueChange={setSelected}
        onClose={requestClose}
        items={documents.filter((item) => opened.includes(item.value)).map((item) => ({
          value: item.value,
          label: item.label,
          closable: item.value !== "guide",
          content: item.value === "guide" ? (
            <p>항상 열려 있는 탭입니다. 메모 탭에 내용을 입력해 보세요.</p>
          ) : (
            <TextArea
              label={item.field}
              value={drafts[item.value] ?? ""}
              onChange={(event) => {
                const text = event.currentTarget.value;
                setDrafts((values) => ({ ...values, [item.value]: text }));
              }}
            />
          ),
        }))}
      />
      <Box>
        <Button variant="outline" size="sm"
          disabled={opened.length === allValues.length}
          onClick={() => setOpened(allValues)}>
          닫은 메모 다시 열기
        </Button>
      </Box>
      <Dialog size="sm" open={closing !== null} initialFocusRef={keepButton}
        onOpenChange={(open) => { if (!open) setClosing(null); }}>
        <DialogTitle>{closingLabel}를 닫을까요?</DialogTitle>
        <DialogContent>
          <p>저장하지 않은 내용은 사라집니다.</p>
        </DialogContent>
        <DialogActions>
          <Button ref={keepButton} variant="outline" onClick={() => setClosing(null)}>
            계속 작성
          </Button>
          <Button color="danger" onClick={discardAndClose}>저장하지 않고 닫기</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
