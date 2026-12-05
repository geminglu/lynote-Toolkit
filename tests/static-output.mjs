import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const outputDirectory = "out";
const forbiddenPatterns = [
  { label: "重复 basePath", pattern: "/lynote-Toolkit/lynote-Toolkit" },
  { label: "Vercel 专用采集端点", pattern: "/_vercel/insights" },
  { label: "Vercel 专用速度端点", pattern: "/_vercel/speed-insights" },
  { label: "服务端 document 错误", pattern: "document is not defined" },
];

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(path)));
    } else if (/\.(?:html|js|txt)$/.test(entry.name)) {
      files.push(path);
    }
  }

  return files;
}

const files = await collectFiles(outputDirectory);
const failures = [];

for (const file of files) {
  const content = await readFile(file, "utf8");
  for (const { label, pattern } of forbiddenPatterns) {
    if (content.includes(pattern)) {
      failures.push(`${label}: ${file}`);
    }
  }
}

const barcodeHtml = await readFile(
  join(outputDirectory, "barcode-tool.html"),
  "utf8",
);
if (!barcodeHtml.includes('data-client-ready="false"')) {
  failures.push("条码页缺少客户端接管初始标记");
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`静态产物检查通过：${files.length} 个文件`);
}

// 每种语言都必须能在关闭 JavaScript 时直接读取正文和 SEO 信息。
const localeDirectory = "locales/zh-CN";
const toolSlugs = (await readdir(localeDirectory))
  .filter(
    (name) =>
      name.endsWith(".json") &&
      !["common.json", "home.json", "catalog.json"].includes(name),
  )
  .map((name) => name.slice(0, -5));
const basePath = process.env.NEXT_PUBLIC_SITE_BASE_PATH || "";
for (const locale of ["zh-CN", "en"]) {
  const prefix = locale === "en" ? "/en" : "";
  for (const slug of ["", "tool-list", ...toolSlugs]) {
    const canonicalPath = prefix + (slug ? "/" + slug : "") || "/";
    const filename =
      canonicalPath === "/" ? "index.html" : canonicalPath.slice(1) + ".html";
    const html = await readFile(join(outputDirectory, filename), "utf8");
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (
      !html.includes(`<html lang="${locale}"`) ||
      !canonical ||
      new URL(canonical).pathname !==
        basePath + (canonicalPath === "/" && basePath ? "" : canonicalPath) ||
      !html.includes('hrefLang="en"') ||
      !html.includes('hrefLang="zh-CN"')
    ) {
      throw new Error(`页面语言或 SEO 链接异常：${filename}`);
    }
  }
}
for (const [locale, prefix] of [
  ["en", "/en"],
  ["zh-CN", ""],
]) {
  const filename = prefix ? "en.html" : "index.html";
  const page = await readFile(join(outputDirectory, filename), "utf8");
  const manifestPath = prefix + "/manifest.webmanifest";
  const manifest = JSON.parse(
    await readFile(join(outputDirectory, manifestPath), "utf8"),
  );
  if (
    !page.includes(`href="${basePath}${manifestPath}"`) ||
    manifest.lang !== locale
  )
    throw new Error(`应用清单语言或路径异常：${filename}`);
}
