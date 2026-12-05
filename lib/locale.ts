export type Locale = "zh-CN" | "en";
export const locales: Locale[] = ["zh-CN", "en"];
/** Next Link 负责添加部署子路径，这里只处理语言段。 */
export function localizedPath(path: string, locale: Locale) {
  return locale === "zh-CN" ? path : path === "/" ? "/en" : `/en${path}`;
}
