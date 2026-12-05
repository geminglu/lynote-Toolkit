import { loadNamespace } from "@/lib/i18n-server";
import type { Locale } from "@/lib/locale";
import { I18nProvider } from "next-i18next/client";
import type { ReactNode } from "react";
export default async function LocalizedPage({
  locale,
  namespace,
  children,
}: {
  locale: Locale;
  namespace: string;
  children: ReactNode;
}) {
  const resources = {
    [locale]: {
      common: await loadNamespace(locale, "common"),
      [namespace]: await loadNamespace(locale, namespace),
    },
  };
  return (
    <I18nProvider language={locale} defaultNS={namespace} resources={resources}>
      {children}
    </I18nProvider>
  );
}
