import { useState } from "react";
import { Box, Segmented } from "@idenflu/idf-ui-react";
import { ListIcon, GridIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";

const options = [
  { value: "list", label: <><ListIcon />목록</> },
  { value: "grid", label: <><GridIcon />격자</> },
  { value: "calendar", label: <><CalendarIcon />캘린더</> },
];

export function SegmentedMotionExample() {
  const [value, setValue] = useState("grid");
  const shared = { options, value, onValueChange: setValue };

  return (
    <Box display="flex" flexDirection="column" gap={16} overflowX="auto">
      <Box display="flex" flexWrap="wrap" alignItems="center" gap={8}>
        <Box as="span" width={96}>기본 · 120ms</Box>
        <Segmented label="기본 전환" {...shared} />
      </Box>
      <Box display="flex" flexWrap="wrap" alignItems="center" gap={8}>
        <Box as="span" width={96}>240ms</Box>
        <Segmented label="240ms 전환" motionDuration={240} {...shared} />
      </Box>
      <Box display="flex" flexWrap="wrap" alignItems="center" gap={8}>
        <Box as="span" width={96}>즉시 전환</Box>
        <Segmented label="즉시 전환" motion={false} {...shared} />
      </Box>
    </Box>
  );
}
