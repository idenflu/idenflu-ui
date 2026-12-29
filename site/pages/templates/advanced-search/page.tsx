import { RecoveryTable } from "../../../components/RecoveryTable";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { TemplateExample } from "../template-example";

export function AdvancedSearchTemplate() {
  return (
    <>
      <Section
        id="advanced-search-example"
        numbered={false}
        title="조건 조합과 저장"
        description="항목과 비교 방법을 골라 조건을 더하고 적용합니다. 그룹 안의 조건과 그룹끼리 각각 ‘모두 (AND)’나 ‘하나라도 (OR)’로 묶습니다. 적용한 조건에 이름을 붙여 저장하면 다음에 바로 불러옵니다."
      >
        <TemplateExample id="advanced-search" />
      </Section>
      <Section
        id="advanced-search-usage"
        numbered={false}
        title="사용 기준"
        description="사용자마다 찾는 기준이 다르고 같은 조합을 반복해서 쓰는 목록에 사용합니다."
      >
        <ul>
          <li>늘 쓰는 조건이 서너 개로 정해져 있으면 <a href={documentHref("components/filter-bar")}>FilterBar</a>로 충분합니다. 조건을 직접 만들어야 할 때 고급 검색을 더합니다.</li>
          <li>AND와 OR는 ‘모두’, ‘하나라도’와 함께 적습니다. 둘을 섞을 때는 조건을 그룹으로 나누고 한 그룹 안에서는 하나만 쓰게 해, 무엇이 먼저 묶이는지 드러냅니다. 그룹 안에 다시 그룹을 넣지는 않습니다.</li>
          <li>작성 중인 조건과 결과에 적용한 조건을 나눠 보관합니다. 조건을 고치는 동안에는 이전 결과를 유지하고, ‘적용’을 눌렀을 때만 결과를 바꿉니다.</li>
          <li>결과 위에는 적용한 조건을 그룹과 ‘그리고’, ‘또는’까지 글로 보여 주고 하나씩 뺄 수 있게 합니다. 항목에 맞는 입력을 쓰고, 항목을 바꾸면 맞지 않는 값은 비웁니다.</li>
          <li>저장한 조건은 사용자마다 따로 둡니다. 불러와 고친 조건은 바뀐 상태임을 표시하고, 덮어쓸지 다른 이름으로 저장할지 사용자가 고르게 합니다.</li>
          <li>예제는 저장한 조건을 이 브라우저에 보관하므로 새로고침해도 남습니다. 앱에서는 서버에 저장해야 다른 기기에서도 같은 조건을 쓸 수 있습니다. 조건의 항목과 권한은 서버가 다시 확인합니다.</li>
        </ul>
        <h3>관련 문서</h3>
        <ul>
          <li><a href={documentHref("patterns/project-list")}>조회와 목록</a> · 정해진 조건으로 찾고 정렬하는 기본 흐름입니다.</li>
          <li><a href={documentHref("patterns/data-states")}>데이터 상태</a> · 최초 빈 데이터와 검색 결과 없음을 구분하는 기준입니다.</li>
        </ul>
      </Section>
      <Section
        id="advanced-search-recovery"
        numbered={false}
        title="오류와 복구"
        description="잘못된 조건이나 실패한 요청 때문에 만들어 둔 조건을 잃지 않게 합니다."
      >
        <RecoveryTable label="고급 검색 오류와 복구" rows={[
          ["값이 빠지거나 범위가 거꾸로인 조건", "이전 결과가 그대로 있고 잘못된 입력에 이유가 표시됩니다.", "값을 채우거나 조건을 빼고 다시 적용합니다."],
          ["조회 실패", "작성한 조건과 적용한 조건이 남습니다.", "‘다시 조회’를 누르면 같은 조건으로 찾습니다."],
          ["조건에 맞는 결과 없음", "적용한 조건과 함께 결과가 없다고 알립니다.", "조건을 하나씩 빼거나 ‘조건 모두 지우기’를 누릅니다."],
          ["이미 있는 이름으로 저장", "저장 창과 입력한 이름이 남고 이름 입력으로 포커스가 이동합니다.", "다른 이름을 입력합니다."],
          ["조건 저장·삭제 실패", "저장해 둔 조건과 검색 결과가 바뀌지 않습니다.", "같은 버튼을 다시 누릅니다. 브라우저가 저장을 막았다면 사이트 데이터 설정을 확인합니다."],
        ]} />
      </Section>
      <Section id="advanced-search-testing" numbered={false} title="테스트 절차" description="위 예제를 새 탭에서 열고 순서대로 확인합니다. 앱에 옮긴 뒤에도 같은 순서로 검사합니다.">
        <ol>
          <li>한 그룹에 조건을 두 개 만들어 ‘모두 (AND)’로 적용한 뒤 ‘하나라도 (OR)’로 바꿔 다시 적용합니다. 건수가 같거나 늘어나야 합니다.</li>
          <li>그룹을 하나 더 만들고 ‘그룹 조합’을 바꿔 적용합니다. 결과 위의 묶음과 연결하는 말이 고른 조합과 같은지 봅니다.</li>
          <li>값을 비운 채 적용합니다. 결과는 그대로이고 해당 입력에 이유가 표시되는지 봅니다.</li>
          <li>적용한 조건을 저장하고 새로고침합니다. 저장한 조건과 검색하던 조건이 남아 있어야 합니다.</li>
          <li>사용자를 바꿉니다. 앞 사용자가 저장한 조건이 보이지 않아야 합니다.</li>
          <li>저장한 조건을 불러와 고쳐 적용한 뒤 ‘다음 저장 실패’를 고르고 ‘변경 저장’을 누릅니다. 실패해도 고친 조건이 남고, 다시 누르면 저장되어야 합니다.</li>
          <li>‘처음 데이터로 되돌리기’를 눌러 이 브라우저에 저장한 조건까지 지워지는지 확인합니다.</li>
          <li>너비를 320px로 좁히고 키보드만으로 조건을 더하고 뺍니다. 조건을 뺀 뒤에도 포커스가 이어져야 합니다.</li>
        </ol>
      </Section>
    </>
  );
}
