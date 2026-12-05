import { createInstance } from "i18next";
import { cache } from "react";
import type { Locale } from "./locale";

// 静态页面已经确定语言。按语言和命名空间复用资源，避免构建时读取请求头或 cookie。
export const loadNamespace = cache(
  async (locale: Locale, namespace: string): Promise<Record<string, unknown>> =>
    (await import(`../locales/${locale}/${namespace}.json`)).default,
);
export const getT = cache(async (namespace: string, lng: Locale) => {
  const i18n = createInstance();
  await i18n.init({
    lng,
    fallbackLng: false,
    ns: [namespace],
    defaultNS: namespace,
    resources: {
      [lng]: { [namespace]: await loadNamespace(lng, namespace) },
    },
    interpolation: { escapeValue: false },
  });
  return { t: i18n.getFixedT(lng, namespace) };
});
