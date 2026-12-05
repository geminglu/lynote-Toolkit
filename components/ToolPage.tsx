import JsonLd from "@/components/JsonLd";
import LocalizedPage from "@/components/LocalizedPage";
import type { Locale } from "@/lib/locale";
import { localizedTool } from "@/lib/localized-catalog";
import { readContentMarkdownFile } from "@/lib/markdown";
import { createSoftwareApplicationJsonLd, type ToolSlug } from "@/lib/seo";
import { notFound } from "next/navigation";
const workspaces = {
  "barcode-tool": () => import("@/app/barcode-tool/workspace-client"),
  "base64-tool": () => import("@/app/base64-tool/workspace-client"),
  "color-converter": () => import("@/app/color-converter/workspace-client"),
  "cron-tool": () => import("@/app/cron-tool/workspace-client"),
  "data-converter": () => import("@/app/data-converter/workspace-client"),
  "diff-tool": () => import("@/app/diff-tool/workspace-client"),
  "hash-generator": () => import("@/app/hash-generator/workspace-client"),
  "json-formatting": () => import("@/app/json-formatting/workspace-client"),
  "jwt-debugger": () => import("@/app/jwt-debugger/workspace-client"),
  "key-generator": () => import("@/app/key-generator/workspace-client"),
  "qr-code-tool": () => import("@/app/qr-code-tool/workspace-client"),
  "rsa-tool": () => import("@/app/rsa-tool/workspace-client"),
  "subnet-calculator": () => import("@/app/subnet-calculator/workspace-client"),
  "url-encoder": () => import("@/app/url-encoder/workspace-client"),
} satisfies Record<ToolSlug, unknown>;
export default async function ToolPage({
  slug,
  locale,
}: {
  slug: string;
  locale: Locale;
}) {
  if (!Object.hasOwn(workspaces, slug)) notFound();
  const config = await localizedTool(slug, locale);
  const [{ default: Workspace }, markdownContent] = await Promise.all([
    workspaces[slug as keyof typeof workspaces](),
    readContentMarkdownFile(slug + "/README.md", locale),
  ]);
  return (
    <LocalizedPage locale={locale} namespace={slug}>
      <JsonLd data={createSoftwareApplicationJsonLd(config, locale)} />
      <Workspace markdownContent={markdownContent} />
    </LocalizedPage>
  );
}
