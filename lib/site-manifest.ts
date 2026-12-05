import { localizedPath, type Locale } from "@/lib/locale";
import { withBasePath } from "@/lib/seo";
import type { MetadataRoute } from "next";

export function siteManifest(locale: Locale): MetadataRoute.Manifest {
  return {
    name: "Lynote Toolkit",
    short_name: "Lynote Toolkit",
    lang: locale,
    description:
      locale === "en"
        ? "Browser-local developer tools for JSON, keys, hashes, HMAC and RSA."
        : "提供 JSON 格式化、密钥生成、哈希/HMAC、RSA 联调等浏览器本地在线工具。",
    start_url: withBasePath(localizedPath("/", locale)),
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#0f172a",
    icons: [
      {
        src: withBasePath("/icon.png"),
        sizes: "any",
        type: "image/png",
      },
    ],
  };
}
