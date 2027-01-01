import * as React from 'react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import { TaskGrids } from './slots.example';

export function DataGridSlotsDemo() {
  return <Section id="data-grid-slots" numbered={false} title="툴바·빈 화면·페이지 이동 바꾸기"
    description="교체할 영역을 고르고 두 작업 목록을 비교하세요. ‘보류’를 검색하면 결과 없음 안내가 보입니다. 조건을 초기화하거나, 모든 행을 선택해 완료한 뒤 예제 작업을 복원해 보세요.">
    <ExampleFrame language="tsx" maxHeight={360} label="작업 목록 영역 교체 코드" code={sources['data-grid/slots']}>
      <DeferredExample height={800}>
        <TaskGrids />
      </DeferredExample>
    </ExampleFrame>
    <p className="site-caption">두 목록은 각각 동작합니다. 두 줄 툴바에서도 검색과 내보내기는 기본 도구를 사용합니다. 페이지 이동만 바꾸면 건수와 페이지 크기 선택은 그대로 남습니다.</p>
  </Section>;
}
