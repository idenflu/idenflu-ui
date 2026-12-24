const { test, expect } = require('@playwright/test');

// #63: the discount examples derive their error from the committed value. Correcting 120 to 80
// clears the message, the danger outline and aria-invalid together; committing 120 again
// restores all three. The package keeps showing an external error for as long as it is passed.
const route = '/index.html#/components/number-fields?section=number-field-variant-title';
const message = '100 이하로 입력해주세요.';

function errorState(input) {
  return input.evaluate(element => {
    const group = element.closest('.idsField-group');
    const error = group.parentElement.querySelector(':scope > .idsField-error');
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-border-danger)';
    document.body.append(probe);
    const danger = getComputedStyle(probe).color;
    probe.remove();
    const described = (element.getAttribute('aria-describedby') || '').split(/\s+/);
    return {
      invalid: element.getAttribute('aria-invalid') === 'true',
      message: error ? error.textContent : null,
      described: Boolean(error && described.includes(error.id)),
      outline: getComputedStyle(group).borderTopColor === danger,
    };
  });
}

const shown = { invalid: true, message, described: true, outline: true };
const cleared = { invalid: false, message: null, described: false, outline: false };

for (const [variant, other, commit] of [['기본', '채움', 'Enter'], ['채움', '기본', 'Tab']]) {
  test(`${variant} discount example clears and restores its error with the committed value`, {tag:'@mobile'}, async ({page}) => {
    await page.goto(route);
    const input = page.getByRole('spinbutton', {name:`할인율 · ${variant}`, exact:true});
    const otherInput = page.getByRole('spinbutton', {name:`할인율 · ${other}`, exact:true});
    await expect(input).toHaveValue('120');
    expect(await errorState(input)).toEqual(shown);

    await input.fill('80');
    await page.keyboard.press(commit);
    await expect(input).toHaveValue('80');
    await expect.poll(() => errorState(input)).toEqual(cleared);
    // Each variant keeps its own value, so the other example still shows its error.
    expect(await errorState(otherInput)).toEqual(shown);

    await input.fill('120');
    await page.keyboard.press(commit);
    await expect(input).toHaveValue('120');
    await expect.poll(() => errorState(input)).toEqual(shown);

    // Stepping from the limit commits too: 100 is valid and 101 shows the error again.
    await input.fill('100');
    await page.keyboard.press('Enter');
    await expect.poll(() => errorState(input)).toEqual(cleared);
    await input.press('ArrowUp');
    await expect(input).toHaveValue('101');
    await expect.poll(() => errorState(input)).toEqual(shown);
  });
}

test('copied discount example derives the error from the committed value', async ({page}) => {
  await page.goto(route);
  const code = page.getByRole('region', {name:'채움 스타일 숫자 입력 코드', exact:true});
  await expect(code).toContainText("const [discount, setDiscount] = useState<string | null>('120');");
  await expect(code).toContainText('error={discountError} onValueChange={setDiscount}');
  await expect(code).not.toContainText(`error="${message}"`);
});
