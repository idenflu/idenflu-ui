import type { Row } from "./field-api-table";

/**
 * Public CSS variables every field reads. The Text fields, NumberField, Select, TreeSelect and
 * Date picker documents show these rows, so a default is written once.
 * site/tests/css-variables.test.mjs compares the defaults with the package CSS.
 */
export const fieldStyleRows: readonly Row[] = [
  ["--ids-field-bg", "CSS 변수", "--ids-surface-raised", "기본형의 입력 영역 배경입니다. fill은 포커스할 때 이 배경을 사용합니다. Select 옵션 목록 같은 팝업 배경은 --ids-surface-raised를 유지하고, 팝업 안의 검색창에만 적용합니다. 읽기 전용은 기본형과 fill 모두 --ids-surface-readonly 배경에 --ids-border 테두리를, 비활성은 --ids-surface-disabled를 사용합니다."],
  ["--ids-field-fill-bg", "CSS 변수", "라이트 --ids-surface, 채움 Card 안 --ids-surface-raised(흰색) · 다크 --ids-surface-raised(#262626), Card·Dialog·Drawer·Popover 안 --ids-canvas(#141414)", "variant=\"fill\"의 편집 가능한 필드 배경입니다. 호버해도 같습니다. 주변 배경과 구분되도록 위치에 따라 기본색이 달라집니다. 채움 Card는 variant=\"fill\"과 data-surface-style=\"flat\" 영역의 기본 Card입니다. 지정한 값은 모든 위치에 적용합니다. 읽기 전용과 비활성에는 적용하지 않습니다."],
  ["--ids-field-border", "CSS 변수", "라이트 #939393(회색 배경 위 #888888) · 다크 #797979", "기본형의 테두리입니다. 지정하지 않으면 --ids-border-field를 따릅니다. 바깥 배경과 3:1 이상 대비됩니다. 채움 카드와 DataGrid 필터 행은 회색 배경에 맞춘 색을 자동으로 사용합니다. fill은 편집할 수 있을 때 하단선에만 사용하며, 지정하지 않으면 회색 배경에 맞춘 색을 씁니다."],
  ["--ids-field-border-hover", "CSS 변수", "라이트 #6B6B6B · 다크 #9F9F9F", "기본형과 fill의 호버 테두리입니다. 지정하지 않으면 --ids-border-field-hover를 따릅니다. 포커스하면 테두리 대신 --ids-focus 링을, 오류는 --ids-border-danger를 표시합니다."],
  ["--ids-field-text", "CSS 변수", "--ids-text", "입력값과 Select 선택값의 글자색입니다. 읽기 전용은 --ids-text-readonly, 비활성은 --ids-text-disabled를 유지합니다."],
  ["--ids-font-size-body", "CSS 변수", "14px", "입력값, 단위와 Select 선택값의 글자 크기입니다. 터치 화면에서는 16px보다 작으면 16px로 표시합니다. iPhone은 16px보다 작은 입력칸을 누르면 화면을 확대하기 때문입니다."],
  ["--ids-field-label-width", "CSS 변수", "120px", "labelPosition=\"left\"의 라벨 열 너비입니다. 폼에 지정하면 그 안의 모든 필드에 적용됩니다. DescriptionList의 왼쪽 이름 열도 같은 값을 사용합니다."],
];
