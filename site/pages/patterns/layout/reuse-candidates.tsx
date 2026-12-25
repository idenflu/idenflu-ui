import * as React from 'react';
import { Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '@idenflu/idf-ui-react';
import { Section } from '../../../components/Section';

const candidates = [
  ['패턴', 'PageHeader', '프로젝트 구현 예시', '제목·설명·보조 제목·주요 작업 슬롯', '프로젝트·멤버·역할 등 목록과 상세의 제목 영역'],
  ['공개', 'FilterBar', 'ProjectsPage / MembersPage', '검색 필드·조회·초기화·추가 작업의 배치, 적용 조건 요약과 개별·전체 해제', '조건 값·조회 시점·초기값·로딩·권한은 호출 화면에서 관리. 프로젝트는 조회한 조건을, 멤버는 입력 즉시 반영한 조건을 표시'],
  ['1차', 'MasterDetail', 'MasterDetailPage / RoleManagementPage', '목록·상세 슬롯, 남은 높이 채움과 각 영역 스크롤', '항목 데이터·선택·미저장 변경 정책은 호출 화면에서 관리'],
  ['2차', 'WorkspaceShell', 'SidebarLayoutSample / SidebarNavigation', '사이드바·탑바·콘텐츠 슬롯과 모바일 탐색 전환', '메뉴 정의·인증·브라우저 라우팅과 분리'],
  ['공개', 'Tabs', '업무 레이아웃의 열린 업무 화면', '전체 탭 목록·현재 탭 표시·onCloseMany 일괄 닫기', '고정 탭(closable 생략)·탭 저장·URL·닫기 전 확인은 호출 앱이 관리'],
  ['공개', 'CommandPalette', '빠른 검색 Dialog', '검색 입력·그룹별 결과·선택·빈 결과 표시', '메뉴·프로젝트 검색 데이터와 이동 동작은 외부에서 제공'],
  ['2차', 'NotificationList', '업무 알림 Popover', '아이콘·제목·본문·시간·읽음 표시의 행 구성', '알림 조회·읽음 저장·시간 계산과 이동은 외부에서 제공'],
  ['3차', 'SaveBar / FormActions', '역할 상세 하단 / 폼 패턴', '변경 요약·취소·저장·처리 중 상태의 배치', '검증·저장·실패·미저장 변경 상태는 호출 화면에서 관리'],
] as const;

const links: Partial<Record<(typeof candidates)[number][1], string>> = {
  PageHeader: '#/patterns/page-header',
  FilterBar: '#/components/filter-bar',
  Tabs: '#/components/tabs',
  CommandPalette: '#/components/command-palette',
};

export function LayoutReuseCandidates() {
  return <Section id="layout-reuse-candidates" title="재사용 후보" description="PageHeader는 프로젝트에서 정의하는 제목 영역 패턴이고, FilterBar·Tabs·CommandPalette는 패키지 컴포넌트로 제공합니다. 나머지는 현재 업무 샘플에서 추출을 검토할 후보입니다.">
    <TableContainer label="업무 화면 재사용 후보">
      <Table size="sm">
        <TableHeader><TableRow><TableHeaderCell scope="col" style={{whiteSpace:'nowrap'}}>우선</TableHeaderCell><TableHeaderCell scope="col">후보</TableHeaderCell><TableHeaderCell scope="col">현재 구현</TableHeaderCell><TableHeaderCell scope="col">추출 범위</TableHeaderCell><TableHeaderCell scope="col">적용·분리 기준</TableHeaderCell></TableRow></TableHeader>
        <TableBody>{candidates.map(([priority, name, current, scope, boundary]) => <TableRow key={name}><TableCell>{priority}</TableCell><TableHeaderCell scope="row">{links[name] ? <a href={links[name]}>{name}</a> : name}</TableHeaderCell><TableCell>{current}</TableCell><TableCell>{scope}</TableCell><TableCell>{boundary}</TableCell></TableRow>)}</TableBody>
      </Table>
    </TableContainer>
    <p className="component-helper">FilterBar는 프로젝트와 멤버 검색에 적용했습니다. 남은 1차 추출 후보는 MasterDetail입니다. 권한 편집·프로젝트 상태 전환·초대 같은 업무 규칙은 화면별로 유지합니다.</p>
  </Section>;
}
