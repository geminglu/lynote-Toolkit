import type { Locale } from "@/lib/locale";
import { localizedTool } from "@/lib/localized-catalog";
import { TOOL_ROUTE_CONFIGS } from "@/lib/seo";
import HomeToolCatalog from "./home-tool-catalog";
import LanguageSwitch from "./LanguageSwitch";
import LocalizedPage from "./LocalizedPage";
export default async function CatalogPage({ locale }: { locale: Locale }) {
  const items = await Promise.all(
    TOOL_ROUTE_CONFIGS.map((item) =>
      localizedTool(item.route.slice(1), locale),
    ),
  );
  return (
    <LocalizedPage locale={locale} namespace="catalog">
      <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6">
        <div className="mb-4 flex justify-end">
          <LanguageSwitch />
        </div>
        <HomeToolCatalog locale={locale} items={items} />
      </main>
    </LocalizedPage>
  );
}
