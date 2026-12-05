import CatalogPage from "@/components/CatalogPage";
import { catalogMetadata } from "@/lib/home-metadata";
export const generateMetadata = () => catalogMetadata("en");
export default function Page() {
  return <CatalogPage locale="en" />;
}
