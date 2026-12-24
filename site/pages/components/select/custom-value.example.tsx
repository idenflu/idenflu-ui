import { useState } from "react";
import { Box, Caption, Grid, MultiSelect, SearchSelect } from "@idenflu/idf-ui-react";

const units = [
  { value: "EA", label: "EA" },
  { value: "박스", label: "박스" },
  { value: "식", label: "식" },
];

const tags = [
  { value: "긴급", label: "긴급" },
  { value: "재주문", label: "재주문" },
];

export function CustomValueExample() {
  const [unit, setUnit] = useState("EA");
  const [selectedTags, setSelectedTags] = useState<string[]>(["긴급"]);
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04" alignItems="start">
      <Box display="grid" gap="var(--ids-space-02)">
        <SearchSelect
          label="단위"
          options={units}
          allowCustomValue
          placeholder="고르거나 입력"
          value={unit}
          onValueChange={setUnit}
        />
        <Caption role="status">단위: {unit || "없음"}</Caption>
      </Box>
      <Box display="grid" gap="var(--ids-space-02)">
        <MultiSelect
          label="주문 태그"
          options={tags}
          searchable
          allowCustomValue
          presentation="inline"
          value={selectedTags}
          onValueChange={setSelectedTags}
        />
        <Caption role="status">태그: {selectedTags.join(", ") || "없음"}</Caption>
      </Box>
    </Grid>
  );
}
