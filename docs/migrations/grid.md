# 단일 Grid API로 전환하기

이 변경을 포함한 릴리스부터 컨테이너와 항목을 모두 `Grid`로 작성합니다. 이전 이름이나 화면 너비 기준으로 돌아가는 옵션은 없습니다. 업데이트할 때 모든 사용처와 공통 래퍼를 함께 변경하세요.

## 기존 코드

```tsx
import { Grid, GridItem } from "@idenflu/idf-ui-react";

<Grid columns={{ base: 1, sm: 2 }} gap="var(--space-03)">
  <GridItem colSpan={2}>프로젝트명</GridItem>
  <GridItem colSpan="full">요약</GridItem>
</Grid>
```

## 전환한 코드

```tsx
import { Grid } from "@idenflu/idf-ui-react";

<Grid container columns={{ xs: 1, sm: 2 }} gap="space-03">
  <Grid size={2}>프로젝트명</Grid>
  <Grid size="full">요약</Grid>
</Grid>
```

| 기존 | 변경 후 |
| --- | --- |
| `<Grid>`로 한 열 구성 | `<Grid container columns={1}>` |
| `GridItem`, `GridItemProps` | `Grid`, `GridProps` |
| `colSpan`, `colSpan="full"` | `size`, `size="full"` |
| `base` | `xs` |
| 개발 중 사용한 `containerColumns={{ base: 1, "26rem": 2, "40rem": 3 }}` | `container columns={{ xs: 1, sm: 2, md: 3 }}` |
| `.idsGridItem-root` | 모든 항목과 컨테이너에 `.idsGrid-root`, 컨테이너에는 `.idsGrid-container` 추가 |

기본 열 수는 1에서 12로 바뀝니다. 일반 자식은 한 칸씩 자동 배치되므로 여러 칸을 쓰거나 정렬을 지정할 때만 감싸세요. 숫자 `size`는 부모의 열 수를 넘지 않습니다. `size="full"`은 모든 구간에서 새 행 전체를 차지합니다. `rowSpan`은 기존처럼 행 수를 지정합니다.

## 반응형 기준

기존에는 화면 너비를 사용했습니다. 이제 안쪽 여백과 테두리를 뺀 Grid 콘텐츠 너비가 기준입니다. xs부터 차례대로 0, 26rem, 40rem, 60rem, 80rem에서 구간이 시작됩니다. 생략한 구간은 앞의 값을 이어받습니다. 서버에서는 xs로 시작하고 브라우저가 너비를 측정해 갱신합니다.

중첩된 `<Grid container size={6}>`의 size는 바깥 Grid의 구간을 사용합니다. 내부의 columns와 자식 size는 중첩 Grid의 콘텐츠 너비를 사용합니다. 넓은 화면의 좁은 패널에서도 배치를 확인하세요. [앱·영역별 분기점 조정](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-grid-title)에서 새 기준을 설정할 수 있습니다.

`gap`, `rowGap`, `columnGap`에 `space-01`부터 `space-20`까지의 이름을 직접 지정할 수 있습니다. `"space-03"`과 `"var(--space-03)"`은 여백 배율을 따르고 숫자 `12`는 12px로 유지됩니다. 축별 설정은 지정한 구간부터 공통 간격에 우선합니다.
