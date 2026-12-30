import { Grid, MultiSelect, SearchSelect, type SelectOption } from "@idenflu/idf-ui-react";

const products: readonly SelectOption[] = Array.from({ length: 3000 }, (_, index) => ({
  value: `SKU-${10001 + index}`,
  label: `${["포장 상자", "완충재", "운송장 용지", "보냉 가방"][index % 4]} ${index + 1}`,
  description: index % 3 === 0 ? `SKU-${10001 + index} · 물류 1센터` : undefined,
}));

export function LongListExample() {
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04" alignItems="start">
      <SearchSelect label="품목" options={products} defaultValue="SKU-12000" virtualized />
      <MultiSelect label="묶음 품목" options={products} searchable showSelectAll maxVisibleLabels={2} virtualized />
    </Grid>
  );
}
