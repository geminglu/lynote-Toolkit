import { expect, test } from "@playwright/test";

test("从工具目录计算网段、复制并带入划分和归属工作区", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./tool-list");
  await page.getByRole("button", { name: /网络工具/ }).click();
  const [tool] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: /掩码计算器/ }).click(),
  ]);
  const address = tool.getByLabel("IP、CIDR 或掩码");
  await address.fill("192.168.1.130 255.0.255.0");
  await expect(
    tool.getByRole("alert").filter({ hasText: "从左侧连续排列" }),
  ).toContainText("从左侧连续排列");
  await address.fill("192.168.1.130/26");
  await expect(tool.getByText("192.168.1.129 – 192.168.1.190")).toBeVisible();
  await tool.getByRole("button", { name: "复制网络 CIDR" }).click();
  await expect
    .poll(() => tool.evaluate(() => navigator.clipboard.readText()))
    .toBe("192.168.1.128/26");
  await tool.getByText("二进制推导").click();
  await expect(tool.getByText("网络位 26")).toBeVisible();
  await tool.getByRole("button", { name: "划分此网段" }).click();
  await expect(tool.getByLabel("母网段")).toHaveValue("192.168.1.128/26");
  await expect(tool.getByLabel("母网段")).toBeFocused();

  await tool.getByRole("tab", { name: "子网计算" }).click();
  await expect(tool.getByLabel("IP、CIDR 或掩码")).toHaveValue(
    "192.168.1.130/26",
  );
  await tool.getByRole("button", { name: "检查 IP 归属" }).click();
  await expect(tool.getByLabel("目标网段")).toHaveValue("192.168.1.128/26");
  await tool.getByLabel("待检查 IP").fill("192.168.1.130\n192.168.1.192");
  await expect(
    tool.getByText("1 / 2 个 IP 属于 192.168.1.128/26。"),
  ).toBeVisible();
  await tool.getByLabel("检查方式").selectOption("overlap");
  await tool.getByLabel("网段 B").fill("192.168.1.128/27");
  await expect(tool.getByText("网段 A 包含网段 B")).toBeVisible();
});

test("IPv6 末页可直接计算，长地址与表格适应当前视口", async ({ page }) => {
  await page.goto("./subnet-calculator");
  await page.getByLabel("IP、CIDR 或掩码").fill("2001:db8::42/0");
  await expect(
    page.getByText("340282366920938463463374607431768211456", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("2001:0db8:0000:0000:0000:0000:0000:0042", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "子网划分" }).click();
  await page.getByLabel("母网段").fill("2001:db8:abcd::/48");
  await page.getByLabel("目标前缀").fill("/64");
  await page.getByRole("button", { name: "末页" }).click();
  await expect(page.getByText("第 3277 / 3277 页")).toBeVisible();
  await expect(
    page.getByText("2001:db8:abcd:ffff::/64", { exact: true }),
  ).toBeVisible();
  const layout = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const card = document.querySelector("table")?.closest('[data-slot="card"]');
    return {
      viewport,
      pageWidth: document.documentElement.scrollWidth,
      cardRight: card?.getBoundingClientRect().right ?? 0,
    };
  });
  expect(layout.pageWidth).toBeLessThanOrEqual(layout.viewport);
  expect(layout.cardRight).toBeLessThanOrEqual(layout.viewport);
});

test("VLSM 和批量清单在编辑后禁用旧结果复制，重新计算后恢复", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./subnet-calculator");
  await page.getByRole("tab", { name: "子网划分" }).click();
  await page.getByLabel("划分方式").selectOption("vlsm");
  await page.getByRole("button", { name: "填入示例" }).click();
  await page.getByRole("button", { name: "计算划分" }).click();
  await expect(
    page.getByText("192.168.1.224/27", { exact: true }),
  ).toBeVisible();
  const splitMode = page.getByLabel("划分方式");
  const copySplit = page.getByRole("button", { name: "复制分配结果" });
  await splitMode.selectOption("count");
  await page.getByLabel("所需子网数").fill("5");
  await splitMode.selectOption("vlsm");
  await expect(copySplit).toBeEnabled();
  await page.getByLabel("主机需求").fill("办公 100\n测试 100\n设备 20");
  await expect(copySplit).toBeDisabled();
  await page.getByRole("button", { name: "计算划分" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "母网段容量不足" }),
  ).toContainText("第 3 行");

  await page.getByRole("tab", { name: "范围与汇总" }).click();
  await page.getByLabel("汇总方式").selectOption("merge");
  await page.getByRole("button", { name: "填入示例" }).click();
  await page.getByRole("button", { name: "生成 CIDR 清单" }).click();
  await expect(
    page.getByText("生成 2 条 CIDR，覆盖 512 个地址。"),
  ).toBeVisible();
  const copy = page.getByRole("button", { name: "复制 CIDR 清单" });
  const summaryMode = page.getByLabel("汇总方式");
  await summaryMode.selectOption("range");
  await page.getByLabel("起始 IP").fill("192.168.1.11");
  await summaryMode.selectOption("merge");
  await expect(copy).toBeEnabled();
  await copy.click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("192.168.1.0/24\n192.168.3.0/24");
  await page
    .getByLabel("IP 或 CIDR 清单")
    .fill("192.168.1.0/25\n192.168.1.128/25");
  await expect(copy).toBeDisabled();
  await page.getByRole("button", { name: "生成 CIDR 清单" }).click();
  await expect(copy).toBeEnabled();
  await expect(
    page.getByText("生成 1 条 CIDR，覆盖 256 个地址。"),
  ).toBeVisible();
});

test("整批拒绝超长粘贴并允许修正输入", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./subnet-calculator");
  await page.getByRole("tab", { name: "范围与汇总" }).click();
  await page.getByLabel("汇总方式").selectOption("merge");

  const input = page.getByLabel("IP 或 CIDR 清单");
  const run = page.getByRole("button", { name: "生成 CIDR 清单" });
  const copy = page.getByRole("button", { name: "复制 CIDR 清单" });
  const oversized = `192.0.2.1\n${(" ".repeat(999) + "\n").repeat(128)}192.0.2.2`;
  await input.focus();
  await page.evaluate((text) => navigator.clipboard.writeText(text), oversized);
  await input.press("ControlOrMeta+v");
  await run.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "输入文本过长" }),
  ).toBeVisible();
  await expect(copy).toHaveCount(0);

  await input.fill("192.0.2.1\n192.0.2.2");
  await run.click();
  await expect(page.getByText("生成 2 条 CIDR，覆盖 2 个地址。")).toBeVisible();
  await expect(copy).toBeEnabled();
});
