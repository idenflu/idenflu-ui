import { Grid, TextArea } from "@idenflu/idf-ui-react";

export function AutoHeightExample() {
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap="space-06" alignItems="start">
      <TextArea
        label="점검 의견"
        autoHeight
        rows={3}
        defaultValue={"냉각수 펌프의 진동이 기준보다 높습니다.\n베어링을 교체한 뒤 다시 측정합니다."}
        helperText="내용에 맞춰 늘어납니다."
      />
      <TextArea
        label="답글"
        autoHeight
        rows={1}
        maxRows={5}
        placeholder="답글을 입력하세요"
        helperText="다섯 줄을 넘으면 안에서 스크롤합니다."
      />
    </Grid>
  );
}
