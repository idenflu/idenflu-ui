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
