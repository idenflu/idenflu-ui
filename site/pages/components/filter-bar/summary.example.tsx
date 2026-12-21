import * as React from "react";
import {
  Button, Drawer, DrawerActions, DrawerContent, DrawerTitle, FilterBar, MultiSelect,
} from "@idenflu/idf-ui-react";

const options = ["준비 중", "진행 중", "완료"].map((label) => ({ label, value: label }));

export function SummaryExample() {
  const [open, setOpen] = React.useState(false);
  const [states, setStates] = React.useState(["준비 중", "진행 중"]);
  const [draft, setDraft] = React.useState<string[]>([]);
  return (
    <>
      <FilterBar label="프로젝트 조건 요약" filtersLabel="적용된 조건"
        filters={states.map((value) => ({ id: value, label: "상태", value }))}
        onFilterRemove={({ id }) => setStates(states.filter((state) => state !== id))}
        actions={<Button variant="outline" onClick={() => {
          setDraft(states);
          setOpen(true);
        }}>조건 설정</Button>}
      />
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTitle>조건 설정</DrawerTitle>
        <DrawerContent>
          <MultiSelect label="상태" options={options} value={draft} onValueChange={setDraft} />
        </DrawerContent>
        <DrawerActions>
          <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
          <Button onClick={() => {
            setStates(draft);
            setOpen(false);
          }}>적용</Button>
        </DrawerActions>
      </Drawer>
    </>
  );
}
