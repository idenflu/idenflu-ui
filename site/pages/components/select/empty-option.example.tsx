import { useState } from "react";
import { Box, Button, Caption, Grid, SearchSelect, Select } from "@idenflu/idf-ui-react";

const billingItems = [
  { value: "deposit", label: "1회차 · 계약금" },
  { value: "interim", label: "2회차 · 중도금" },
  { value: "balance", label: "3회차 · 잔금" },
];

const partners = [
  { value: "P-101", label: "한빛물산", description: "120-81-00001" },
  { value: "P-102", label: "새봄상사", description: "120-81-00002" },
  { value: "P-103", label: "푸른전자", description: "120-81-00003" },
];

export function EmptyOptionExample() {
  const [submitted, setSubmitted] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));
      }}
    >
      <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04" alignItems="start">
        <Select
          label="청구 회차"
          name="billingItem"
          options={billingItems}
          emptyOptionLabel="지정 안 함"
          defaultValue="interim"
        />
        <SearchSelect
          label="최종 고객사"
          name="customer"
          options={partners}
          emptyOptionLabel="받는 거래처와 같음"
          placeholder="회사명 검색"
        />
      </Grid>
      <Box display="flex" alignItems="center" gap="var(--ids-space-03)" marginBlock="var(--ids-space-04) 0">
        <Button type="submit" variant="outline" color="secondary">제출값 확인</Button>
        <Caption role="status">{submitted}</Caption>
      </Box>
    </form>
  );
}
