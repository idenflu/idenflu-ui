import { Section } from "../../../components/Section";
import { ReferenceTable } from "../../components/field-api-table";

export function PreferenceColors() {
  return (
    <Section
      id="colors-preferences"
      title="화면 조정에서 복사하는 색상 변수"
      numbered={false}
      description="화면 조정은 선택한 색을 바탕으로 글자와 배경의 대비를 보정합니다. CSS 복사에는 두 테마에서 바꾼 색과 그에 따라 계산한 값이 함께 들어갑니다."
    >
      <p className="site-caption">
        아래 표의 기본값은 앱에서 해당 변수를 지정하지 않았을 때 쓰는 색입니다. 앱 전체는 <code>:root</code>에,
        일부 영역이나 컴포넌트 하나는 해당 요소의 클래스에 지정합니다. 영역에 지정한 값은 그 안에서만 상속됩니다.
      </p>
      <ReferenceTable
        label="채움 버튼의 상태별 색상"
        rows={[
          ["--ids-primary-control", "CSS 변수", "라이트 --ids-primary · 다크 #1F6FEB", "primary 채움 버튼의 기본 배경입니다. 링크와 선택 표시의 색은 유지합니다."],
          ["--ids-primary-control-hover", "CSS 변수", "라이트 --ids-primary-hover · 다크 #175FCE", "primary 채움 버튼에 포인터를 올렸을 때의 배경입니다."],
          ["--ids-primary-control-pressed", "CSS 변수", "라이트 --ids-primary-pressed · 다크 #154FA9", "primary 채움 버튼을 누르는 동안의 배경입니다."],
          ["--ids-text-on-primary", "CSS 변수", "라이트 --ids-text-on-color · 다크 --ids-color-white", "primary 채움 버튼의 글자와 아이콘 색입니다. 세 배경에서 모두 대비를 확인합니다."],
          ["--ids-danger-control", "CSS 변수", "--ids-danger", "danger 채움 버튼의 기본 배경입니다. 오류 표시의 색은 유지합니다."],
          ["--ids-danger-control-hover", "CSS 변수", "--ids-danger-hover", "danger 채움 버튼에 포인터를 올렸을 때의 배경입니다."],
          ["--ids-danger-control-pressed", "CSS 변수", "--ids-danger-pressed", "danger 채움 버튼을 누르는 동안의 배경입니다."],
          ["--ids-text-on-danger", "CSS 변수", "--ids-text-on-color · 다크 누름은 --ids-color-white", "danger 채움 버튼의 글자와 아이콘 색입니다."],
        ]}
      />
      <p className="site-caption">
        배경을 직접 바꾸면 호버와 누름 색도 함께 지정하세요. 버튼 하나에 지정한 <code>--ids-button-bg</code> 계열과
        <code>--ids-button-text</code>가 해당 상태의 색보다 우선합니다.
      </p>
      <ReferenceTable
        label="입력 경계와 선택 표시"
        rows={[
          ["--ids-border-field", "CSS 변수", "라이트 #939393(채움형 하단선 #888888) · 다크 #797979", "일반 입력과 secondary 외곽선 버튼의 기본 경계, 편집할 수 있는 채움형 입력의 하단선입니다. --ids-field-border와 --ids-button-border가 우선하며 DataGrid 필터 행과 셀 편집기는 자체 경계를 유지합니다."],
          ["--ids-border-field-hover", "CSS 변수", "라이트 #6B6B6B · 다크 #9F9F9F", "입력에 포인터를 올렸을 때의 기본 경계입니다. --ids-field-border-hover가 우선합니다."],
          ["--ids-field-error-text", "CSS 변수", "--ids-text-danger", "입력 아래 오류 문구의 글자색입니다."],
          ["--ids-selection-checked-mark", "CSS 변수", "--ids-text-on-color", "Checkbox의 체크와 부분 선택 표시와 켜진 Switch의 손잡이 색입니다."],
          ["--ids-date-picker-selected-text", "CSS 변수", "--ids-text-on-color", "달력에서 선택한 날짜의 숫자 색입니다."],
          ["--ids-date-picker-selected-bg-hover", "CSS 변수", "--ids-primary-hover", "선택한 날짜에 포인터를 올렸을 때의 배경입니다."],
        ]}
      />
      <ReferenceTable
        label="Badge와 Chip의 상태별 색상"
        rows={[
          ["--ids-primary-tint", "CSS 변수", "--ids-primary-lightest", "primary Badge와 연한 배경의 primary Chip에 쓰는 배경입니다."],
          ["--ids-primary-tint-text", "CSS 변수", "Badge --ids-text-accent · Chip --ids-primary", "연한 primary 배경 위의 글자색입니다."],
          ["--ids-info-tint", "CSS 변수", "--ids-info-lightest", "안내 Badge와 연한 배경의 안내 Chip에 쓰는 배경입니다."],
          ["--ids-info-tint-text", "CSS 변수", "--ids-info", "연한 안내 배경 위의 글자색입니다."],
          ["--ids-danger-tint", "CSS 변수", "--ids-danger-lightest", "오류 Badge와 연한 배경의 오류 Chip에 쓰는 배경입니다."],
          ["--ids-danger-tint-text", "CSS 변수", "--ids-danger", "연한 오류 배경 위의 글자색입니다."],
          ["--ids-primary-fill-text", "CSS 변수", "--ids-text-on-color", "primary 채움 Badge와 Chip, 선택한 primary Chip의 글자색입니다."],
          ["--ids-info-fill-text", "CSS 변수", "--ids-text-on-color", "안내 채움 Badge와 Chip, 선택한 안내 Chip의 글자색입니다."],
          ["--ids-danger-fill-text", "CSS 변수", "--ids-text-on-color", "오류 채움 Badge와 Chip, 선택한 오류 Chip의 글자색입니다."],
          ["--ids-success-fill-text", "CSS 변수", "--ids-text-on-color", "완료 채움 Badge와 Chip, 선택한 완료 Chip의 글자색입니다."],
          ["--ids-warning-fill-text", "CSS 변수", "--ids-text-on-color", "주의 채움 Badge와 Chip, 선택한 주의 Chip의 글자색입니다."],
        ]}
      />
    </Section>
  );
}
