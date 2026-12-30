import { ClassNamesTable, StateTable } from "../style-target-tables";
import { Section } from "../../../components/Section";
import { ReferenceTable, focusProps, labelPositionProps, pickerProps } from "../field-api-table";
import { fieldStyleRows } from "../field-styles";

export function APIReference() {
  return (
    <>
      <Section
        id="color-picker-api"
        numbered={false}
        title="ColorPicker API"
        description="HEX 색상값을 직접 입력하거나 팝업의 추천 색과 최근 사용 색에서 고르는 필드입니다. 값은 소문자 HEX 문자열이며 빈 값은 빈 문자열입니다."
      >
        <ReferenceTable
          label="ColorPicker 공통 속성"
          contracts="ColorPicker"
          rows={[
            ...pickerProps,
            ...focusProps,
            ...labelPositionProps,
            ["variant", "'default'", "입력 영역의 스타일입니다. default는 테두리, fill은 채운 배경과 얇은 하단선입니다."],
          ]}
        />
        <ReferenceTable
          label="ColorPicker 색상 속성"
          contracts="ColorPicker"
          rows={[
            ["value / defaultValue", "undefined / ''", "value는 부모가 관리하는 확정 색상, defaultValue는 필드가 관리할 때의 초깃값입니다. #RRGGBB, alpha를 켜면 #RRGGBBAA를 사용합니다. 이 필드가 읽을 수 없는 값을 넘기면 입력에 그대로 보여 주고 오류로 판정하며, 미리보기와 제출값은 비웁니다."],
            ["onValueChange", "undefined", "팔레트, 최근 색, 직접 입력, 불투명도 조절로 색을 확정하면 소문자 HEX 문자열을 전달합니다. 값을 비워 확정하면 빈 문자열입니다. 입력하는 동안과 형식이 잘못된 입력에는 호출하지 않습니다."],
            ["alpha", "false", "투명도 편집을 켭니다. 값은 항상 8자리이며 팝업에 불투명도 조절을 표시합니다."],
            ["palette", "기본 8색", "추천 색 목록입니다. HEX 문자열이나 { value, label } 객체를 섞어 쓸 수 있고, label은 색 이름으로 보여 주고 읽어 줍니다. 읽을 수 없는 항목은 표시하지 않습니다. 빈 배열이면 추천 색 구역을 숨깁니다."],
            ["recentColors / defaultRecentColors", "undefined / []", "recentColors는 앱이 보관하는 최근 색, defaultRecentColors는 필드가 관리할 때의 초깃값입니다. 앞에 있는 색이 최근 색이며 중복은 한 번만 표시합니다."],
            ["onRecentColorsChange", "undefined", "색이 값으로 확정되면 그 색을 앞에 둔 새 목록을 전달합니다. 제어형에서 부모가 값을 거절하면 호출하지 않습니다. 불투명도는 팝업을 닫을 때 마지막 값만 기록합니다. 저장 위치와 보관 기간은 앱에서 정합니다."],
            ["maxRecentColors", "8", "보관하고 표시할 최근 색의 최대 개수입니다. 0이면 최근 색을 기록하거나 표시하지 않습니다."],
            ["placeholder", "'#RRGGBB' / '#RRGGBBAA'", "값이 비어 있을 때의 입력 안내입니다. alpha를 켜면 8자리 안내를 사용합니다."],
          ]}
        />
        <ReferenceTable
          label="ColorPickerOption 속성"
          contracts="ColorPickerOption"
          rows={[
            ["value", "필수", "객체로 적는 추천 색의 HEX 코드입니다. 이름이 필요 없으면 객체 대신 문자열을 씁니다."],
            ["label", "필수", "색 이름입니다. 색 버튼에 표시하고 코드와 함께 읽어 줍니다."],
          ]}
        />
        <ClassNamesTable
          label="ColorPicker classNames"
          rows={[
            ["label", "라벨입니다.", "1개"],
            ["input", "색상 코드를 입력하는 input입니다.", "1개"],
            ["popup", "추천 색과 최근 색을 담은 role=\"dialog\" 팝업입니다.", "닫힌 상태를 포함해 1개"],
            ["helperText", "도움말입니다.", "표시할 때 1개"],
            ["error", "오류 문구입니다.", "표시할 때 1개"],
          ]}
        />
        <StateTable
          label="ColorPicker 상태 속성"
          rows={[
            ["input", "aria-invalid=\"true\"", "확정하려던 값의 형식이 잘못됐거나 외부 error가 있을 때", "속성이 없거나 외부 aria-invalid를 따릅니다."],
            ["popup 안의 색 버튼", "aria-pressed=\"true\"", "현재 값과 같은 색", "\"false\"입니다."],
          ]}
        />
      </Section>
      <Section
        id="color-picker-format"
        numbered={false}
        title="입력 형식"
        description="Enter를 누르거나 입력을 벗어나면 확정합니다. 대소문자는 구분하지 않고 #은 생략할 수 있으며, 전각으로 입력한 글자는 반각으로 읽습니다."
      >
        <ReferenceTable
          label="ColorPicker 입력 형식"
          rows={[
            ["#RRGGBB", "불투명·투명도 모드", "#1F6FEB → #1f6feb", "투명도 모드에서는 #1f6febff로 확정합니다."],
            ["#RGB", "불투명·투명도 모드", "#0AF → #00aaff", "각 자리를 두 번씩 씁니다."],
            ["#RRGGBBAA", "투명도 모드", "#1f6feb80", "마지막 두 자리가 불투명도입니다. 00은 완전 투명, ff는 불투명입니다."],
            ["#RGBA", "투명도 모드", "#0af8 → #00aaff88", "각 자리를 두 번씩 씁니다."],
            ["빈 값", "불투명·투명도 모드", "''", "required이면 오류이며 확정하지 않습니다."],
            ["그 밖", "—", "rgb(0 0 0), blue, #12345", "오류 문구를 보여 주고 마지막 확정값을 유지합니다. 불투명 모드에서는 4·8자리도 잘못된 형식입니다."],
          ]}
        />
      </Section>
      <Section
        id="color-picker-styles"
        numbered={false}
        title="스타일"
        description="다른 입력 필드와 같은 테마·크기 값을 사용합니다."
      >
        <ReferenceTable
          label="ColorPicker 스타일"
          rows={[
            ["size / className / classNames", "지원 속성", "md / undefined / undefined", "크기는 size로, 배치는 바깥 요소의 className으로 지정합니다."],
            ...fieldStyleRows,
          ]}
        />
      </Section>
    </>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="color-picker-keyboard"
      numbered={false}
      title="키보드"
      description="입력과 색상 목록 버튼은 각각 Tab으로 이동합니다."
    >
      <ReferenceTable
        label="ColorPicker 키보드"
        rows={[
          ["Enter", "입력", "확정", "입력한 색을 확정합니다. 폼의 암묵적 제출은 일어나지 않습니다."],
          ["Escape", "입력", "입력 취소", "확정하기 전의 글자나 오류를 되돌립니다. 되돌릴 것이 없으면 바깥 대화 상자 등이 처리합니다."],
          ["Enter / Space", "색상 목록 버튼", "열기·닫기", "팝업을 열거나 닫습니다. 초점은 버튼에 남습니다."],
          ["Tab / Shift+Tab", "버튼·팝업", "이동", "팝업의 색 버튼과 불투명도 조절로 이동합니다. 필드를 벗어나면 팝업을 닫습니다."],
          ["Enter / Space", "색 버튼", "선택", "색을 확정합니다. 불투명 모드는 팝업을 닫고 색상 목록 버튼으로 초점을 돌려주며, 투명도 모드는 이어서 조절할 수 있도록 열어 둡니다."],
          ["← / → / ↑ / ↓ / Home / End", "불투명도", "조절", "1%씩 바꾸거나 0%·100%로 이동합니다."],
          ["Escape", "팝업", "닫기", "팝업을 닫고 색상 목록 버튼으로 초점을 돌려줍니다. 고른 색은 유지합니다."],
        ]}
      />
    </Section>
  );
}
