import * as React from "react";
import { Button, FilterBar, Segmented, TextField, type FilterBarActionLayout } from "@idenflu/idf-ui-react";

const layouts: { value: FilterBarActionLayout; label: string }[] = [
  { value: "auto", label: "auto" },
  { value: "bottom", label: "bottom" },
  { value: "stretch", label: "stretch" },
];

export function ActionsExample() {
  const [layout, setLayout] = React.useState<FilterBarActionLayout>("auto");
  const [keyword, setKeyword] = React.useState("");
  const [searches, setSearches] = React.useState(0);
  return (
    <>
      <Segmented label="actionLayout" options={layouts} value={layout}
        onValueChange={(value) => setLayout(value as FilterBarActionLayout)} />
      <FilterBar label="버튼 배치 비교" actionLayout={layout}
        onSubmit={() => setSearches(searches + 1)}
        actions={<>
          <Button variant="outline" color="secondary" onClick={() => setKeyword("")}>초기화</Button>
          <Button type="submit">검색</Button>
        </>}
      >
        <TextField label="프로젝트명" type="search" value={keyword}
          onChange={(event) => setKeyword(event.target.value)} />
      </FilterBar>
      <output>검색 {searches}회</output>
    </>
  );
}
