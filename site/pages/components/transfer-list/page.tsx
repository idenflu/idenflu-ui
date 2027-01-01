import { Alert, AlertDescription, AlertTitle } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { ReportColumns } from "./columns.example";
import { InspectorAssignment } from "./form.example";
import { RolePermissions } from "./states.example";

export function TransferListPage() {
  return (
    <>
      <Alert severity="info">
        <AlertTitle>실험 단계의 이동 목록</AlertTitle>
        <AlertDescription>
          실험 단계에서는 속성 이름과 기본 스타일이 바뀔 수 있으니 업데이트할 때 변경 이력을 확인하세요.
        </AlertDescription>
      </Alert>
      <Section
        id="transfer-list-columns"
        title="항목을 옮기고 순서 정하기"
        description="왼쪽에서 열을 여러 개 체크해 추가하고, 오른쪽에서 체크한 열을 위아래로 옮겨 보세요. ‘되돌리기’를 누르면 직전 변경부터 하나씩 취소합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="항목 이동과 순서 변경 코드" code={sources["transfer-list/columns"]}>
          <ReportColumns />
        </ExampleFrame>
        <ul>
          <li>체크는 옮길 항목을 고르는 표시입니다. 오른쪽 목록에 있는 항목만 value에 들어가고, 배열 순서는 화면에 보이는 순서와 같습니다.</li>
          <li>제거한 항목은 items에 적은 원래 위치로 돌아갑니다.</li>
          <li>disabled인 항목은 현재 목록에 고정되어 옮길 수 없습니다. 오른쪽에 있으면 값에 계속 포함됩니다. 다른 항목의 순서를 바꾸면 위치는 달라질 수 있습니다.</li>
          <li>여러 항목을 체크하고 순서를 바꾸면 한 칸씩 함께 움직이고, 맨 위나 맨 아래에 닿은 항목은 그 자리에 멈춥니다.</li>
        </ul>
      </Section>
      <Section
        id="transfer-list-usage-guide"
        numbered={false}
        title="사용 기준"
        description="많은 항목에서 여러 개를 고르면서 고른 결과와 순서를 계속 확인해야 할 때 TransferList를 사용합니다."
      >
        <ul>
          <li>표에 표시할 열, 담당자 배정, 보고서 항목처럼 고른 항목의 순서가 의미 있는 작업에 적합합니다.</li>
          <li>항목이 적고 순서가 필요 없으면 <a className="foundation-token-link" href="#/components/selection">CheckboxGroup</a>을 사용합니다.</li>
          <li>입력 폼의 한 줄에서 여러 개를 고르면 <a className="foundation-token-link" href="#/components/select">MultiSelect</a>가 자리를 덜 차지합니다.</li>
          <li>상위와 하위 관계를 보며 하나를 고르면 <a className="foundation-token-link" href="#/components/tree-select">TreeSelect</a>를 사용합니다.</li>
          <li>모든 항목을 한 번에 그립니다. 항목이 수백 개를 넘으면 앱에서 부서나 분류로 범위를 먼저 좁히세요. 범위를 바꿔도 이미 고른 항목은 items에 함께 전달해야 화면에 보이고 제출됩니다.</li>
          <li>두 목록이 놓인 영역이 좁으면 위아래로 쌓입니다. 화면이 넓어도 폭이 좁은 대화상자 안에서는 같은 방식으로 바뀝니다.</li>
        </ul>
      </Section>
      <Section
        id="transfer-list-search"
        numbered={false}
        title="검색 결과만 옮기기"
        description="위 예제의 ‘숨긴 열’에서 ‘일시’를 검색한 뒤 ‘모두 추가’를 누르면 검색된 두 열만 옮깁니다."
      >
        <ul>
          <li>검색은 이름과 설명에서 찾으며 띄어쓰기와 대소문자를 구분하지 않습니다.</li>
          <li>‘모두 추가’와 ‘모두 제거’, 목록 제목의 체크박스는 검색 결과에만 적용합니다.</li>
          <li>체크한 항목은 검색어를 바꿔도 유지됩니다. 여러 번 검색해 체크한 뒤 ‘추가’를 누르면 모두 옮깁니다. 화면에 보이지 않는 항목은 목록 아래에 ‘체크 3개(검색 결과 밖 2개)’처럼 표시합니다.</li>
          <li>오른쪽 목록을 검색하는 동안에는 전체 순서를 볼 수 없으므로 순서를 바꿀 수 없습니다. 검색어를 지우면 다시 바꿀 수 있습니다.</li>
        </ul>
      </Section>
      <Section
        id="transfer-list-form"
        numbered={false}
        title="폼에서 저장하기"
        description="담당자를 고르지 않고 저장하면 필수 안내가 나옵니다. 담당자를 추가해 저장하면 이 예제의 첫 요청은 실패하고, 다시 저장하면 완료됩니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="폼 저장과 다시 시도 코드" code={sources["transfer-list/form"]}>
          <InspectorAssignment />
        </ExampleFrame>
        <ul>
          <li>name을 지정하면 고른 항목마다 같은 이름으로 제출합니다. FormData.getAll()이 화면 순서대로 값을 돌려줍니다.</li>
          <li>폼을 초기화하면 처음 값과 순서로 돌아가고 체크, 검색어, 되돌리기 기록을 지웁니다. value를 지정했다면 앱이 onReset에서 값을 되돌립니다.</li>
          <li>저장하지 못해도 고른 항목을 비우지 않습니다. 무엇을 저장하지 못했는지와 다시 시도할 방법을 알립니다.</li>
        </ul>
      </Section>
      <Section
        id="transfer-list-states"
        numbered={false}
        title="읽기 전용, 비활성, 오류"
        description="상태를 바꿔 조작할 수 있는 부분을 비교하세요. 순서가 필요 없는 권한 목록이므로 순서 변경과 검색을 껐습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="이동 목록 상태 코드" code={sources["transfer-list/states"]}>
          <RolePermissions />
        </ExampleFrame>
        <p>읽기 전용은 옮기는 버튼과 체크박스를 숨기고 값을 제출합니다. 비활성은 값을 바꾸는 조작과 검색을 막고 제출에서도 제외하며, 긴 목록은 키보드로 스크롤해 볼 수 있습니다.</p>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}
