import { expect, test } from "@playwright/test";

test("语言切换保留路径、查询和锚点，工具目录按当前语言导航", async ({
  page,
}) => {
  await page.goto("./?source=test#all-tools");
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\?source=test#all-tools$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("link", { name: "Browse all tools" }).click();
  await page.getByRole("button", { name: /Networking/ }).click();
  await expect(
    page.getByRole("link", { name: /Subnet Calculator/ }),
  ).toHaveAttribute("href", /\/en\/subnet-calculator$/);
  await page.getByRole("link", { name: "简体中文", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page).toHaveURL(/\/tool-list$/);
});

test("英文工具在本地处理用户文本并显示英文错误", async ({ page }) => {
  await page.goto("./en/base64-tool");
  await page.locator("#base64-input-text").fill("Hello 世界");
  await expect
    .poll(() =>
      page
        .locator("textarea")
        .evaluateAll((elements) =>
          elements.some(
            (el) =>
              el instanceof HTMLTextAreaElement &&
              el.value === "SGVsbG8g5LiW55WM",
          ),
        ),
    )
    .toBe(true);
  await page.locator("#base64-input-mode").selectOption("base64");
  await page.locator("#base64-input-text").fill("!");
  await expect(
    page.getByText("Invalid Base64 characters.", { exact: true }),
  ).toBeVisible();
});

test("JSON Worker 的校验位置按页面语言展示", async ({ page }) => {
  await page.goto("./en/json-formatting");
  const editor = page.locator(".monaco-editor").first();
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText('{"a":1 "b":2}');
  await expect(
    page
      .getByText(/Expected a comma between object members \(position \d+\)/)
      .first(),
  ).toBeVisible();
});

test("离线访问已缓存页面时保留 URL 对应的语言", async ({ page, context }) => {
  await page.goto("./");
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  for (const route of ["./base64-tool", "./en/base64-tool"])
    await page.goto(route);
  await context.setOffline(true);
  for (const [route, language] of [
    ["./en/base64-tool", "en"],
    ["./base64-tool", "zh-CN"],
  ]) {
    const response = await page.goto(route);
    expect(response?.fromServiceWorker()).toBe(true);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
  }
});
