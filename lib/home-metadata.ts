import { getT } from "./i18n-server";
import type { Locale } from "./locale";
import { createPageMetadata, SITE_DESCRIPTION, SITE_TITLE } from "./seo";
export async function homeMetadata(locale: Locale) {
  const { t } = await getT("home", { lng: locale });
  return createPageMetadata({
    absoluteTitle: t("siteTitle", SITE_TITLE),
    description: t("siteDescription", SITE_DESCRIPTION),
    pathname: "/",
    locale,
  });
}
export async function catalogMetadata(locale: Locale) {
  const { t } = await getT("common", { lng: locale });
  return createPageMetadata({
    title: t("toolDirectory", "工具目录"),
    description: t("browseTools", "按分类浏览全部开发者工具。"),
    pathname: "/tool-list",
    locale,
  });
}
