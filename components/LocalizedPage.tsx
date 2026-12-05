import { getResources, getT } from "@/lib/i18n-server";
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
  const namespaces = ["common", namespace];
  const { i18n } = await getT(namespaces, { lng: locale });
  return (
    <I18nProvider
      language={locale}
      defaultNS={namespace}
      resources={getResources(i18n, namespaces, [locale])}
    >
      {children}
    </I18nProvider>
  );
}
