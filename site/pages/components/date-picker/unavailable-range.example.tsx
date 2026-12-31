import { useState } from "react";
import { Box, DateRangePicker, Grid, type DateRangeValue } from "@idenflu/idf-ui-react";

// 실제 휴무일은 앱이 서버에서 받아 판별합니다.
const holidays = ["2026-12-25", "2027-01-01"];
const isClosed = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = new Date(year, month - 1, day).getDay();
  return weekday === 0 || weekday === 6 || holidays.includes(date);
};
const describe = ([start, end]: DateRangeValue) =>
  start && end ? `${start} ~ ${end}` : start ? `${start} ~ 종료일 선택 전` : "선택 안 함";

export function UnavailableRangeExample() {
  const [booking, setBooking] = useState<DateRangeValue>([null, null]);
  const [delivery, setDelivery] = useState<DateRangeValue>([null, null]);
  return (
    <Grid container columns={{ xs: 1, md: 2 }} rowGap={24} columnGap={32} alignItems="start">
      <Box display="grid" gap={8}>
        <DateRangePicker
          label="시설 예약 기간"
          name="booking"
          min="2026-12-01"
          max="2027-02-26"
          isDateDisabled={isClosed}
          value={booking}
          onValueChange={setBooking}
          helperText="주말과 공휴일을 하루라도 포함하면 예약할 수 없습니다."
        />
        <span role="status" aria-label="시설 예약 확정값">{describe(booking)}</span>
      </Box>
      <Box display="grid" gap={8}>
        <DateRangePicker
          label="배송 기간"
          name="delivery"
          min="2026-12-01"
          max="2027-02-26"
          isDateDisabled={isClosed}
          allowDisabledDatesInRange
          value={delivery}
          onValueChange={setDelivery}
          helperText="출발일과 도착일만 영업일이면 됩니다."
        />
        <span role="status" aria-label="배송 확정값">{describe(delivery)}</span>
      </Box>
    </Grid>
  );
}
