import { getT } from "./i18n-server";
import type { Locale } from "./locale";
import { getToolRouteConfig } from "./seo";
export async function localizedTool(slug: string, locale: Locale) {
  const config = getToolRouteConfig("/" + slug);
  const { t } = await getT("catalog", locale);
  const field = (name: string) => t(`${slug}.${name}`);
  return {
    ...config,
    title: field("title"),
    shortTitle: field("shortTitle"),
    description: field("description"),
    category: t(`categories.${config.categoryId}`),
    chip: field("chip"),
    keywords: t(`${slug}.keywords`, { returnObjects: true }) as string[],
  };
}
