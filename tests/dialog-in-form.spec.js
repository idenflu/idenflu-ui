const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const log = page => page.evaluate(() => window.log.splice(0));
const source = `
  import { createPortal } from 'react-dom';
  const { kind, mode, panel } = window.example;
  const Panel = ui[panel];
  const values = form => decodeURIComponent(new URLSearchParams(new FormData(form)));
  window.log = [];
  document.addEventListener('submit', event => window.log.push('문서 ' + (event.target.id || '바깥')));

  function Contact() {
    const [step, setStep] = React.useState(kind === 'steps' ? 1 : 2);
    if (kind === 'fields') return <><ui.TextField label="이름" name="name" /><ui.Button onClick={() => window.log.push('추가')}>추가</ui.Button></>;
    if (kind === 'wrapped') return <><ui.TextField label="이름" name="name" /><ui.Button>추가</ui.Button></>;
    if (kind === 'submit') return <><ui.TextField label="이름" name="name" /><ui.Button type="submit" name="step" value="done">추가</ui.Button></>;
    return <>
      {kind === 'steps' && <><ui.TextField label="부서" /><ui.Button onClick={() => setStep(2)}>다음</ui.Button></>}
      {step === 2 && <form id="담당자" onReset={() => window.log.push('담당자 비움')} onSubmit={event => { event.preventDefault(); window.log.push('담당자 ' + values(event.currentTarget)); }}>
        <ui.TextField label="이름" name="name" />
        <ui.Button type="submit">추가</ui.Button><ui.Button type="reset">비우기</ui.Button>
      </form>}
    </>;
  }

  export default function () {
    const [open, setOpen] = React.useState(false);
    const dialog = <Panel open={open} onOpenChange={setOpen}><ui.DialogTitle>담당자 추가</ui.DialogTitle><ui.DialogContent><Contact /></ui.DialogContent></Panel>;
    if (kind === 'wrapped') return <><ui.Button onClick={() => setOpen(true)}>담당자 추가</ui.Button><form onSubmit={event => { event.preventDefault(); window.log.push('담당자 ' + values(event.currentTarget)); }}>{dialog}</form></>;
    return <form onReset={() => window.log.push('견적 비움')} onSubmit={event => { event.preventDefault(); window.log.push('견적 ' + values(event.currentTarget)); }}>
      <ui.TextField label="견적명" name="title" defaultValue="정기 점검" />
      <ui.Button type="submit">견적 저장</ui.Button>
      <ui.Button onClick={() => setOpen(true)}>담당자 추가</ui.Button>
      {mode === 'portal' ? open && createPortal(dialog, document.body) : mode === 'conditional' ? open && dialog : dialog}
    </form>;
  }
`;

/** Opens the dialog and checks that focus starts in its first field. */
async function openContact(page, example) {
  await page.addInitScript(value => { window.example = value; }, { kind: 'form', mode: 'mounted', panel: 'Dialog', ...example });
  const errors = await mountPackage(page, source);
  await page.getByRole('button', { name: '담당자 추가' }).click();
  const dialog = page.getByRole('dialog', { name: '담당자 추가' });
  await expect(dialog.getByRole('textbox').first()).toBeFocused();
  return { errors, dialog, name: dialog.getByRole('textbox', { name: '이름' }) };
}

for (const panel of ['Dialog', 'Drawer']) {
  for (const mode of ['mounted', 'conditional', 'portal']) {
    test(`a form in a ${mode} ${panel} submits and resets without the form around it`, async ({ page }) => {
      const { errors, dialog, name } = await openContact(page, { mode, panel });
      const address = page.url();
      // Listeners on the document hear a form of the dialog only if the browser has no form around it.
      const saved = ['담당자 name=홍길동', ...(mode === 'portal' ? ['문서 담당자'] : [])];
      await name.fill('홍길동');
      await name.press('Enter');
      expect(await log(page)).toEqual(saved);
      await dialog.getByRole('button', { name: '추가' }).click();
      expect(await log(page)).toEqual(saved);
      expect(page.url()).toBe(address);
      await expect(name).toHaveValue('홍길동');
      await dialog.getByRole('button', { name: '비우기' }).click();
      await expect(name).toHaveValue('');
      expect(await log(page)).toEqual(['담당자 비움']);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      // The form around the dialog still works, without the values of the other form.
      await page.getByRole('button', { name: '견적 저장' }).click();
      expect(await log(page)).toEqual(['견적 title=정기+점검', '문서 바깥']);
      // React still points out nested forms, which break server-rendered pages.
      expect(errors.filter(error => !/descendant of|cannot contain/.test(error))).toEqual([]);
    });
  }
}

test('a form that appears in an open dialog keeps what was typed before it', async ({ page }) => {
  const { dialog, name } = await openContact(page, { kind: 'steps' });
  await dialog.getByRole('textbox', { name: '부서' }).fill('영업팀');
  await dialog.getByRole('button', { name: '다음' }).click();
  await name.fill('홍길동');
  await expect(dialog.getByRole('textbox', { name: '부서' })).toHaveValue('영업팀');
  await name.press('Enter');
  expect(await log(page)).toEqual(['담당자 name=홍길동']);
});

test('Enter in a dialog without its own form does not submit the form around it', async ({ page }) => {
  const { errors, dialog, name } = await openContact(page, { kind: 'fields' });
  await name.fill('홍길동');
  await name.press('Enter');
  expect(await log(page)).toEqual([]);
  await dialog.getByRole('button', { name: '추가' }).click();
  expect(await log(page)).toEqual(['추가']);
  // Its fields still belong to that form.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '견적 저장' }).click();
  expect(await log(page)).toEqual(['견적 title=정기+점검&name=홍길동', '문서 바깥']);
  expect(errors).toEqual([]);
});

test('Enter submits a form that wraps only the dialog, as the browser does', async ({ page }) => {
  const { errors, name } = await openContact(page, { kind: 'wrapped' });
  await name.fill('홍길동');
  await name.press('Enter');
  expect(await log(page)).toEqual(['담당자 name=홍길동', '문서 바깥']);
  expect(errors).toEqual([]);
});

test('a submit button in the dialog submits the form around it, also through Enter', async ({ page }) => {
  const { errors, dialog, name } = await openContact(page, { kind: 'submit' });
  const saved = ['견적 title=정기+점검&name=홍길동', '문서 바깥'];
  await name.fill('홍길동');
  await dialog.getByRole('button', { name: '추가' }).click();
  expect(await log(page)).toEqual(saved);
  await name.press('Enter');
  expect(await log(page)).toEqual(saved);
  // Enter that finishes a Hangul syllable does not submit.
  await name.evaluate(field => field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true })));
  expect(await log(page)).toEqual([]);
  expect(errors).toEqual([]);
});
