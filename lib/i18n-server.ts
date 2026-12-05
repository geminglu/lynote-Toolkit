import { createServerI18next } from "next-i18next/server";
import { locales } from "./locale";
export const { getT, getResources } = createServerI18next({
  supportedLngs: locales,
  fallbackLng: "zh-CN",
  defaultNS: "common",
  localeInPath: false,
  resourceLoader: async (language, namespace) =>
    (await import(`../locales/${language}/${namespace}.json`)).default,
  i18nextOptions: {
    load: "currentOnly",
    interpolation: { escapeValue: false },
  },
});
