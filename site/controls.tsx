import * as React from 'react';
import { createPortal } from 'react-dom';
import { Button, Drawer, IconButton, Segmented, Select, Slider, TextField, type CodeBlockHighlight } from '@idenflu/idf-ui-react';
import { SettingsIcon, XIcon, MoonIcon, SunIcon } from '@idenflu/idf-ui-react/icons';
import type { ScreenDensity } from '@idenflu/idf-ui-react/theme';
import { CodeHighlightSelect } from './components/CodeHighlightSelect';
import { MotionControl } from './motion-control';
import type { Motion } from './motion';
import { SurfaceControl } from './surface-control';
import type { SurfaceSettings } from './surface';
import { DensityField } from './density-control';
import { ComponentContrastTable, useComponentContrast } from './pages/foundations/states/component-contrast';
import { formatRatio, reviewComponentContrast } from './pages/foundations/states/contrast';

type PreferenceKey = 'fontSize' | 'lineHeight' | 'spacing' | 'controlHeight' | 'radius';
type PreferenceFont = 'pretendard' | 'wanted-sans';
type Theme = 'light' | 'dark';
type ColorToken = '--ids-primary' | '--ids-text' | '--ids-text-secondary' | '--ids-surface' | '--ids-border' | '--ids-primary-control' | '--ids-canvas' | '--ids-danger' | '--ids-success' | '--ids-warning' | '--ids-info';
export type PreferenceValues = Record<PreferenceKey, number> & SurfaceSettings & { motion?:Motion; fontFamily:PreferenceFont; codeHighlight:CodeBlockHighlight; colors?: Partial<Record<Theme, Partial<Record<ColorToken, string>>>> };
type PreferenceUpdate = Partial<Omit<PreferenceValues, 'colors'>> & { colors?: Partial<Record<Theme, Partial<Record<ColorToken, string | null>>>> };
const baseColors: [ColorToken, string][] = [['--ids-primary','Primary'],['--ids-text','Text Primary'],['--ids-text-secondary','Text Secondary'],['--ids-surface','Surface'],['--ids-border','Border'],['--ids-primary-control','Control Primary'],['--ids-canvas','Canvas']];
const semanticColors: [ColorToken, string][] = [['--ids-danger','Danger'],['--ids-success','Success'],['--ids-warning','Warning'],['--ids-info','Info']];
const validColor = (value:string) => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
function selectTheme(theme:Theme) {
  window.IdenfluTheme.set(theme);
}
// Mixed colors such as the dark --ids-primary-lightest keep their color-mix() text as the custom property value,
// so the panel reads the painted color as #rrggbb. An undeclared token stays empty.
function paintedColors(styles:CSSStyleDeclaration, tokens:readonly string[]) {
  const probe = document.createElement('span');
  probe.hidden = true;
  // Forced colors would replace the painted color with a system color.
  probe.style.forcedColorAdjust = 'none';
  document.body.append(probe);
  const colors = Object.fromEntries(tokens.map(token => {
    if (!styles.getPropertyValue(token).trim()) return [token, ''];
    probe.style.color = `var(${token})`;
    const color = getComputedStyle(probe).color;
    const srgb = color.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)/);
    const channels = srgb ? srgb.slice(1, 4).map(value => Number(value) * 255) : (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    return [token, channels.length === 3 ? `#${channels.map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}` : ''];
  }));
  probe.remove();
  return colors;
}
function usePalette() {
  const read = () => {
    const root = document.documentElement, styles = getComputedStyle(root);
    const theme = root.dataset.theme === 'dark' ? 'dark' as const : 'light' as const;
    const checks = [
      ['본문 / 배경','--ids-text','--ids-canvas'], ['본문 / 표면','--ids-text','--ids-surface'],
      ['보조 글자 / 배경','--ids-text-secondary','--ids-canvas'], ['보조 글자 / 표면','--ids-text-secondary','--ids-surface'],
      ['링크 / 배경','--ids-primary','--ids-canvas'], ['Danger / 배경','--ids-danger-tint-text','--ids-canvas'],
      ['Success / 배경','--ids-success','--ids-canvas'], ['Warning / 배경','--ids-warning','--ids-canvas'], ['Info / 배경','--ids-info','--ids-canvas'],
    ];
    const painted = paintedColors(styles, [...new Set([...checks.flatMap(([, foreground, background]) => [foreground, background]), ...baseColors.map(([token]) => token), ...semanticColors.map(([token]) => token), '--site-primary-fill', '--ids-text-danger', '--ids-border-field', '--ids-border-field-hover'])]);
    painted['--ids-danger-tint-text'] ||= painted['--ids-text-danger'];
    // Each warning keeps its painted pair, so the component state report can leave the same pair to it.
    const warnings = checks.flatMap(([label,foreground,background]) => {
      const ratio = window.IdenfluPreferences.contrastRatio(painted[foreground],painted[background]);
      return ratio !== null && ratio < 4.5 ? [{label,ratio,foreground:painted[foreground],background:painted[background],criterion:4.5}] : [];
    });
    // Fields fill with the Canvas, so their resting and hover boundaries keep 3:1 (before rounding) against it.
    // The color engine moves them along the Neutral steps by the same rule, so this reports only what it could not reach.
    const boundaryWarnings = ([['입력 테두리 / 배경','--ids-border-field'],['입력 테두리 호버 / 배경','--ids-border-field-hover']] as const).flatMap(([label,token]) => {
      const ratio = window.IdenfluPreferences.contrastRatio(painted[token],painted['--ids-canvas']);
      return ratio !== null && ratio < 3 ? [{label,ratio,foreground:painted[token],background:painted['--ids-canvas'],criterion:3}] : [];
    });
    const value = (token:ColorToken) => painted[token];
    // Read the actual fill, which differs from the accent in the default dark theme.
    const current = (token:ColorToken) => token === '--ids-primary-control' && !validColor(value(token)) ? painted['--site-primary-fill'] : value(token);
    return {warnings, boundaryWarnings, forcedColors:window.matchMedia('(forced-colors: active)').matches, theme, colors:Object.fromEntries([...baseColors,...semanticColors].map(([token]) => [token,current(token)])) as Record<ColorToken,string>};
  };
  const [palette,setPalette] = React.useState(read);
  React.useEffect(() => {
    const update = () => setPalette(read());
    const observer = new MutationObserver(update);
    const forcedColors = window.matchMedia('(forced-colors: active)');
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','style']});
    forcedColors.addEventListener('change', update);
    return () => { observer.disconnect(); forcedColors.removeEventListener('change', update); };
  },[]);
  return palette;
}
function ColorField({token,label,value,custom,onChange,onReset}:{token:ColorToken;label:string;value:string;custom:boolean;onChange:(value:string)=>void;onReset:()=>void}) {
  const [draft,setDraft] = React.useState(value);
  React.useEffect(() => setDraft(value),[value]);
  const id = `react-pref-color-${token.slice('--ids-'.length)}`;
  return <div className="site-preferences-color-field">
    <label htmlFor={id}>{label}<small>{token}</small></label>
    <div className="site-preferences-color-inputs">
      <input type="color" aria-label={`${label} 색상 선택`} value={value} onChange={event => onChange(event.target.value)} />
      <TextField id={id} label={`${label} HEX`} hideLabel size="sm" type="text" value={draft} maxLength={7} spellCheck={false} autoComplete="off" aria-label={`${label} HEX`} aria-invalid={!validColor(draft)} aria-describedby="site-color-format site-color-contrast" onChange={event => setDraft(event.target.value)} onBlur={() => { if (validColor(draft)) onChange(draft); else setDraft(value); }} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (validColor(draft)) onChange(draft); } else if (event.key === 'Escape' && draft !== value) { event.preventDefault(); event.stopPropagation(); setDraft(value); } }} />
      <IconButton type="button" label={`${label} 색상 초기화`} disabled={!custom} onClick={onReset}><span aria-hidden="true">↺</span></IconButton>
    </div>
  </div>;
}
declare global { interface Window { IdenfluTheme: { get():Theme; set(theme:Theme):void }; IdenfluPreferences: { get():PreferenceValues; set(value:PreferenceUpdate):PreferenceValues; reset():PreferenceValues; density():ScreenDensity|null; setDensity(value:ScreenDensity):PreferenceValues; cssText():string; contrastRatio(foreground:string,background:string):number|null; ranges:Record<PreferenceKey, {min:number;max:number;step:number}>; fonts:readonly {value:PreferenceFont;label:string;family:string}[] } } }
export function usePreferences() {
  const [values, setValues] = React.useState(() => window.IdenfluPreferences.get());
  React.useEffect(() => {
    const update = (event: Event) => setValues((event as CustomEvent<{values:PreferenceValues}>).detail.values);
    document.addEventListener('preferenceschange', update);
    return () => document.removeEventListener('preferenceschange', update);
  }, []);
  return values;
}
export function SiteSettings({ tooltipPlacement }: { tooltipPlacement?: 'bottom' } = {}) {
  const [open, setOpen] = React.useState(false);
  const [values, setValues] = React.useState(() => window.IdenfluPreferences.get());
  const [message, setMessage] = React.useState('');
  const trigger = React.useRef<HTMLButtonElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  };
  const palette = usePalette();
  // Component states are measured only while the panel is open; the report never changes a chosen color.
  const componentContrast = useComponentContrast(open);
  const componentReview = componentContrast.report && reviewComponentContrast(componentContrast.report.results, [...palette.warnings, ...palette.boundaryWarnings]);
  React.useLayoutEffect(() => {
    if (!open) return;
    document.documentElement.setAttribute('data-site-settings-open','');
    return () => document.documentElement.removeAttribute('data-site-settings-open');
  }, [open]);
  React.useEffect(() => {
    const update = (event:Event) => {
      const detail = (event as CustomEvent<{values:PreferenceValues; saved:boolean; reason:string}>).detail;
      setValues(detail.values);
      if (detail.reason === 'set' || detail.reason === 'reset') setMessage(detail.saved ? '설정을 저장했습니다.' : '저장할 수 없어 현재 화면에만 적용됩니다.');
    };
    document.addEventListener('preferenceschange', update);
    return () => document.removeEventListener('preferenceschange', update);
  }, []);
  React.useEffect(() => {
    if (!open || !body.current) return;
    body.current.scrollTop = 0;
    body.current.querySelector<HTMLElement>('button:not(:disabled), input:not([type="hidden"]):not(:disabled)')?.focus({preventScroll:true});
  }, [open]);
  const fields: [PreferenceKey, string][] = [['fontSize','글자 크기'],['lineHeight','행간'],['spacing','여백'],['controlHeight','컨트롤 높이'],['radius','모서리']];
  return <>
    <IconButton tooltip tooltipPlacement={tooltipPlacement} ref={trigger} type="button" className="site-settings-open" label="화면 조정" aria-haspopup="dialog" aria-expanded={open} aria-controls="site-settings-dialog" onClick={() => open ? close() : setOpen(true)}><SettingsIcon /></IconButton>
    {createPortal(<Drawer id="site-settings-dialog" open={open} modal={false} onOpenChange={next => next ? setOpen(true) : close()} aria-labelledby="react-settings-title" aria-describedby="react-settings-description">
      <header className="site-preferences-header"><div><h2 id="react-settings-title">화면 조정</h2><p id="react-settings-description">변경사항은 이 브라우저에 자동 저장됩니다.</p></div><IconButton type="button" id="site-preferences-close" label="화면 조정 닫기" onClick={close}><XIcon /></IconButton></header>
      <div className="site-preferences-body" ref={body}>
        <section aria-labelledby="site-font-title">
          <h3 id="site-font-title" className="site-preferences-section-title">폰트</h3>
          <Select label="글꼴" value={values.fontFamily} options={window.IdenfluPreferences.fonts.map(({value,label}) => ({value,label}))} popupStrategy="fixed" onValueChange={value => window.IdenfluPreferences.set({fontFamily:value === 'wanted-sans' ? 'wanted-sans' : 'pretendard'})} />
          <p className="site-preferences-hint">기본 글꼴은 Pretendard입니다. 선택한 글꼴을 문서와 예제 화면에 적용합니다.</p>
          <div className="site-preferences-font-preview" role="group" aria-label="글꼴 미리보기"><p>생각을 또렷하게, 일상을 간결하게.</p><p lang="en">Design with clarity. 0123456789</p></div>
        </section>
        <section aria-labelledby="site-code-title">
          <h3 id="site-code-title" className="site-preferences-section-title">코드 블록</h3>
          <CodeHighlightSelect label="구문 강조 스타일" value={values.codeHighlight}
            onChange={codeHighlight => window.IdenfluPreferences.set({codeHighlight})} />
          <p className="site-preferences-hint">문서의 코드 예제에 적용합니다. 기본 스타일은 Default입니다.</p>
        </section>
        <section>
          <SurfaceControl settings={values} onChange={change => window.IdenfluPreferences.set(change)} />
        </section>
        <section>
          <MotionControl motion={values.motion} onChange={window.IdenfluPreferences.set} />
        </section>
        <section aria-labelledby="site-layout-title">
          <h3 id="site-layout-title" className="site-preferences-section-title">크기·간격</h3>
          <DensityField values={values} />
          {fields.map(([key, label]) => {
          const range = window.IdenfluPreferences.ranges[key];
          const min = key === 'lineHeight' ? Math.max(range.min, values.fontSize + 4) : key === 'controlHeight' ? Math.max(range.min, Math.ceil((values.fontSize + 18) / 2) * 2) : range.min;
          const unit = `${values[key]}${key === 'spacing' ? '%' : 'px'}`;
          const id = `react-pref-${key}`;
          return <div className="site-preferences-field" key={key}><div className="site-preferences-label"><label htmlFor={id}>{label}</label><output htmlFor={id}>{unit}</output></div><Slider id={id} min={min} max={range.max} step={range.step} value={values[key]} aria-valuetext={unit} onValueChange={value => window.IdenfluPreferences.set({[key]:value})} /></div>;
        })}</section>
        <section aria-labelledby="site-color-title" className="site-preferences-colors">
          <div className="site-preferences-theme-row">
            <h3 id="site-color-title" className="site-preferences-section-title">색상</h3>
            <Segmented label="색상을 조정할 테마" size="sm" value={palette.theme} options={[{value:'light',label:'라이트'},{value:'dark',label:'다크'}]} onValueChange={value => selectTheme(value === 'dark' ? 'dark' : 'light')} />
          </div>
          {palette.forcedColors ? <p className="site-preferences-hint">고대비 모드에서는 시스템 색상을 사용합니다. 색상 조정은 고대비 모드를 해제한 뒤 사용할 수 있습니다.</p> : <>
          <p id="site-color-format" className="site-preferences-hint">기본색은 중립 회색, 주요 동작과 선택은 블루를 사용합니다. 버튼 글자의 대비는 자동 보정되며, 입력창 테두리는 Canvas와 3:1 이상이 되도록 중립 회색 단계에서 보정합니다.</p>
          <div id="site-color-contrast" className="site-preferences-contrast" role="status" aria-live="polite" aria-atomic="true">
            {palette.warnings.length > 0 && <><p>일부 글자색의 대비가 권장 기준 4.5:1보다 낮습니다.</p><ul>{palette.warnings.map(({label,ratio}) => <li key={label}>{label}: {ratio.toFixed(2)}:1</li>)}</ul><p>글자색이나 배경색을 조정해주세요.</p></>}
            {palette.boundaryWarnings.length > 0 && <><p>입력 테두리의 대비가 기준 3:1보다 낮습니다.</p><ul>{palette.boundaryWarnings.map(({label,ratio}) => <li key={label}>{label}: {ratio.toFixed(2)}:1</li>)}</ul><p>Canvas 색을 조정해주세요.</p></>}
            {componentReview && componentReview.warnings.length > 0 && <><p>컴포넌트 상태의 대비가 기준보다 낮은 조합이 있습니다.</p><ul>{componentReview.warnings.map(warning => <li key={warning.labels.join()}>{warning.labels.join(', ')}: {formatRatio(warning.ratio)} (기준 {warning.criterion}:1)</li>)}</ul><p>컴포넌트 상태별 대비에서 전경과 배경 색을 확인해주세요.</p></>}
          </div>
          </>}
          {componentContrast.report && componentReview && <ComponentContrastTable report={{...componentContrast.report, results:componentReview.results}} />}
          {!palette.forcedColors && <>
          {[["기본 색상",baseColors],["의미 색상",semanticColors]].map(([title,items]) => <fieldset className="site-preferences-color-group" key={title as string}><legend>{title as string}</legend>{(items as typeof baseColors).map(([token,label]) => <ColorField key={`${palette.theme}-${token}`} token={token} label={label} value={palette.colors[token]} custom={Boolean(values.colors?.[palette.theme]?.[token])} onChange={value => window.IdenfluPreferences.set({colors:{[palette.theme]:{[token]:value}}})} onReset={() => window.IdenfluPreferences.set({colors:{[palette.theme]:{[token]:null}}})} />)}</fieldset>)}
          </>}
        </section>
      </div>
      <footer className="site-preferences-footer"><div className="site-preferences-actions">
        <Button variant="outline" onClick={() => window.IdenfluPreferences.reset()}>초기화</Button>
        <Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(window.IdenfluPreferences.cssText()); setMessage('CSS를 복사했습니다.'); } catch { setMessage('CSS를 복사하지 못했습니다.'); } }}>CSS 복사</Button>
        <Button onClick={close}>닫기</Button>
      </div><p id="site-preferences-status" role="status" aria-live="polite">{message}</p></footer>
    </Drawer>, document.body)}
    {componentContrast.samples}
  </>;
}
export function ThemeControl({ tooltipPlacement }: { tooltipPlacement?: 'bottom' } = {}) {
  const [theme, setTheme] = React.useState(() => document.documentElement.dataset.theme || 'light');
  React.useEffect(() => {
    const observer = new MutationObserver(() => setTheme(window.IdenfluTheme.get()));
    observer.observe(document.documentElement, {attributes:true,attributeFilter:['data-theme']});
    return () => observer.disconnect();
  }, []);
  const label = `${theme === 'dark' ? '라이트' : '다크'} 모드로 전환`;
  return <IconButton tooltip tooltipPlacement={tooltipPlacement} type="button" className="theme-toggle" label={label} onClick={() => selectTheme(theme === 'dark' ? 'light' : 'dark')}>
    <MoonIcon size={18} className="theme-icon-moon" />
    <SunIcon size={18} className="theme-icon-sun" />
  </IconButton>;
}
