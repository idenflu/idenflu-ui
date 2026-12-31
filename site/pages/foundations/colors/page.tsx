import * as React from 'react';
import { Grid, Alert, AlertDescription, AlertTitle, Chip, Button, TextField } from '@idenflu/idf-ui-react';
import { Section } from '../../../components/Section';
import { BrandThemes } from './brand-themes';
import { ColorsFoundationSections, ColorsWhen } from './foundation-sections';

const baseColors = [['Primary','--ids-primary'], ['Text Primary','--ids-text'], ['Text Secondary','--ids-text-secondary'], ['Surface','--ids-surface'], ['Border','--ids-border'], ['Control Primary','--ids-primary-control'], ['Canvas','--ids-canvas'], ['Surface Raised','--ids-surface-raised'], ['Control Border','--ids-control-border']];
const semanticColors = [['Danger','--ids-danger'], ['Success','--ids-success'], ['Warning','--ids-warning'], ['Info','--ids-info']];
const meanings:Record<string,string> = {'--ids-danger':'삭제 · 오류 · 위험', '--ids-success':'완료 · 성공 · 확인', '--ids-warning':'주의 · 검토 · 보류', '--ids-info':'안내 · 정보 · 진행'};
// Mixed colors such as the dark --ids-primary-lightest compute to color(srgb …), so the code shows the painted color as hex.
const hexColor = (color:string) => {
  const srgb = color.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)/);
  const channels = srgb ? srgb.slice(1, 4).map(value => Number(value) * 255) : (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  return channels.length === 3 ? `#${channels.map(value => Math.round(value).toString(16).padStart(2, '0')).join('').toUpperCase()}` : '';
};
const colorValue = (token:string) => token === '--ids-primary-control' ? 'var(--ids-primary-control, var(--site-primary-fill))' : `var(${token})`;
export function ColorDemos() {
  const [message, setMessage] = React.useState('');
  const readColors = () => {
    const root = document.documentElement;
    const probe = document.createElement('span');
    probe.hidden = true;
    probe.style.forcedColorAdjust = 'none';
    document.body.append(probe);
    const values = Object.fromEntries([...baseColors, ...semanticColors].map(([, token]) => {
      probe.style.color = colorValue(token);
      return [token, hexColor(getComputedStyle(probe).color)];
    }));
    probe.remove();
    return {theme:root.dataset.theme === 'dark' ? 'Dark' : 'Light', values};
  };
  const [colors, setColors] = React.useState(readColors);
  React.useEffect(() => {
    const observer = new MutationObserver(() => setColors(readColors()));
    observer.observe(document.documentElement, {attributes:true, attributeFilter:['data-theme','style']});
    setColors(readColors());
    return () => observer.disconnect();
  }, []);
  const swatches = (items:string[][]) => <div className="site-swatches">{items.map(([label, token]) => <div key={token} data-color-token={token}><span className="site-swatch" style={{background:colorValue(token)}} aria-hidden="true" /><strong>{label}</strong><code className="token-value">{colors.values[token]}</code><small>{token}</small>{meanings[token] && <p className="site-caption">{meanings[token]}</p>}</div>)}</div>;
  return <>
    <ColorsWhen />
    <Section title="기본 색상"><p className="component-helper">현재 테마: {colors.theme} · 기본색은 중립 회색, 주요 동작·선택·일반 포커스는 블루를 사용합니다.</p>{swatches(baseColors)}<p className="site-caption">Canvas는 화면 바탕, Surface Raised는 카드와 패널의 배경입니다. 라이트는 흰색을 공통으로 사용하고 다크는 명도 차이로 영역을 구분합니다. Surface는 다크에서 Canvas와 Surface Raised의 중간 명도라서 카드 안의 회색 영역도 구분됩니다. Border는 영역을 나누는 약한 구조선, Control Border는 버튼 외곽선처럼 컨트롤을 식별하는 더 선명한 경계입니다. 입력창 테두리는 바깥 배경과 3:1 이상 대비되도록 따로 정하며 hover에서 한 단계 선명해집니다. 일반 상태의 포커스는 블루로, 오류 상태의 경계와 포커스는 위험색으로 표시됩니다. 다크에서는 포커스가 어두운 입력 배경에 묻히지 않도록 라이트보다 밝은 블루를 사용합니다.</p></Section>
    <Section title="의미 색상" description="색만으로 상태를 구분하지 않습니다. 적록 색각 이상에서는 완료와 오류의 색이 비슷하게 보이므로 아이콘이나 상태명을 함께 표시합니다.">{swatches(semanticColors)}<p className="site-caption">기본 안내색은 두 테마에서 주요 동작의 파랑과 같으며 브랜드만 바꿔도 유지됩니다. 라이트의 완료·주의·오류는 진행률과 게이지, 안내 아이콘에 밝은 표시색을 쓰고 연한 배경 위 글자는 더 진하게 표시합니다. Alert와 Toast는 상태 아이콘과 제목을, Chip은 상태명을 함께 표시합니다. Badge의 점(dot)·개수나 Progress의 color처럼 색만 바뀌는 표시는 같은 줄에 상태명이나 값을 둡니다. 상태명이 이미 보이는 곳에 같은 뜻의 아이콘을 덧붙일 필요는 없습니다.</p></Section>
    <Section title="색상 사용 예시" description="역할에 맞는 색상 토큰을 사용하면 라이트·다크 테마에 함께 적용됩니다.">
      <Grid container columns={{xs:1,sm:2}} rowGap={24} columnGap={32} alignItems="start" className="site-field-grid">
        <div className="site-example"><h3 className="site-example-title">주요 동작과 링크</h3><p className="site-caption">다크 테마에서는 링크보다 진한 파랑으로 기본 버튼을 채우고 글자는 흰색으로 표시합니다. 버튼 배경만 바꾸려면 --ids-primary-control을 지정합니다.</p><div className="site-row"><Button onClick={() => setMessage('변경사항을 저장했습니다.')}>저장하기</Button><a className="site-color-link" href="#/components/buttons">버튼 자세히 보기</a></div></div>
        <div className="site-example"><h3 className="site-example-title">배경과 텍스트</h3><p className="site-caption">밝기가 다른 중립 배경으로 위계를 표현합니다. 카드 외곽선은 약하게, 입력창 경계는 더 선명하게 표시합니다. 회색 영역의 입력창은 --ids-field-border를 Neutral 500으로 지정해 3:1을 유지합니다.</p><div className="site-color-surface"><strong>프로젝트 설정</strong><p>팀과 함께 사용할 기본 정보를 관리합니다.</p><div style={{marginTop:'var(--ids-space-04)'}}><TextField label="프로젝트 이름" defaultValue="Idenflu UI" /></div></div></div>
        <div className="site-example"><h3 className="site-example-title">상태 표시</h3><p className="site-caption">색상과 문구를 함께 사용해 상태를 구분합니다.</p><div className="site-row"><Chip color="info">진행 중</Chip><Chip color="success">완료</Chip><Chip color="warning">검토 필요</Chip><Chip color="danger">오류</Chip></div></div>
        <div className="site-example"><h3 className="site-example-title">안내 메시지</h3><p className="site-caption">의미 색상과 배경을 함께 사용해 정보를 전달합니다.</p><Alert severity="success"><AlertTitle>저장 완료</AlertTitle><AlertDescription>변경사항이 적용되었습니다.</AlertDescription></Alert></div>
      </Grid>
      <p className="component-helper" role="status">{message}</p>
    </Section>
    <BrandThemes />
    <ColorsFoundationSections />
  </>;
}

export const usage = `import type { CSSProperties } from 'react';
import { Alert, AlertDescription, AlertTitle, Chip, Button, TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

// Fields on the gray --ids-surface keep 3:1 with the documented override.
const grayArea = { background: 'var(--ids-surface)', color: 'var(--ids-text)', border: '1px solid var(--ids-border)', borderRadius: 'var(--ids-control-radius)', '--ids-field-border': 'var(--ids-color-neutral-500)' } as CSSProperties;

export function ColorExample() {
  return <>
    <Button>저장하기</Button>
    <Chip color="success">완료</Chip>
    <Chip color="warning">검토 필요</Chip>
    <Alert severity="success"><AlertTitle>저장 완료</AlertTitle><AlertDescription>변경사항이 적용되었습니다.</AlertDescription></Alert>
    <div style={grayArea}>
      <h3>프로젝트 설정</h3>
      <TextField label="프로젝트 이름" defaultValue="Idenflu UI" />
    </div>
  </>;
}`;
