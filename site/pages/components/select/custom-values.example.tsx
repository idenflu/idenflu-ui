import { Avatar, Box, Grid, MultiSelect, Select, Text } from "@idenflu/idf-ui-react";
import { MonitorIcon, CameraIcon, PrinterIcon } from "@idenflu/idf-ui-react/icons";

const products = [
  { value: "display", label: "모니터", symbol: MonitorIcon, description: "320,000원" },
  { value: "camera", label: "카메라", symbol: CameraIcon, description: "96,000원" },
  { value: "printer", label: "프린터", symbol: PrinterIcon, description: "175,000원" },
] as const;

const countries = [
  { value: "KR", label: "대한민국", flag: "🇰🇷", description: "+82" },
  { value: "JP", label: "일본", flag: "🇯🇵", description: "+81" },
  { value: "US", label: "미국", flag: "🇺🇸", description: "+1" },
];

export function CustomValuesExample() {
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04" alignItems="start">
      <MultiSelect
        label="주문 상품"
        options={products}
        defaultValue={["display", "camera"]}
        presentation="inline"
        renderOption={(product, { selected }) => (
          <>
            <Avatar size="sm" shape="square" color="neutral" aria-hidden="true"><product.symbol /></Avatar>
            <Box as="span" flex="1">{product.label}</Box>
            <Text tabularNums weight={selected ? "semibold" : "regular"}>{product.description}</Text>
          </>
        )}
        renderValue={(product) => (
          <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-01)">
            <product.symbol size={14} />
            {product.label}
          </Box>
        )}
      />
      <Select
        label="국가 번호"
        options={countries}
        defaultValue="KR"
        renderOption={(country) => (
          <>
            <span aria-hidden="true">{country.flag}</span>
            <Box as="span" flex="1">{country.label}</Box>
            <Text tabularNums>{country.description}</Text>
          </>
        )}
        renderValue={(country) => <>{country.flag} {country.description}</>}
      />
    </Grid>
  );
}
