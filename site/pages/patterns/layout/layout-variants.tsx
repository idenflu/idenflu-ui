import * as React from 'react';
import { Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '@idenflu/idf-ui-react';
import { Section } from '../../../components/Section';
import { ButtonLink } from '../../../components/ButtonLink';

export function LayoutComparison() {
  return <Section id="layout-comparison" numbered={false} title="레이아웃 선택 기준" description="다섯 샘플은 같은 프로젝트 목록과 데이터를 씁니다. 메뉴의 수, 자주 오가는 범위와 표에 필요한 폭을 기준으로 고르세요.">
    <TableContainer label="레이아웃 유형별 선택 기준"><Table>
      <TableHeader><TableRow><TableHeaderCell scope="col">유형</TableHeaderCell><TableHeaderCell scope="col">선택 기준</TableHeaderCell><TableHeaderCell scope="col">1440px 화면의 본문 폭</TableHeaderCell><TableHeaderCell scope="col">작업 탭</TableHeaderCell></TableRow></TableHeader>
      <TableBody>{[
        ['사이드바형', '계층형 메뉴가 많고 여러 작업을 번갈아 처리할 때', '1176px', '항상 표시'],
        ['상단 메뉴형', '메뉴가 적고 표의 열이 많아 본문을 넓게 써야 할 때', '1440px', '처음에는 끔'],
        ['상단·좌측 혼합형', '같은 업무의 여러 화면을 자주 오가며 현재 위치를 확인할 때', '1224px', '처음에는 끔'],
        ['아이콘 레일형', '자주 쓰는 메뉴를 계속 보면서 작업 공간을 확보할 때', '1364px', '처음에는 끔'],
        ['전체 메뉴형', '사내 포털처럼 여러 업무 중 원하는 화면을 한 번에 찾을 때', '1440px', '처음에는 끔'],
      ].map(([type, ...cells]) => <TableRow key={type}><TableHeaderCell scope="row">{type}</TableHeaderCell>{cells.map((cell, index) => <TableCell key={index}>{cell}</TableCell>)}</TableRow>)}</TableBody>
    </Table></TableContainer>
  </Section>;
}

const variants = [
  {layout:'top-menu', title:'상단 메뉴형', description:'상단에서 대분류를 누르면 하위 메뉴가 바로 아래에 펼쳐집니다. 메뉴를 닫으면 화면 전체 폭을 본문에 씁니다.'},
  {layout:'top-side', title:'상단·좌측 혼합형', description:'상단에서 업무를 고르면 그 업무의 첫 화면이 열리고, 왼쪽에는 해당 업무의 하위 메뉴만 남습니다.'},
  {layout:'icon-rail', title:'아이콘 레일형', description:'왼쪽의 아이콘과 짧은 이름을 누르면 하위 메뉴가 본문 위로 열립니다. 메뉴를 열어도 본문 폭은 그대로입니다.'},
  {layout:'full-menu', title:'전체 메뉴형', description:'상단의 ‘전체 메뉴’를 누르면 모든 업무의 메뉴가 한 번에 펼쳐집니다. 현재 위치는 상단 경로에서 확인합니다.'},
] as const;

const lines = (count: number, active = -1) => Array.from({length:count}, (_, index) => <i key={index} className={index === active ? 'is-active' : undefined} />);

/** Shows where each menu sits when it is open. */
function VariantDiagram({layout}: {layout:(typeof variants)[number]['layout']}) {
  return <div className="layout-variant-diagram" data-layout={layout} aria-hidden="true">
    <div className="layout-variant-bar">{lines(layout === 'top-menu' || layout === 'top-side' ? 6 : 2, layout === 'icon-rail' ? -1 : layout === 'full-menu' ? 1 : 2)}</div>
    {layout === 'icon-rail' && <div className="layout-variant-rail">{lines(5, 1)}</div>}
    {layout === 'top-side' && <div className="layout-variant-menu">{lines(5, 0)}</div>}
    <div className="layout-variant-page">{lines(6)}</div>
    {layout !== 'top-side' && <div className="layout-variant-menu">{lines(layout === 'full-menu' ? 15 : 5, layout === 'full-menu' ? 1 : 0)}</div>}
  </div>;
}

export function LayoutVariants() {
  return <Section id="layout-without-tabs" numbered={false} title="작업 탭 없이 이동하는 4종" description="메뉴를 선택하면 현재 본문이 바뀝니다. 상단의 ‘작업 탭’ 스위치로 같은 배치에서 탭 이동과 비교하세요. 900px 이하에서는 메뉴 버튼으로 여는 Drawer 안에 스위치가 있습니다.">
    <div className="layout-variant-grid">{variants.map(({layout, title, description}, index) => <article key={layout} className="layout-variant">
      <VariantDiagram layout={layout} />
      <h3><span>{String(index + 1).padStart(2, '0')}</span>{title}</h3>
      <p>{description}</p>
      <ButtonLink variant="outline" href={`?layout=${layout}`} target="_blank" rel="noopener noreferrer" aria-label={`샘플 화면 열기, ${title} 레이아웃 (새 탭)`}>샘플 화면 열기 <span aria-hidden="true">↗</span></ButtonLink>
    </article>)}</div>
    <p className="site-caption">작업 탭을 끈 화면에서는 프로젝트를 누르면 본문이 상세로 바뀝니다. ‘프로젝트 목록’ 버튼이나 브라우저 뒤로 가기로 돌아오면 상세를 연 목록의 메뉴, 검색 조건과 결과가 그대로 있습니다. ‘검토 요청’에서 ‘모바일’을 검색해 확인해보세요.</p>
    <p className="site-caption">작업 탭을 켜면 지금까지 메뉴로 연 화면이 탭으로 나타나고, 끄면 현재 화면만 남습니다. 전환해도 각 화면의 검색 조건과 입력값은 유지됩니다. 켜고 끈 상태는 유형별로 브라우저 탭의 sessionStorage에 저장됩니다.</p>
    <p className="site-caption">펼친 메뉴는 Tab이나 아래쪽 방향키로 들어가 Enter로 선택합니다. Esc를 누르면 닫히고 메뉴를 연 버튼으로 포커스가 돌아옵니다.</p>
  </Section>;
}
