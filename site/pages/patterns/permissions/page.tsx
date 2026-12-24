import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { PermissionsDemo } from "./example";

export function PermissionsPattern() {
  return (
    <>
      <Section
        id="permissions-example"
        title="역할별 작업과 접근 제한"
        description="로그인한 역할을 바꿔 같은 프로젝트에서 메뉴, 행 작업과 상세 화면이 어떻게 달라지는지 비교합니다. 외부 협력사로 공유받은 링크를 열면 내용 없이 권한 안내가 표시됩니다. 편집자로 상세를 연 뒤 편집 권한 회수를 누르고 저장하면 서버가 거절해 저장되지 않습니다."
      >
        <PermissionsDemo />
        <p className="site-caption">역할과 권한 검사는 이 화면의 모의 서버에서만 처리합니다. 실제 권한은 반드시 서버에서 요청마다 검사합니다.</p>
      </Section>
      <Section
        id="permissions-usage-guide"
        numbered={false}
        title="사용 기준"
        description="같은 화면을 역할에 따라 다르게 보여주고, 접근할 수 없는 요청을 안내할 때 사용합니다."
      >
        <ul>
          <li>화면의 권한 처리는 안내일 뿐입니다. 서버가 조회·저장 요청마다 권한을 검사하고, 화면은 서버의 응답을 최종 결과로 따릅니다. 숨긴 메뉴나 버튼만으로 데이터를 보호하지 않습니다.</li>
          <li>역할상 언제나 쓸 수 없는 메뉴와 작업은 숨깁니다. 조회 전용 역할에는 수정 버튼을 보이지 않고, 상세 입력을 읽기 전용으로 두며 이유를 입력에 연결해 키보드로 이동해도 들을 수 있게 합니다.</li>
          <li>검토 중처럼 잠시 쓸 수 없는 작업은 비활성으로 남기고 이유와 다시 쓸 수 있는 시점을 같은 위치에 적습니다.</li>
          <li>직접 링크로 들어온 화면도 같은 기준으로 검사합니다. 권한이 없으면 항목 이름을 포함한 어떤 내용도 표시하지 않고 허용된 화면으로 이동할 방법을 제공합니다. 항목의 존재 여부도 숨겨야 한다면 서버가 찾을 수 없음과 같은 응답을 보냅니다.</li>
          <li>작업 중 권한이 사라져 서버가 거절하면 성공으로 표시하지 않습니다. 저장된 값을 다시 보여주고 권한을 새로 읽어 화면을 조회 전용으로 바꿉니다. 역할이 바뀌면 화면 상태를 새로 만들어 이전 역할의 데이터, 입력과 진행 중인 요청을 남기지 않습니다.</li>
        </ul>
        <h3>관련 패턴</h3>
        <ul>
          <li><a href={documentHref("patterns/layout")}>앱 레이아웃</a> · 역할 관리 화면을 포함한 전체 업무 샘플입니다. 관리자가 역할에 권한을 연결하는 화면을 확인합니다.</li>
          <li><a href={documentHref("patterns/form/basic", "form-states")}>읽기 전용과 비활성</a> · 수정할 수 없는 값과 사용할 수 없는 입력의 차이를 폼 단위로 설명합니다.</li>
          <li><a href={documentHref("patterns/project-detail")}>상세 조회와 수정</a> · 권한이 있는 사용자가 항목을 고치고 목록으로 돌아가는 흐름입니다.</li>
          <li><a href={documentHref("components/empty-state")}>EmptyState</a> · 내용이 없는 화면에서 상황과 다음 행동을 알리는 기준입니다. 권한 안내 화면의 문구를 정할 때 함께 참고합니다.</li>
        </ul>
      </Section>
    </>
  );
}
