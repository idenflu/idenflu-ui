import { useState } from "react";
import { Box, DatePicker, DateTimePicker, Segmented } from "@idenflu/idf-ui-react";

const speeds = [
  { value: "smooth", label: "기본 · 120ms" },
  { value: "quick", label: "빠르게 · 60ms" },
  { value: "none", label: "없음" },
];

export function DateMotionExample() {
  const [motion, setMotion] = useState("smooth");

  return (
    <Box data-motion={motion} display="flex" flexDirection="column" gap={16} maxWidth={360}>
      <Segmented label="달력 모션" options={speeds} value={motion} onValueChange={setMotion} />
      <DatePicker label="방문일" defaultValue="2026-12-15" />
      <DateTimePicker label="방문 일시" defaultValue="2026-12-15T09:30" />
    </Box>
  );
}
