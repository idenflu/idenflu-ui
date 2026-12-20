const { test, expect } = require("@playwright/test");

test("Button Group has its own document in the Components navigation", async ({ page }) => {
  await page.goto("/index.html#/components/buttons");
  await expect(page.getByRole("group", { name: "파일 작업", exact: true })).toHaveCount(0);
  const navigation = page.getByRole("navigation", { name: "문서 탐색" });
  const link = navigation.getByRole("treeitem", { name: "Button Group", exact: true });
  await link.click();
  await expect(page).toHaveURL(/#\/components\/button-group$/);
  await expect(link).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 1, name: "Button Group", exact: true })).toBeVisible();
  const section = (name) => page.locator(".idenflu-ui-section").filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(section("색상과 상태").getByRole("region", { name: "색상과 상태 코드", exact: true })).toContainText(
    '<ButtonGroup aria-label="파일 작업">'
  );
  await expect(section("크기").getByRole("region", { name: "크기 코드", exact: true })).toContainText(
    '<ButtonGroup aria-label="md 파일 작업" size="md">'
  );
});

test("ButtonGroup size controls its buttons and takes precedence over a child size", {
  tag: ["@theme", "@mobile"],
}, async ({ page }) => {
  await page.goto("/index.html#/components/button-group");
  const metrics = [];
  for (const [size, iconWidth] of [["sm", "14px"], ["md", "16px"], ["lg", "18px"]]) {
    const group = page.getByRole("group", { name: `${size} 파일 작업`, exact: true });
    const copy = group.getByRole("button", { name: "복사" });
    const download = group.getByRole("button", { name: "내보내기" });
    await expect(group).toHaveAttribute("data-size", size);
    await expect(copy.locator(".idsIcon-root")).toHaveCSS("width", iconWidth);
    await expect(download.locator(".idsIcon-root")).toHaveCSS("width", iconWidth);

    const dimensions = await copy.evaluate((button) => {
      const style = getComputedStyle(button);
      return { height: parseFloat(style.minHeight), padding: parseFloat(style.paddingInlineStart), gap: parseFloat(style.gap) };
    });
    metrics.push(dimensions);

    // Button renders its own size as data-size. Simulate a conflicting child size.
    await download.evaluate((button, size) => { button.dataset.size = size; }, size === "lg" ? "sm" : "lg");
    await expect(download).toHaveCSS("min-height", `${dimensions.height}px`);
    await expect(download).toHaveCSS("padding-inline-start", `${dimensions.padding}px`);
    await expect(download).toHaveCSS("gap", `${dimensions.gap}px`);
    await expect(download.locator(".idsIcon-root")).toHaveCSS("width", iconWidth);
  }
  for (const key of ["height", "padding"]) {
    expect(metrics[0][key]).toBeLessThan(metrics[1][key]);
    expect(metrics[1][key]).toBeLessThan(metrics[2][key]);
  }
  // Button keeps one icon-to-label gap (--space-02) at every size.
  expect(new Set(metrics.map(({ gap }) => gap)).size).toBe(1);
  expect(metrics[0].gap).toBeGreaterThan(0);

  const unsized = page.getByRole("group", { name: "파일 작업", exact: true });
  const copy = unsized.getByRole("button", { name: "복사" });
  await expect(copy.locator(".idsIcon-root")).toHaveCSS("width", "16px");
  await copy.evaluate((button) => { button.dataset.size = "sm"; });
  await expect(copy.locator(".idsIcon-root")).toHaveCSS("width", "14px");
});

test("ButtonGroup shares outline and interaction styles across colors", {
  tag: ["@theme", "@mobile"],
}, async ({ page, isMobile }) => {
  const logs = [];
  page.on("console", (message) => logs.push(message.text()));
  await page.goto("/index.html#/components/button-group");
  const group = page.getByRole("group", { name: "파일 작업", exact: true });
  const copy = group.getByRole("button", { name: "복사" });
  const download = group.getByRole("button", { name: "내보내기" });
  const remove = group.getByRole("button", { name: "삭제" });
  const restore = group.getByRole("button", { name: "복원" });
  const colors = await group.evaluate((el) => {
    const probe = document.createElement("span");
    el.append(probe);
    const colors = Object.fromEntries(
      ["primary", "text", "danger", "text-disabled", "border", "surface-raised",
        "surface-hover", "surface-pressed", "focus"].map((token) => {
        probe.style.color = `var(--${token})`;
        return [token, getComputedStyle(probe).color];
      })
    );
    probe.remove();
    return colors;
  });

  await expect(group).toHaveCSS("border-top-color", colors.border);
  await expect(copy).toHaveCSS("color", colors.primary);
  await expect(download).toHaveCSS("color", colors.text);
  await expect(remove).toHaveCSS("color", colors.danger);
  for (const [button, color] of [
    [copy, colors.primary],
    [download, colors.text],
    [remove, colors.danger],
    [restore, colors["text-disabled"]],
  ]) {
    await expect(button.locator(".idsIcon-root")).toHaveCSS("background-color", color);
  }
  for (const button of [copy, download, remove]) {
    await expect(button).toHaveCSS("background-color", colors["surface-raised"]);
    await expect(button).toHaveCSS("border-inline-end-color", colors.border);
    await expect(button).toHaveCSS("box-shadow", "none");
  }
  await expect(restore).toBeDisabled();
  await expect(restore).toHaveCSS("color", colors["text-disabled"]);
  await expect(restore).toHaveCSS("border-inline-end-width", "0px");
  await expect(restore).toHaveCSS("box-shadow", "none");
  expect(await group.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
    await group.evaluate((el) => el.clientWidth)
  );

  await download.focus();
  await page.keyboard.press("Tab");
  await expect(remove).toBeFocused();
  await expect(remove).toHaveCSS("box-shadow", `${colors.focus} 0px 0px 0px 2px inset`);
  await page.keyboard.press("Enter");
  await expect.poll(() => logs).toContain("삭제를 선택했습니다.");
  await page.keyboard.press("Tab");
  await expect(restore).not.toBeFocused();

  if (!isMobile) {
    await remove.hover();
    await expect(remove).toHaveCSS("background-color", colors["surface-hover"]);
    await page.mouse.down();
    await expect(remove).toHaveCSS("background-color", colors["surface-pressed"]);
    await page.mouse.up();
  }
});

