import { readFile } from "node:fs/promises";
import path from "node:path";

export async function readContentMarkdownFile(
  filePath: string,
  locale: import("./locale").Locale = "zh-CN",
) {
  const normalizedPath = filePath.replace(/^\/+/, "");
  const relativePath = normalizedPath.startsWith("app/")
    ? normalizedPath.slice(4)
    : normalizedPath;
  const absolutePath = path.join(process.cwd(), "app", relativePath);

  return readFile(
    locale === "en" ? absolutePath.replace(/\.md$/, ".en.md") : absolutePath,
    "utf8",
  );
}
