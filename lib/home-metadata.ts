import { getT } from "./i18n-server";
import type { Locale } from "./locale";
import { createPageMetadata } from "./seo";
export async function homeMetadata(locale: Locale) {
  const { t } = await getT("home", locale);
  return createPageMetadata({
    absoluteTitle: t("home:siteTitle", "Lynote Toolkit 开发者在线工具箱"),
    description: t(
      "home:pageDescription",
      "提供数据转换与代码生成、JSON 格式化、Base64 / Base64URL 编解码、URL 编解码与参数解析、二维码生成与解析、颜色转换、JWT 解析验签、密钥生成、哈希/HMAC、RSA 联调等浏览器本地在线工具，适合开发调试和接口联调。",
    ),
    pathname: "/",
    keywords: t(
      "home:pageKeywords",
      "开发者在线工具箱, 数据转换工具, JSON 在线格式化, Base64 在线编解码, URL 在线编码, 二维码生成器, CSS 颜色转换, JWT 在线解析, RSA 在线工具, SHA256 在线计算, 密钥在线生成",
    ).split(", "),
    locale,
  });
}
export async function catalogMetadata(locale: Locale) {
  const { t } = await getT("common", locale);
  return createPageMetadata({
    title: t("toolDirectory", "工具目录"),
    description: t("browseTools", "按分类浏览全部开发者工具。"),
    pathname: "/tool-list",
    locale,
  });
}
