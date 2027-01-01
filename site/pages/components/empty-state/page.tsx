import * as React from "react";
import { Box, Button, ButtonLink, EmptyState, Grid } from "@idenflu/idf-ui-react";
import { FolderIcon, SearchIcon, LockIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { SearchAnnouncementDemo, searchCode } from "./search-demo";
import { EmptyTableDemo, tableCode } from "./table-demo";

const frame = { border: "1px solid var(--ids-border)", borderRadius: "var(--ids-control-radius)", display: "grid" };

export function EmptyStatePage() {
  const [message, setMessage] = React.useState("");
  return (
    <>
      <Section
        id="empty-state-situations"
        numbered={false}
        title="상황에 맞는 안내"
        description="비어 있는 이유를 제목에, 다음에 할 일을 설명과 버튼에 적습니다. 제목만 필수이며 아이콘, 설명, 버튼은 필요한 것만 사용합니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="상황에 맞는 안내 코드" code={situationCode}>
          <Grid container columns={{ xs: 1, md: 3 }} gap={16}>
            <Box style={frame}>
              <EmptyState
                icon={<FolderIcon />}
                title="등록된 프로젝트가 없습니다"
                description="첫 프로젝트를 등록하면 이곳에 표시됩니다."
                actions={<ButtonLink href="#/patterns/form/project">프로젝트 등록</ButtonLink>}
              />
            </Box>
            <Box style={frame}>
              <EmptyState
                icon={<SearchIcon />}
                title="조건에 맞는 프로젝트가 없습니다"
                description="검색어를 줄이거나 필터를 초기화해 보세요."
                actions={<Button variant="outline" onClick={() => setMessage("필터 초기화를 선택했습니다.")}>필터 초기화</Button>}
              />
            </Box>
            <Box style={frame}>
              <EmptyState
                icon={<LockIcon />}
                title="프로젝트를 볼 권한이 없습니다"
                description="프로젝트 관리자에게 조회 권한을 요청하세요."
                actions={<Button variant="outline" color="secondary" onClick={() => setMessage("권한 요청을 선택했습니다.")}>권한 요청</Button>}
              />
            </Box>
          </Grid>
          <p role="status" className="component-helper">{message}</p>
        </ExampleFrame>
      </Section>
      <Section
        id="empty-state-usage"
        numbered={false}
        title="사용 기준"
        description="목록이나 화면이 비어 있는 이유와 다음에 할 일을 알려줄 때 사용합니다."
      >
        <ul>
          <li>데이터 없음, 검색 결과 없음, 권한 없음을 구분해 적습니다. 원인을 모르거나 요청이 실패했다면 빈 상태로 표시하지 않고 오류와 재시도를 안내합니다.</li>
          <li>버튼은 한두 개만 두고 가장 먼저 할 일을 기본 버튼으로 표시합니다. 사용자가 할 수 없는 동작은 설명으로 안내합니다.</li>
          <li>조회, 재시도와 로딩 상태까지 함께 관리하려면 <a href="#/patterns/data-states">데이터 상태</a>의 DataState를 사용합니다.</li>
          <li>목록 안의 짧은 안내 한 줄이면 EmptyState 대신 문장만 표시합니다.</li>
          <li>영역에 테두리가 필요하면 Card나 표처럼 감싸는 요소에서 지정합니다. EmptyState는 배경과 테두리를 그리지 않습니다.</li>
        </ul>
      </Section>
      <Section
        id="empty-state-sizes"
        numbered={false}
        title="크기"
        description="sm은 표와 좁은 패널, md는 카드와 목록, lg는 페이지 전체가 비었을 때 사용합니다. titleAs로 문서 구조에 맞는 제목 태그를 지정합니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="크기 코드" code={sizeCode}>
          <Box display="grid" gap={16}>
            {(["sm", "md", "lg"] as const).map((size) => (
              <Box key={size} style={frame}>
                <EmptyState
                  size={size}
                  titleAs={size === "sm" ? "p" : "h3"}
                  icon={<FolderIcon />}
                  title={`${size} · 등록된 문서가 없습니다`}
                  description="문서를 등록하면 이곳에 표시됩니다."
                  actions={<Button size={size}>문서 등록</Button>}
                />
              </Box>
            ))}
          </Box>
        </ExampleFrame>
      </Section>
      <Section
        id="empty-state-announce"
        numbered={false}
        title="검색 결과 알리기"
        description="EmptyState는 바뀐 결과를 스스로 알리지 않습니다. 검색 필드 옆에 항상 표시되는 role=&quot;status&quot; 문구를 두고 결과 수를 갱신하면 스크린리더가 포커스를 옮기지 않고 읽습니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="검색 결과 알리기 코드" code={searchCode}>
          <SearchAnnouncementDemo />
        </ExampleFrame>
      </Section>
      <Section
        id="empty-state-table"
        numbered={false}
        title="표와 DataGrid"
        description="열이 적은 Table은 행 하나에 sm을 넣습니다. DataGrid나 가로로 스크롤되는 표는 행이 없을 때 표 대신 EmptyState를 표시합니다. DataGrid에서 검색 결과가 없을 때의 안내와 조건 초기화는 그리드가 제공합니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="표와 DataGrid 코드" code={tableCode}>
          <EmptyTableDemo />
        </ExampleFrame>
      </Section>
      <APIReference />
    </>
  );
}

const situationCode = `import { Button, ButtonLink, EmptyState } from '@idenflu/idf-ui-react';
import { FolderIcon, SearchIcon, LockIcon } from '@idenflu/idf-ui-react/icons';

// 데이터 없음. 다른 화면으로 이동하는 동작은 링크로 만듭니다.
<EmptyState
  icon={<FolderIcon />}
  title="등록된 프로젝트가 없습니다"
  description="첫 프로젝트를 등록하면 이곳에 표시됩니다."
  actions={<ButtonLink href="/projects/new">프로젝트 등록</ButtonLink>}
/>

// 검색 결과 없음
<EmptyState
  icon={<SearchIcon />}
  title="조건에 맞는 프로젝트가 없습니다"
  description="검색어를 줄이거나 필터를 초기화해 보세요."
  actions={<Button variant="outline" onClick={resetFilters}>필터 초기화</Button>}
/>

// 권한 없음
<EmptyState
  icon={<LockIcon />}
  title="프로젝트를 볼 권한이 없습니다"
  description="프로젝트 관리자에게 조회 권한을 요청하세요."
  actions={<Button variant="outline" color="secondary" onClick={requestAccess}>권한 요청</Button>}
/>`;

const sizeCode = `import { Button, EmptyState } from '@idenflu/idf-ui-react';
import { FolderIcon } from '@idenflu/idf-ui-react/icons';

// 표와 좁은 패널
<EmptyState size="sm" titleAs="p" icon={<FolderIcon />} title="등록된 문서가 없습니다"
            description="문서를 등록하면 이곳에 표시됩니다."
            actions={<Button size="sm">문서 등록</Button>} />

// 카드와 목록
<EmptyState icon={<FolderIcon />} title="등록된 문서가 없습니다"
            description="문서를 등록하면 이곳에 표시됩니다."
            actions={<Button>문서 등록</Button>} />

// 페이지 전체. 페이지 제목 바로 아래 단계로 지정합니다.
<EmptyState size="lg" titleAs="h2" icon={<FolderIcon />} title="등록된 문서가 없습니다"
            description="문서를 등록하면 이곳에 표시됩니다."
            actions={<Button size="lg">문서 등록</Button>} />`;
