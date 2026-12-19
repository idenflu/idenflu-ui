# 프로젝트 지침

GitHub 이슈를 검토·등록·수정·종료할 때는
[GitHub 이슈 관리 기준](docs/development/issue-management.md)을 따릅니다.
새 이슈는 Labels·Type·Priority·Effort를 지정하고 실제 저장값과 초기 상태를 확인합니다.

Git 커밋을 만들거나 커밋 메시지를 작성할 때는
[Git 커밋 메시지 규칙](docs/development/commit-messages.md)을 따릅니다.

`base.css`, `fields.css`, `reset.css`, `theme.css`, `tokens.css`는 0.18.0에서 제거했습니다. 다시 만들거나 이전 셀렉터·수치를 되살리지 않고, 대체 참조는 [제거한 스타일](docs/development/deprecated-styles.md)을 따릅니다.

React 컴포넌트의 클래스나 CSS를 설계하거나 변경할 때는 [컴포넌트 클래스와 CSS](docs/development/component-styles.md)를 참조합니다.

`site/`에서 컴포넌트 문서, 예제 또는 API 표를 추가하거나 수정할 때는 [문서 사이트 컴포넌트 문서 작성 기준](docs/development/component-documentation.md)을 참조합니다.