// #69: the shared pressed background is neutral, so each label keeps its action color and
// 4.5:1 after the 120ms transition. tests/button-group-pressed.spec.js checks the same
// contract with only the public package.
const channels = (value) => {
  const srgb = value.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)/);
  return srgb ? srgb.slice(1, 4).map(Number) : value.match(/[\d.]+/g).slice(0, 3).map((channel) => Number(channel) / 255);
};
const luminance = (value) => {
  const [r, g, b] = channels(value).map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

test("ButtonGroup document keeps pressed labels and icons readable in both themes", async ({ page }) => {
  const logs = [];
  page.on("console", (message) => logs.push(message.text()));
  await page.goto("/index.html#/components/button-group");
  const group = page.getByRole("group", { name: "파일 작업", exact: true });
  const settled = (button) => button.evaluate(async (element) => {
    await Promise.all(element.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition).map((animation) => animation.finished));
    const style = getComputedStyle(element);
    return {
      color: style.color,
      icon: getComputedStyle(element.querySelector(".idsIcon-root")).backgroundColor,
      background: style.backgroundColor,
      shadow: style.boxShadow,
    };
  });

  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const color = await group.evaluate((element) => {
      const probe = document.createElement("span");
      element.append(probe);
      const result = Object.fromEntries(["primary", "primary-pressed", "text", "danger", "danger-pressed", "danger-dark",
        "surface-hover", "surface-pressed", "focus"].map((token) => {
        probe.style.color = `var(--${token})`;
        return [token, getComputedStyle(probe).color];
      }));
      probe.remove();
      return result;
    });
    const expected = {
      복사: [color.primary, color["primary-pressed"]],
      내보내기: [color.text, color.text],
      삭제: [color.danger, theme === "dark" ? color["danger-dark"] : color["danger-pressed"]],
    };
    for (const [name, [hoverColor, pressedColor]] of Object.entries(expected)) {
      const button = group.getByRole("button", { name, exact: true });
      const report = (state, sample) => `${theme} ${name} ${state}: ${sample.color} on ${sample.background}, ${contrast(sample.color, sample.background).toFixed(2)}:1`;
      await page.mouse.move(0, 0);
      await button.hover();
      const hover = await settled(button);
      expect([hover.color, hover.icon, hover.background], report("hover", hover)).toEqual([hoverColor, hoverColor, color["surface-hover"]]);
      expect(contrast(hover.color, hover.background), report("hover", hover)).toBeGreaterThanOrEqual(4.5);
      await page.mouse.down();
      const pressed = await settled(button);
      expect([pressed.color, pressed.icon, pressed.background], report("pressed", pressed)).toEqual([pressedColor, pressedColor, color["surface-pressed"]]);
      expect(contrast(pressed.color, pressed.background), report("pressed", pressed)).toBeGreaterThanOrEqual(4.5);
      await page.mouse.up();
      await expect.poll(() => logs.at(-1)).toBe(`${name}를 선택했습니다.`);
      expect(await settled(button), `${theme} ${name} released`).toEqual(hover);
    }

    // Space shows the same pressed label with the keyboard focus ring.
    const remove = group.getByRole("button", { name: "삭제", exact: true });
    await page.mouse.move(0, 0);
    await group.getByRole("button", { name: "내보내기", exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(remove).toBeFocused();
    await page.keyboard.down("Space");
    const pressed = await settled(remove);
    expect([pressed.color, pressed.icon, pressed.shadow], `${theme} Space`).toEqual([expected.삭제[1], expected.삭제[1], `${color.focus} 0px 0px 0px 2px inset`]);
    await page.keyboard.up("Space");
    await expect.poll(() => logs.at(-1)).toBe("삭제를 선택했습니다.");
    await expect(remove).toHaveCSS("color", color.danger);
  }
});
