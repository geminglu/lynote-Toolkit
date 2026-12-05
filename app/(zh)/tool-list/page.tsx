import CatalogPage from "@/components/CatalogPage";
import { catalogMetadata } from "@/lib/home-metadata";
export const generateMetadata = () => catalogMetadata("zh-CN");
export default function Page() {
  return <CatalogPage locale="zh-CN" />;
}
