import { Button, DatePicker, IconButton } from "@idenflu/idf-ui-react";
import { KeyboardArrowLeftIcon, KeyboardArrowRightIcon } from "@idenflu/idf-ui-react/icons";
import { addDays } from "./dates";

/** 하루나 한 주씩 옮기고, 날짜를 입력해 바로 이동합니다. */
export function DateNav({ unit, date, today, onDateChange }: { unit: "날" | "주"; date: string; today: string; onDateChange: (date: string) => void }) {
  const days = unit === "주" ? 7 : 1;
  return (
    <div className="app-row">
      <IconButton variant="outline" color="secondary" label={`이전 ${unit}`} onClick={() => onDateChange(addDays(date, -days))}><KeyboardArrowLeftIcon /></IconButton>
      <Button variant="outline" color="secondary" onClick={() => onDateChange(today)}>오늘</Button>
      <IconButton variant="outline" color="secondary" label={`다음 ${unit}`} onClick={() => onDateChange(addDays(date, days))}><KeyboardArrowRightIcon /></IconButton>
      <DatePicker className="att-jump" label="이동할 날짜" hideLabel value={date} onValueChange={(next) => { if (next) onDateChange(next); }} />
    </div>
  );
}
