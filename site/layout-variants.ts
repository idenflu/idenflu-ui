/** Values of the `layout` query that open a workspace sample. */
export type WorkspaceLayout = 'sidebar' | 'top-menu' | 'top-side' | 'icon-rail' | 'full-menu';

export const workspaceLayouts: readonly {value:WorkspaceLayout; title:string; description:string}[] = [
  {value:'sidebar', title:'사이드바형 업무 화면', description:'트리 메뉴와 작업 탭이 있는 관리자 화면 샘플'},
  {value:'top-menu', title:'상단 메뉴형', description:'상단 대분류 아래로 하위 메뉴를 펼치는 샘플'},
  {value:'top-side', title:'상단·좌측 혼합형', description:'상단에서 고른 업무의 하위 메뉴를 왼쪽에 두는 샘플'},
  {value:'icon-rail', title:'아이콘 레일형', description:'왼쪽 아이콘 옆으로 하위 메뉴를 여는 샘플'},
  {value:'full-menu', title:'전체 메뉴형', description:'모든 업무 메뉴를 한 번에 펼치는 샘플'},
];

export const isWorkspaceLayout = (value:string | null): value is WorkspaceLayout => workspaceLayouts.some(layout => layout.value === value);
