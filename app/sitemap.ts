import { locales, localizedPath } from "@/lib/locale";
import { absoluteUrl, TOOL_ROUTE_CONFIGS } from "@/lib/seo";
import type { MetadataRoute } from "next";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/tool-list", ...TOOL_ROUTE_CONFIGS.map((x) => x.route)].flatMap(
    (path) =>
      locales.map((locale) => ({
        url: absoluteUrl(localizedPath(path, locale)),
        alternates: {
          languages: {
            "zh-CN": absoluteUrl(path),
            en: absoluteUrl(localizedPath(path, "en")),
          },
        },
      })),
  );
}
